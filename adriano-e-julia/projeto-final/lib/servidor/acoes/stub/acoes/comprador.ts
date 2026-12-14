import "server-only";
// STUB (tarefa 0.5): substituído pelas tarefas S3 (cotações), S5 (encerramento) e S7 (avaliação).

import type { CotacaoStub } from "../dados";
import { novoId, obterEstado, processarEncerramentosStub } from "../estado";
import { exigirPapel } from "../sessao";
import { acessoNegado, ehObjeto, ehTexto, entradaInvalida } from "../../../comum";
import { formatoCotacaoOk, validarCotacao } from "../../../validacao";
import type {
  Categoria, CotacaoDoComprador, CotacaoResumoComprador, EntradaAvaliar, EntradaCriarCotacao,
  FornecedorResumo, Resultado,
} from "../../tipos";

const nomeCategoria = (id: string) => obterEstado().categorias.find((c) => c.id === id)?.nome ?? "";
const resumoFornecedor = (id: string): FornecedorResumo => {
  const f = obterEstado().fornecedores.find((x) => x.id === id);
  return { id, razaoSocial: f?.razaoSocial ?? "" };
};

export async function listarCategorias(): Promise<Resultado<Categoria[]>> {
  if (!(await exigirPapel("comprador"))) return acessoNegado();
  return { ok: true, dados: obterEstado().categorias.map((c) => ({ ...c })) };
}

export async function listarFornecedores(): Promise<Resultado<FornecedorResumo[]>> {
  if (!(await exigirPapel("comprador"))) return acessoNegado();
  return { ok: true, dados: obterEstado().fornecedores.map((f) => ({ id: f.id, razaoSocial: f.razaoSocial })) };
}

export async function criarCotacao(entrada: EntradaCriarCotacao): Promise<Resultado<{ id: string }>> {
  const comprador = await exigirPapel("comprador");
  if (!comprador) return acessoNegado();
  if (!formatoCotacaoOk(entrada)) return entradaInvalida();
  const estado = obterEstado();
  const { erros, convidados, prazoIso } = validarCotacao(entrada, {
    agora: Date.now(),
    categoriaExiste: estado.categorias.some((c) => c.id === entrada.categoriaId),
    fornecedorExiste: (id) => estado.fornecedores.some((f) => f.id === id),
  });
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const id = novoId("c");
  estado.cotacoes.push({
    id, titulo: entrada.titulo.trim(), categoriaId: entrada.categoriaId, compradorId: comprador.id,
    prazo: prazoIso, status: "aberta",
    itens: entrada.itens.map((item, n) => ({ id: `${id}-i${n + 1}`, descricao: item.descricao.trim(), quantidade: item.quantidade })),
    convidados, propostas: [], vencedorId: null, avaliacao: null,
  });
  return { ok: true, dados: { id } };
}

export async function listarCotacoesComprador(): Promise<Resultado<CotacaoResumoComprador[]>> {
  const comprador = await exigirPapel("comprador");
  if (!comprador) return acessoNegado();
  processarEncerramentosStub();
  const dados = obterEstado().cotacoes
    .filter((c) => c.compradorId === comprador.id)
    .sort((a, b) => b.prazo.localeCompare(a.prazo))
    .map((c) => ({
      id: c.id, titulo: c.titulo, categoria: nomeCategoria(c.categoriaId), prazo: c.prazo,
      status: c.status, qtdPropostas: c.propostas.length,
    }));
  return { ok: true, dados };
}

function paraComprador(c: CotacaoStub): CotacaoDoComprador {
  const base = {
    id: c.id, titulo: c.titulo, categoria: nomeCategoria(c.categoriaId), prazo: c.prazo,
    itens: c.itens.map((i) => ({ ...i })),
  };
  if (c.status === "aberta") return { ...base, status: "aberta", qtdPropostas: c.propostas.length };
  return {
    ...base,
    status: "encerrada",
    // Do menor para o maior total, como na ação real.
    propostas: [...c.propostas].sort((a, b) => a.totalCentavos - b.totalCentavos).map((p) => ({
      fornecedor: resumoFornecedor(p.fornecedorId), totalCentavos: p.totalCentavos,
      freteCentavos: p.freteCentavos, precos: p.precos.map((x) => ({ ...x })),
    })),
    vencedorId: c.vencedorId,
    avaliacao: c.avaliacao,
  };
}

export async function obterCotacaoComprador(id: string): Promise<Resultado<CotacaoDoComprador>> {
  const comprador = await exigirPapel("comprador");
  if (!comprador) return acessoNegado();
  processarEncerramentosStub();
  const cotacao = obterEstado().cotacoes.find((c) => c.id === id && c.compradorId === comprador.id);
  if (!cotacao) return acessoNegado(); // não revela se a cotação existe
  return { ok: true, dados: paraComprador(cotacao) };
}

export async function avaliarFornecedor(entrada: EntradaAvaliar): Promise<Resultado<{ nota: number }>> {
  const comprador = await exigirPapel("comprador");
  if (!comprador) return acessoNegado();
  if (!ehObjeto(entrada) || !ehTexto(entrada.cotacaoId)) return entradaInvalida();
  processarEncerramentosStub();
  if (!Number.isInteger(entrada.nota) || entrada.nota < 1 || entrada.nota > 5) {
    return { ok: false, erros: { nota: "A nota deve ser de 1 a 5" } };
  }
  const cotacao = obterEstado().cotacoes.find((c) => c.id === entrada.cotacaoId && c.compradorId === comprador.id);
  if (!cotacao || cotacao.status !== "encerrada" || !cotacao.vencedorId || cotacao.avaliacao !== null) {
    return { ok: false, erros: { geral: "Esta cotação não pode ser avaliada" } };
  }
  cotacao.avaliacao = entrada.nota;
  return { ok: true, dados: { nota: entrada.nota } };
}
