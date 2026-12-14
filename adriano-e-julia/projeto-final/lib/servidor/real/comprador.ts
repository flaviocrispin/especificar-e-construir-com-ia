/** S3 (H3, H4) e S7 (H16): ações reais do comprador. A RLS garante o sigilo; aqui só se monta a resposta. */
import "server-only";
import type {
  Categoria, CotacaoDoComprador, CotacaoResumoComprador, EntradaAvaliar, EntradaCriarCotacao, FornecedorResumo,
  Item, PrecoItem, Resultado, StatusCotacao,
} from "../acoes/tipos";
import { acessoNegado, ehObjeto, ehUuid, entradaInvalida } from "../comum";
import { processarPendentes } from "../encerramento";
import { clienteDoUsuario } from "../supabase";
import { formatoCotacaoOk, validarCotacao } from "../validacao";
import { exigirPapel, registrar } from "./comum";

const FALHA = (acao: string) => {
  registrar("acao_falhou", { acao });
  return { ok: false as const, erros: { geral: "Não foi possível concluir. Tente de novo." } };
};

type LinhaCotacao = {
  id: string; titulo: string; prazo: string; status: StatusCotacao; vencedor_id: string | null;
  categorias: { nome: string } | null;
};

export async function listarCategorias(): Promise<Resultado<Categoria[]>> {
  const cliente = await clienteDoUsuario();
  if (!(await exigirPapel(cliente, "comprador"))) return acessoNegado();
  const { data, error } = await cliente.from("categorias").select("id, nome").order("nome");
  if (error) return FALHA("listarCategorias");
  return { ok: true, dados: data };
}

export async function listarFornecedores(): Promise<Resultado<FornecedorResumo[]>> {
  const cliente = await clienteDoUsuario();
  if (!(await exigirPapel(cliente, "comprador"))) return acessoNegado();
  const { data, error } = await cliente.from("fornecedores").select("id, razao_social").order("razao_social");
  if (error) return FALHA("listarFornecedores");
  return { ok: true, dados: data.map((f) => ({ id: f.id, razaoSocial: f.razao_social })) };
}

export async function criarCotacao(entrada: EntradaCriarCotacao): Promise<Resultado<{ id: string }>> {
  const cliente = await clienteDoUsuario();
  if (!(await exigirPapel(cliente, "comprador"))) return acessoNegado();
  if (!formatoCotacaoOk(entrada)) return entradaInvalida();

  const busca = ehUuid(entrada.categoriaId)
    ? await cliente.from("categorias").select("id").eq("id", entrada.categoriaId).maybeSingle()
    : { data: null, error: null };
  const ids = entrada.fornecedorIds.filter(ehUuid);
  const { data: existentes, error: erroFornecedores } = ids.length
    ? await cliente.from("fornecedores").select("id").in("id", ids)
    : { data: [] as { id: string }[], error: null };
  // Sem isso, uma falha do banco virava "Escolha uma categoria" ou "Convide pelo menos 2 fornecedores".
  if (busca.error || erroFornecedores) return FALHA("criarCotacao");
  const categoria = busca.data;
  const fornecedores = new Set((existentes ?? []).map((f) => f.id));

  const { erros, convidados, prazoIso } = validarCotacao(entrada, {
    agora: Date.now(), categoriaExiste: Boolean(categoria), fornecedorExiste: (id) => fornecedores.has(id),
  });
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const { data, error } = await cliente.rpc("criar_cotacao", {
    p_titulo: entrada.titulo.trim(), p_categoria: entrada.categoriaId, p_prazo: prazoIso,
    p_itens: entrada.itens.map((i) => ({ descricao: i.descricao.trim(), quantidade: i.quantidade })),
    p_fornecedores: convidados,
  });
  if (error) {
    // O banco confere de novo: o prazo pode ter passado entre a validação e a gravação.
    if (error.message === "prazo_no_passado") return { ok: false, erros: { prazo: "O prazo deve ser futuro" } };
    if (error.message === "convidados_insuficientes") return { ok: false, erros: { fornecedorIds: "Convide pelo menos 2 fornecedores" } };
    if (error.message === "acesso_negado") return acessoNegado();
    return FALHA("criarCotacao");
  }
  registrar("cotacao_criada", { cotacao_id: data });
  return { ok: true, dados: { id: data as string } };
}

/** Quantas propostas cada cotação recebeu (só as do comprador da sessão; nunca quais nem de quanto). Null se falhar. */
async function contarPropostas(cliente: Awaited<ReturnType<typeof clienteDoUsuario>>, ids: string[]) {
  if (ids.length === 0) return new Map<string, number>();
  const { data, error } = await cliente.rpc("qtd_propostas", { p_cotacoes: ids });
  if (error) return null;
  return new Map((data as { cotacao_id: string; qtd: number }[]).map((l) => [l.cotacao_id, l.qtd]));
}

