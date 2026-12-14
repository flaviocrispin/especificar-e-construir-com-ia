/** S6 (H14, H15): fila de alertas e triagem. Só o compliance passa; a RLS também só libera para ele. */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AlertaDetalhe, AlertaResumo, EntradaMudarStatus, Evidencias, FiltroAlertas, Regra, Resultado, StatusAlerta,
} from "../acoes/tipos";
import { acessoNegado, ehObjeto, ehTexto, ehUuid, entradaInvalida } from "../comum";
import { processarPendentes } from "../encerramento";
import { clienteDoUsuario } from "../supabase";
import { exigirPapel, registrar } from "./comum";

const STATUS: StatusAlerta[] = ["novo", "em_analise", "descartado", "procedente"];
const REGRAS: Regra[] = ["R1", "R2", "R3"];
const NAO_ENCONTRADO = { ok: false as const, erros: {}, mensagem: "Alerta não encontrado" };
const FALHA = (acao: string) => {
  registrar("acao_falhou", { acao });
  return { ok: false as const, erros: { geral: "Não foi possível concluir. Tente de novo." } };
};

type LinhaAlerta = {
  id: string; regra: Regra; status: StatusAlerta; criado_em: string; fornecedores: string[]; cotacoes: string[];
  evidencias: Evidencias; categorias: { nome: string } | null;
};

/** Troca os ids de fornecedores e cotações dos alertas por nome e título. */
async function resumir(cliente: SupabaseClient, alertas: LinhaAlerta[]): Promise<AlertaResumo[]> {
  const idsForn = [...new Set(alertas.flatMap((a) => a.fornecedores))];
  const idsCot = [...new Set(alertas.flatMap((a) => a.cotacoes))];
  const [{ data: forn }, { data: cots }] = await Promise.all([
    idsForn.length ? cliente.from("fornecedores").select("id, razao_social").in("id", idsForn) : Promise.resolve({ data: [] }),
    idsCot.length ? cliente.from("cotacoes").select("id, titulo").in("id", idsCot) : Promise.resolve({ data: [] }),
  ]);
  const razao = new Map((forn ?? []).map((f: { id: string; razao_social: string }) => [f.id, f.razao_social]));
  const titulo = new Map((cots ?? []).map((c: { id: string; titulo: string }) => [c.id, c.titulo]));
  return alertas.map((a) => ({
    id: a.id, regra: a.regra, categoria: a.categorias?.nome ?? "",
    fornecedores: a.fornecedores.map((id) => ({ id, razaoSocial: razao.get(id) ?? "" })),
    cotacoes: a.cotacoes.map((id) => ({ id, titulo: titulo.get(id) ?? "" })),
    status: a.status, criadoEm: new Date(a.criado_em).toISOString(),
  }));
}

const COLUNAS = "id, regra, status, criado_em, fornecedores, cotacoes, evidencias, categorias(nome)";

export async function listarAlertas(filtro: FiltroAlertas = {}): Promise<Resultado<AlertaResumo[]>> {
  const cliente = await clienteDoUsuario();
  if (!(await exigirPapel(cliente, "compliance"))) return acessoNegado();
  if (!ehObjeto(filtro)
    || (filtro.status !== undefined && !STATUS.includes(filtro.status))
    || (filtro.regra !== undefined && !REGRAS.includes(filtro.regra))) {
    return entradaInvalida();
  }
  await processarPendentes();
  let consulta = cliente.from("alertas").select(COLUNAS).order("criado_em", { ascending: false });
  if (filtro.status) consulta = consulta.eq("status", filtro.status);
  if (filtro.regra) consulta = consulta.eq("regra", filtro.regra);
  const { data, error } = await consulta.returns<LinhaAlerta[]>();
  if (error) return FALHA("listarAlertas");
  return { ok: true, dados: await resumir(cliente, data) };
}

