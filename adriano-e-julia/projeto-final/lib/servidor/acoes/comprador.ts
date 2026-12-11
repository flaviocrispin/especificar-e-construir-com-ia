"use server";
// STUB (tarefa 0.5): substituído pelas tarefas S3 (cotações), S5 (encerramento) e S7 (avaliação).

import type { CotacaoStub } from "./stub/dados";
import { novoId, obterEstado, processarEncerramentosStub } from "./stub/estado";
import { acessoNegado, ehInteiroSeguro, ehObjeto, ehTexto, entradaInvalida, exigirPapel } from "./stub/sessao";
import type {
  Categoria, CotacaoDoComprador, CotacaoResumoComprador, EntradaAvaliar, EntradaCriarCotacao,
  FornecedorResumo, Resultado,
} from "./tipos";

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
  if (
    !ehObjeto(entrada) || !ehTexto(entrada.titulo) || !ehTexto(entrada.categoriaId) || !ehTexto(entrada.prazo)
    || !Array.isArray(entrada.itens) || !entrada.itens.every((i) => ehObjeto(i) && ehTexto(i.descricao))
    || !Array.isArray(entrada.fornecedorIds) || !entrada.fornecedorIds.every(ehTexto)
  ) {
    return entradaInvalida();
  }
  const estado = obterEstado();
  const erros: Record<string, string> = {};

  if (!entrada.titulo.trim()) erros.titulo = "Informe o título";
  if (!estado.categorias.some((c) => c.id === entrada.categoriaId)) erros.categoriaId = "Escolha uma categoria";
  const prazo = Date.parse(entrada.prazo);
  if (Number.isNaN(prazo) || prazo <= Date.now()) erros.prazo = "O prazo deve ser futuro";
  if (entrada.itens.length === 0) erros.itens = "Inclua pelo menos um item";
  entrada.itens.forEach((item, n) => {
    if (!item.descricao.trim()) erros[`itens.${n}.descricao`] = "Informe a descrição";
    if (!ehInteiroSeguro(item.quantidade) || item.quantidade <= 0) {
      erros[`itens.${n}.quantidade`] = "A quantidade deve ser um inteiro maior que zero";
    }
  });
  const convidados = [...new Set(entrada.fornecedorIds)].filter((id) => estado.fornecedores.some((f) => f.id === id));
  if (convidados.length < 2) erros.fornecedorIds = "Convide pelo menos 2 fornecedores";
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const id = novoId("c");
  estado.cotacoes.push({
    id, titulo: entrada.titulo.trim(), categoriaId: entrada.categoriaId, compradorId: comprador.id,
    prazo: new Date(prazo).toISOString(), status: "aberta",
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
    propostas: c.propostas.map((p) => ({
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
