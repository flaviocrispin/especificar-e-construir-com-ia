import "server-only";
// STUB (tarefa 0.5): substituído pela tarefa S4 (convites e propostas).

import type { CotacaoStub } from "../dados";
import { obterEstado, processarEncerramentosStub } from "../estado";
import { exigirPapel } from "../sessao";
import { acessoNegado, entradaInvalida } from "../../../comum";
import { formatoPropostaOk, validarProposta } from "../../../validacao";
import type { Convite, CotacaoDoFornecedor, EntradaSalvarProposta, PropostaSalva, Resultado } from "../../tipos";

function encerrou(c: CotacaoStub): boolean {
  return c.status === "encerrada" || Date.parse(c.prazo) <= Date.now();
}

/** Só quem enviou proposta tem resultado (H8: "se a sua proposta venceu"). */
function resultadoDe(c: CotacaoStub, fornecedorId: string): Convite["resultado"] {
  const enviou = c.propostas.some((p) => p.fornecedorId === fornecedorId);
  return c.status === "encerrada" && enviou ? (c.vencedorId === fornecedorId ? "venceu" : "nao_venceu") : null;
}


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
      resultado: resultadoDe(c, usuario.fornecedorId!),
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
      resultado: resultadoDe(c, usuario.fornecedorId!),
    },
  };
}

export async function salvarProposta(entrada: EntradaSalvarProposta): Promise<Resultado<PropostaSalva>> {
  const usuario = await exigirPapel("fornecedor");
  if (!usuario) return acessoNegado();
  if (!formatoPropostaOk(entrada)) return entradaInvalida();
  processarEncerramentosStub();
  const c = obterEstado().cotacoes.find((x) => x.id === entrada.cotacaoId && x.convidados.includes(usuario.fornecedorId!));
  if (!c) return acessoNegado();
  if (encerrou(c)) return { ok: false, erros: { geral: "O prazo desta cotação já passou" } };

  const { erros, precos, totalCentavos } = validarProposta(c.itens, entrada);
  if (Object.keys(erros).length > 0) return { ok: false, erros };
  const atualizadaEm = new Date().toISOString();
  const proposta = { fornecedorId: usuario.fornecedorId!, precos, freteCentavos: entrada.freteCentavos, totalCentavos, atualizadaEm };
  c.propostas = [...c.propostas.filter((p) => p.fornecedorId !== usuario.fornecedorId), proposta];
  return { ok: true, dados: { totalCentavos, atualizadaEm } };
}
