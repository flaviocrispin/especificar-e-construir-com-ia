import "server-only";
// STUB (tarefa 0.5): substituído pela tarefa S6 (alertas e triagem).

import type { AlertaStub } from "../dados";
import { obterEstado } from "../estado";
import { exigirPapel } from "../sessao";
import { acessoNegado, ehObjeto, ehTexto, entradaInvalida } from "../../../comum";
import type {
  AlertaDetalhe, AlertaResumo, EntradaMudarStatus, FiltroAlertas, Resultado, StatusAlerta,
} from "../../tipos";

const STATUS: StatusAlerta[] = ["novo", "em_analise", "descartado", "procedente"];

function resumo(a: AlertaStub): AlertaResumo {
  const estado = obterEstado();
  return {
    id: a.id,
    regra: a.regra,
    categoria: estado.categorias.find((c) => c.id === a.categoriaId)?.nome ?? "",
    fornecedores: a.fornecedores.map((id) => ({ id, razaoSocial: estado.fornecedores.find((f) => f.id === id)?.razaoSocial ?? "" })),
    cotacoes: a.cotacoes.map((id) => ({ id, titulo: estado.cotacoes.find((c) => c.id === id)?.titulo ?? "" })),
    status: a.status,
    criadoEm: a.criadoEm,
  };
}

export async function listarAlertas(filtro: FiltroAlertas = {}): Promise<Resultado<AlertaResumo[]>> {
  if (!(await exigirPapel("compliance"))) return acessoNegado();
  // Mesma validação da ação real: filtro precisa ser um objeto, com status e regra dentro do contrato.
  if (!ehObjeto(filtro)
    || (filtro.status !== undefined && !STATUS.includes(filtro.status))
    || (filtro.regra !== undefined && !(["R1", "R2", "R3"] as const).includes(filtro.regra))) {
    return entradaInvalida();
  }
  const dados = obterEstado().alertas
    .filter((a) => (!filtro.status || a.status === filtro.status) && (!filtro.regra || a.regra === filtro.regra))
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .map(resumo);
  return { ok: true, dados };
}

export async function obterAlerta(id: string): Promise<Resultado<AlertaDetalhe>> {
  if (!(await exigirPapel("compliance"))) return acessoNegado();
  const estado = obterEstado();
  const a = estado.alertas.find((x) => x.id === id);
  if (!a) return { ok: false, erros: {}, mensagem: "Alerta não encontrado" };
  return {
    ok: true,
    dados: {
      alerta: resumo(a),
      evidencias: structuredClone(a.evidencias),
      cotacoes: a.cotacoes.map((cid) => {
        const c = estado.cotacoes.find((x) => x.id === cid)!;
        return {
          id: c.id,
          titulo: c.titulo,
          propostas: c.propostas.map((p) => ({
            fornecedor: { id: p.fornecedorId, razaoSocial: estado.fornecedores.find((f) => f.id === p.fornecedorId)?.razaoSocial ?? "" },
            totalCentavos: p.totalCentavos,
          })),
        };
      }),
      historico: a.historico.map((h) => ({ ...h })),
    },
  };
}

export async function mudarStatusAlerta(entrada: EntradaMudarStatus): Promise<Resultado<{ status: StatusAlerta }>> {
  const usuario = await exigirPapel("compliance");
  if (!usuario) return acessoNegado();
  if (!ehObjeto(entrada) || !ehTexto(entrada.alertaId) || !ehTexto(entrada.para)
    || (entrada.justificativa !== undefined && !ehTexto(entrada.justificativa))) {
    return entradaInvalida();
  }
  const a = obterEstado().alertas.find((x) => x.id === entrada.alertaId);
  if (!a) return { ok: false, erros: {}, mensagem: "Alerta não encontrado" };
  if (!STATUS.includes(entrada.para)) return { ok: false, erros: { para: "Status inválido" } };
  if (entrada.para === a.status) return { ok: false, erros: { para: "O alerta já está neste status" } };
  const justificativa = entrada.justificativa?.trim() || null;
  if ((entrada.para === "descartado" || entrada.para === "procedente") && !justificativa) {
    return { ok: false, erros: { justificativa: "Obrigatória para Descartado e Procedente" } };
  }
  a.historico.push({ de: a.status, para: entrada.para, justificativa, autor: usuario.nome, em: new Date().toISOString() });
  a.status = entrada.para;
  return { ok: true, dados: { status: entrada.para } };
}