export async function obterAlerta(id: string): Promise<Resultado<AlertaDetalhe>> {
  const cliente = await clienteDoUsuario();
  if (!(await exigirPapel(cliente, "compliance"))) return acessoNegado();
  if (!ehUuid(id)) return NAO_ENCONTRADO;
  await processarPendentes();
  const { data: a, error } = await cliente.from("alertas").select(COLUNAS).eq("id", id).returns<LinhaAlerta[]>().maybeSingle();
  if (error) return FALHA("obterAlerta");
  if (!a) return NAO_ENCONTRADO;
  const [alerta] = await resumir(cliente, [a]);

  const { data: propostas, error: e1 } = await cliente.from("propostas")
    .select("cotacao_id, fornecedor_id, total_centavos").in("cotacao_id", a.cotacoes).order("total_centavos");
  if (e1) return FALHA("obterAlerta");
  const razao = new Map(alerta.fornecedores.map((f) => [f.id, f.razaoSocial]));
  const faltando = [...new Set((propostas ?? []).map((p) => p.fornecedor_id))].filter((f) => !razao.has(f));
  if (faltando.length) {
    const { data: extra, error: e2 } = await cliente.from("fornecedores").select("id, razao_social").in("id", faltando);
    if (e2) return FALHA("obterAlerta");
    for (const f of extra ?? []) razao.set(f.id, f.razao_social);
  }

  const { data: historico, error: e3 } = await cliente.from("alerta_historico")
    .select("de, para, justificativa, em, autor_id").eq("alerta_id", a.id).order("em").order("id");
  if (e3) return FALHA("obterAlerta");
  const autores = [...new Set((historico ?? []).map((h) => h.autor_id))];
  const { data: perfis } = autores.length
    ? await cliente.from("perfis").select("id, nome").in("id", autores)
    : { data: [] as { id: string; nome: string }[] };
  const nome = new Map((perfis ?? []).map((p) => [p.id, p.nome]));

  return {
    ok: true,
    dados: {
      alerta,
      evidencias: a.evidencias,
      cotacoes: alerta.cotacoes.map((c) => ({
        id: c.id, titulo: c.titulo,
        propostas: (propostas ?? []).filter((p) => p.cotacao_id === c.id).map((p) => ({
          fornecedor: { id: p.fornecedor_id, razaoSocial: razao.get(p.fornecedor_id) ?? "" }, totalCentavos: p.total_centavos,
        })),
      })),
      historico: (historico ?? []).map((h) => ({
        de: h.de, para: h.para, justificativa: h.justificativa, autor: nome.get(h.autor_id) ?? "", em: new Date(h.em).toISOString(),
      })),
    },
  };
}

export async function mudarStatusAlerta(entrada: EntradaMudarStatus): Promise<Resultado<{ status: StatusAlerta }>> {
  const cliente = await clienteDoUsuario();
  if (!(await exigirPapel(cliente, "compliance"))) return acessoNegado();
  if (!ehObjeto(entrada) || !ehTexto(entrada.alertaId) || !ehTexto(entrada.para)
    || (entrada.justificativa !== undefined && !ehTexto(entrada.justificativa))) {
    return entradaInvalida();
  }
  // Mesma ordem de validação do stub: alerta, status, mesmo status, justificativa.
  if (!ehUuid(entrada.alertaId)) return NAO_ENCONTRADO;
  const { data: atual, error: erroLeitura } = await cliente.from("alertas").select("status").eq("id", entrada.alertaId).maybeSingle();
  if (erroLeitura) return FALHA("mudarStatusAlerta");
  if (!atual) return NAO_ENCONTRADO;
  if (!STATUS.includes(entrada.para)) return { ok: false, erros: { para: "Status inválido" } };
  if (atual.status === entrada.para) return { ok: false, erros: { para: "O alerta já está neste status" } };
  const justificativa = entrada.justificativa?.trim() || null;
  if ((entrada.para === "descartado" || entrada.para === "procedente") && !justificativa) {
    return { ok: false, erros: { justificativa: "Obrigatória para Descartado e Procedente" } };
  }

  const { error } = await cliente.rpc("mudar_status_alerta", { p_alerta: entrada.alertaId, p_para: entrada.para, p_justificativa: justificativa });
  if (error) {
    if (error.message === "mesmo_status") return { ok: false, erros: { para: "O alerta já está neste status" } };
    if (error.message === "alerta_nao_encontrado") return NAO_ENCONTRADO;
    if (error.message === "acesso_negado") return acessoNegado();
    return FALHA("mudarStatusAlerta");
  }
  registrar("alerta_triado", { alerta_id: entrada.alertaId, para: entrada.para });
  return { ok: true, dados: { status: entrada.para } };
}
