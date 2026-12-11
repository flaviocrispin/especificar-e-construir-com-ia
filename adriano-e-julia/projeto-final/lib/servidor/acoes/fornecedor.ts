"use server";
// STUB (tarefa 0.5): substituído pela tarefa S4 (convites e propostas).

import type { CotacaoStub } from "./stub/dados";
import { obterEstado, processarEncerramentosStub } from "./stub/estado";
import { acessoNegado, ehInteiroSeguro, ehObjeto, ehTexto, entradaInvalida, exigirPapel } from "./stub/sessao";
import type { Convite, CotacaoDoFornecedor, EntradaSalvarProposta, PropostaSalva, Resultado } from "./tipos";

function encerrou(c: CotacaoStub): boolean {
  return c.status === "encerrada" || Date.parse(c.prazo) <= Date.now();
}

/** Teto do total: o maior inteiro exato do JavaScript (o banco aceita até 2^63 − 1). */
const TOTAL_MAXIMO = Number.MAX_SAFE_INTEGER;

export async function listarConvites(): Promise<Resultado<Convite[]>> {
  const usuario = await exigirPapel("fornecedor");
  if (!usuario) return acessoNegado();
  processarEncerramentosStub();
  const dados = obterEstado().cotacoes
    .filter((c) => c.convidados.includes(usuario.fornecedorId!))
    .sort((a, b) => b.prazo.localeCompare(a.prazo))
    .map((c) => ({
      cotacaoId: c.id, titulo: c.titulo, prazo: c.prazo, status: c.status,
      propostaEnviada: c.propostas.some((p) => p.fornecedorId === usuario.fornecedorId),
    }));
  return { ok: true, dados };
}

export async function obterCotacaoFornecedor(id: string): Promise<Resultado<CotacaoDoFornecedor>> {
  const usuario = await exigirPapel("fornecedor");
  if (!usuario) return acessoNegado();
  processarEncerramentosStub();
  const c = obterEstado().cotacoes.find((x) => x.id === id && x.convidados.includes(usuario.fornecedorId!));
  if (!c) return acessoNegado();
  const minha = c.propostas.find((p) => p.fornecedorId === usuario.fornecedorId);
  return {
    ok: true,
    dados: {
      titulo: c.titulo, prazo: c.prazo, status: c.status, itens: c.itens.map((i) => ({ ...i })),
      minhaProposta: minha
        ? { precos: minha.precos.map((p) => ({ ...p })), freteCentavos: minha.freteCentavos, totalCentavos: minha.totalCentavos, atualizadaEm: minha.atualizadaEm }
        : null,
      // Só quem enviou proposta tem resultado (H8: "se a sua proposta venceu").
      resultado: c.status === "encerrada" && minha ? (c.vencedorId === usuario.fornecedorId ? "venceu" : "nao_venceu") : null,
    },
  };
}

export async function salvarProposta(entrada: EntradaSalvarProposta): Promise<Resultado<PropostaSalva>> {
  const usuario = await exigirPapel("fornecedor");
  if (!usuario) return acessoNegado();
  if (
    !ehObjeto(entrada) || !ehTexto(entrada.cotacaoId) || !Array.isArray(entrada.precos)
    || !entrada.precos.every((p) => ehObjeto(p) && ehTexto(p.itemId))
  ) {
    return entradaInvalida();
  }
  processarEncerramentosStub();
  const c = obterEstado().cotacoes.find((x) => x.id === entrada.cotacaoId && x.convidados.includes(usuario.fornecedorId!));
  if (!c) return acessoNegado();
  if (encerrou(c)) return { ok: false, erros: { geral: "O prazo desta cotação já passou" } };

  const erros: Record<string, string> = {};
  const precoDe = new Map(entrada.precos.map((p) => [p.itemId, p.precoUnitarioCentavos]));
  for (const item of c.itens) {
    const preco = precoDe.get(item.id);
    if (!ehInteiroSeguro(preco) || preco <= 0) {
      erros[`precos.${item.id}`] = "Informe um preço maior que zero";
    }
  }
  if (!ehInteiroSeguro(entrada.freteCentavos) || entrada.freteCentavos < 0) {
    erros.freteCentavos = "O frete não pode ser negativo";
  }
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  // O total oficial é sempre calculado no servidor: Σ(quantidade × preço unitário) + frete.
  const precos = c.itens.map((item) => ({ itemId: item.id, precoUnitarioCentavos: precoDe.get(item.id)! }));
  const totalCentavos = c.itens.reduce((soma, item) => soma + item.quantidade * precoDe.get(item.id)!, 0) + entrada.freteCentavos;
  if (totalCentavos > TOTAL_MAXIMO) return { ok: false, erros: { geral: "O total da proposta é alto demais" } };
  const atualizadaEm = new Date().toISOString();
  const proposta = { fornecedorId: usuario.fornecedorId!, precos, freteCentavos: entrada.freteCentavos, totalCentavos, atualizadaEm };
  c.propostas = [...c.propostas.filter((p) => p.fornecedorId !== usuario.fornecedorId), proposta];
  return { ok: true, dados: { totalCentavos, atualizadaEm } };
}
