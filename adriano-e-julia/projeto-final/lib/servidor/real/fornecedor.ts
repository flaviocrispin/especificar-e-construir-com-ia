/** S4 (H5 a H8): ações reais do fornecedor. O total oficial é calculado no banco (salvar_proposta). */
import "server-only";
import type { Convite, CotacaoDoFornecedor, EntradaSalvarProposta, Item, PropostaSalva, Resultado, StatusCotacao } from "../acoes/tipos";
import { acessoNegado, ehUuid, entradaInvalida } from "../comum";
import { processarPendentes } from "../encerramento";
import { clienteDoUsuario } from "../supabase";
import { formatoPropostaOk, validarProposta } from "../validacao";
import { exigirPapel, registrar } from "./comum";

const PRAZO_PASSOU = { ok: false as const, erros: { geral: "O prazo desta cotação já passou" } };
const FALHA = (acao: string) => {
  registrar("acao_falhou", { acao });
  return { ok: false as const, erros: { geral: "Não foi possível concluir. Tente de novo." } };
};

type CotacaoComItens = {
  id: string; titulo: string; prazo: string; status: StatusCotacao; vencedor_id: string | null;
  cotacao_itens: (Item & { ordem: number })[];
};

const itensEmOrdem = (c: CotacaoComItens): Item[] =>
  [...c.cotacao_itens].sort((a, b) => a.ordem - b.ordem).map(({ id, descricao, quantidade }) => ({ id, descricao, quantidade }));

/**
 * Só quem enviou proposta tem resultado (H8), e só "venceu" ou "não venceu". Enquanto o motor não definiu o
 * vencedor (análise pendente ou falhou), não há resultado: nunca um "não venceu" provisório.
 * O vencedor_id só é usado para comparar com o próprio id: nenhum dado do concorrente sai daqui.
 */
function resultadoDe(c: { status: StatusCotacao; vencedor_id: string | null }, enviou: boolean, eu: string): Convite["resultado"] {
  return c.status === "encerrada" && enviou && c.vencedor_id ? (c.vencedor_id === eu ? "venceu" : "nao_venceu") : null;
}

export async function listarConvites(): Promise<Resultado<Convite[]>> {
  const cliente = await clienteDoUsuario();
  const eu = await exigirPapel("fornecedor");
  if (!eu) return acessoNegado();
  await processarPendentes();
  const { data, error } = await cliente.from("convites")
    .select("cotacao_id, cotacoes(titulo, prazo, status, vencedor_id)").eq("fornecedor_id", eu.id)
    .returns<{ cotacao_id: string; cotacoes: { titulo: string; prazo: string; status: StatusCotacao; vencedor_id: string | null } }[]>();
  if (error) return FALHA("listarConvites");
  const { data: minhas, error: erroMinhas } = await cliente.from("propostas").select("cotacao_id").eq("fornecedor_id", eu.id);
  if (erroMinhas) return FALHA("listarConvites");
  const enviadas = new Set((minhas ?? []).map((p) => p.cotacao_id));
  const dados = data
    .map((c) => ({
      cotacaoId: c.cotacao_id, titulo: c.cotacoes.titulo, prazo: new Date(c.cotacoes.prazo).toISOString(),
      status: c.cotacoes.status, propostaEnviada: enviadas.has(c.cotacao_id),
      resultado: resultadoDe(c.cotacoes, enviadas.has(c.cotacao_id), eu.id),
    }))
    .sort((a, b) => b.prazo.localeCompare(a.prazo));
  return { ok: true, dados };
}

export async function obterCotacaoFornecedor(id: string): Promise<Resultado<CotacaoDoFornecedor>> {
  const cliente = await clienteDoUsuario();
  const eu = await exigirPapel("fornecedor");
  if (!eu || !ehUuid(id)) return acessoNegado();
  await processarPendentes();
  // A RLS só devolve a cotação para quem foi convidado (H5).
  const { data: c, error: erroCotacao } = await cliente.from("cotacoes")
    .select("id, titulo, prazo, status, vencedor_id, cotacao_itens(id, descricao, quantidade, ordem)")
    .eq("id", id).returns<CotacaoComItens[]>().maybeSingle();
  if (erroCotacao) return FALHA("obterCotacaoFornecedor");
  if (!c) return acessoNegado();
  const itens = itensEmOrdem(c);

  const { data: minha, error: erroMinha } = await cliente.from("propostas")
    .select("frete_centavos, total_centavos, atualizada_em, proposta_itens(item_id, preco_unitario_centavos)")
    .eq("cotacao_id", c.id).eq("fornecedor_id", eu.id).maybeSingle();
  if (erroMinha) return FALHA("obterCotacaoFornecedor");
  const precoDe = new Map((minha?.proposta_itens ?? []).map((p) => [p.item_id, p.preco_unitario_centavos]));

  return {
    ok: true,
    dados: {
      titulo: c.titulo, prazo: new Date(c.prazo).toISOString(), status: c.status, itens,
      minhaProposta: minha
        ? {
            precos: itens.filter((i) => precoDe.has(i.id)).map((i) => ({ itemId: i.id, precoUnitarioCentavos: precoDe.get(i.id)! })),
            freteCentavos: minha.frete_centavos, totalCentavos: minha.total_centavos,
            atualizadaEm: new Date(minha.atualizada_em).toISOString(),
          }
        : null,
      resultado: resultadoDe(c, !!minha, eu.id),
    },
  };
}

export async function salvarProposta(entrada: EntradaSalvarProposta): Promise<Resultado<PropostaSalva>> {
  const cliente = await clienteDoUsuario();
  if (!(await exigirPapel("fornecedor"))) return acessoNegado();
  if (!formatoPropostaOk(entrada)) return entradaInvalida();
  if (!ehUuid(entrada.cotacaoId)) return acessoNegado();

  const { data: c } = await cliente.from("cotacoes")
    .select("id, titulo, prazo, status, vencedor_id, cotacao_itens(id, descricao, quantidade, ordem)")
    .eq("id", entrada.cotacaoId).returns<CotacaoComItens[]>().maybeSingle();
  if (!c) return acessoNegado();
  if (c.status !== "aberta" || Date.parse(c.prazo) <= Date.now()) return PRAZO_PASSOU;

  const { erros, precos } = validarProposta(itensEmOrdem(c), entrada);
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const { data, error } = await cliente.rpc("salvar_proposta", {
    p_cotacao: c.id,
    p_precos: precos.map((p) => ({ item_id: p.itemId, preco: p.precoUnitarioCentavos })),
    p_frete: entrada.freteCentavos,
  });
  if (error) {
    if (error.message === "prazo_encerrado") return PRAZO_PASSOU;
    if (error.message === "acesso_negado") return acessoNegado();
    return FALHA("salvarProposta");
  }
  const [linha] = data as { total_centavos: number; atualizada_em: string }[];
  return { ok: true, dados: { totalCentavos: linha.total_centavos, atualizadaEm: new Date(linha.atualizada_em).toISOString() } };
}