export async function listarCotacoesComprador(): Promise<Resultado<CotacaoResumoComprador[]>> {
  const cliente = await clienteDoUsuario();
  const comprador = await exigirPapel(cliente, "comprador");
  if (!comprador) return acessoNegado();
  await processarPendentes();
  const { data, error } = await cliente.from("cotacoes")
    .select("id, titulo, prazo, status, vencedor_id, categorias(nome)")
    .eq("comprador_id", comprador.id).order("prazo", { ascending: false })
    .returns<LinhaCotacao[]>();
  if (error) return FALHA("listarCotacoesComprador");
  const qtd = await contarPropostas(cliente, data.map((c) => c.id));
  if (!qtd) return FALHA("listarCotacoesComprador");
  return {
    ok: true,
    dados: data.map((c) => ({
      id: c.id, titulo: c.titulo, categoria: c.categorias?.nome ?? "", prazo: new Date(c.prazo).toISOString(),
      status: c.status, qtdPropostas: qtd.get(c.id) ?? 0,
    })),
  };
}

export async function obterCotacaoComprador(id: string): Promise<Resultado<CotacaoDoComprador>> {
  const cliente = await clienteDoUsuario();
  const comprador = await exigirPapel(cliente, "comprador");
  if (!comprador || !ehUuid(id)) return acessoNegado();
  await processarPendentes();
  const { data: c, error: erroCotacao } = await cliente.from("cotacoes")
    .select("id, titulo, prazo, status, vencedor_id, categorias(nome), cotacao_itens(id, descricao, quantidade, ordem)")
    .eq("id", id).eq("comprador_id", comprador.id)
    .returns<(LinhaCotacao & { cotacao_itens: (Item & { ordem: number })[] })[]>()
    .maybeSingle();
  if (erroCotacao) return FALHA("obterCotacaoComprador");
  if (!c) return acessoNegado(); // não revela se a cotação existe

  const itens = [...c.cotacao_itens].sort((a, b) => a.ordem - b.ordem)
    .map(({ id: itemId, descricao, quantidade }) => ({ id: itemId, descricao, quantidade }));
  const base = { id: c.id, titulo: c.titulo, categoria: c.categorias?.nome ?? "", prazo: new Date(c.prazo).toISOString(), itens };

  if (c.status === "aberta") {
    const qtd = await contarPropostas(cliente, [c.id]);
    if (!qtd) return FALHA("obterCotacaoComprador");
    return { ok: true, dados: { ...base, status: "aberta", qtdPropostas: qtd.get(c.id) ?? 0 } };
  }

  // Encerrada: a RLS libera as propostas para o comprador dono.
  const { data: propostas, error } = await cliente.from("propostas")
    .select("fornecedor_id, total_centavos, frete_centavos, proposta_itens(item_id, preco_unitario_centavos)")
    .eq("cotacao_id", c.id).order("total_centavos");
  if (error) return FALHA("obterCotacaoComprador");
  const idsForn = propostas.map((p) => p.fornecedor_id);
  const { data: forn } = idsForn.length
    ? await cliente.from("fornecedores").select("id, razao_social").in("id", idsForn)
    : { data: [] as { id: string; razao_social: string }[] };
  const razao = new Map((forn ?? []).map((f) => [f.id, f.razao_social]));
  const { data: avaliacao } = await cliente.from("avaliacoes").select("nota").eq("cotacao_id", c.id).maybeSingle();

  return {
    ok: true,
    dados: {
      ...base,
      status: "encerrada",
      propostas: propostas.map((p) => ({
        fornecedor: { id: p.fornecedor_id, razaoSocial: razao.get(p.fornecedor_id) ?? "" },
        totalCentavos: p.total_centavos,
        freteCentavos: p.frete_centavos,
        precos: ordenarPrecos(itens, p.proposta_itens),
      })),
      vencedorId: c.vencedor_id,
      avaliacao: avaliacao?.nota ?? null,
    },
  };
}

function ordenarPrecos(itens: Item[], precos: { item_id: string; preco_unitario_centavos: number }[]): PrecoItem[] {
  const de = new Map(precos.map((p) => [p.item_id, p.preco_unitario_centavos]));
  return itens.filter((i) => de.has(i.id)).map((i) => ({ itemId: i.id, precoUnitarioCentavos: de.get(i.id)! }));
}

export async function avaliarFornecedor(entrada: EntradaAvaliar): Promise<Resultado<{ nota: number }>> {
  const cliente = await clienteDoUsuario();
  if (!(await exigirPapel(cliente, "comprador"))) return acessoNegado();
  if (!ehObjeto(entrada) || typeof entrada.cotacaoId !== "string") return entradaInvalida();
  if (!Number.isInteger(entrada.nota) || entrada.nota < 1 || entrada.nota > 5) {
    return { ok: false, erros: { nota: "A nota deve ser de 1 a 5" } };
  }
  const naoPode = { ok: false as const, erros: { geral: "Esta cotação não pode ser avaliada" } };
  if (!ehUuid(entrada.cotacaoId)) return naoPode;
  await processarPendentes();
  const { error } = await cliente.rpc("avaliar_fornecedor", { p_cotacao: entrada.cotacaoId, p_nota: entrada.nota });
  if (error) {
    if (error.message === "nao_pode_avaliar") return naoPode;
    if (error.message === "acesso_negado") return acessoNegado();
    return FALHA("avaliarFornecedor");
  }
  return { ok: true, dados: { nota: entrada.nota } };
}
