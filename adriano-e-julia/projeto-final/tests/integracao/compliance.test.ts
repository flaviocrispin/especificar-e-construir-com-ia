/** S6 (H14, H15): fila de alertas e triagem com histórico, contra o Supabase local. */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { pote } from "./cookies";
import { criarCategoria, criarCotacaoDireta, criarPropostaDireta, criarUsuario, encerrarDireto, entrarComo, servico, type Usuario } from "./apoio";
import { listarAlertas, mudarStatusAlerta, obterAlerta } from "@/lib/servidor/acoes/compliance";

const NEGADO = { ok: false, erros: {}, mensagem: "Acesso negado" };
let compliance: Usuario, comprador: Usuario, alfa: Usuario, beta: Usuario;

beforeAll(async () => {
  [compliance, comprador, alfa, beta] = await Promise.all([
    criarUsuario("compliance", "Marina Teste"), criarUsuario("comprador"), criarUsuario("fornecedor", "Alfa"), criarUsuario("fornecedor", "Beta"),
  ]);
});
afterEach(() => pote.clear());

async function alerta(regra: "R1" | "R2" | "R3" = "R3") {
  const categoriaId = await criarCategoria();
  const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId });
  await criarPropostaDireta(cot, alfa.id, 1000);
  await criarPropostaDireta(cot, beta.id, 1001);
  await encerrarDireto(cot.id, alfa.id);
  await servico().from("cotacoes").update({ analisada_em: new Date().toISOString() }).eq("id", cot.id);
  const { data, error } = await servico().from("alertas").insert({
    regra, categoria_id: categoriaId, fornecedores: [alfa.id, beta.id], cotacoes: [cot.id],
    evidencias: { cv: "0.000500", limite_cv: "0.01" }, fingerprint: crypto.randomUUID(),
  }).select("id").single();
  if (error) throw error;
  return { id: data.id as string, cotacaoId: cot.id };
}

describe("fila e detalhe (H14)", () => {
  it("lista com categoria, fornecedores e cotações por nome; filtra por status e regra", async () => {
    const a3 = await alerta("R3");
    const a1 = await alerta("R1");
    await entrarComo(compliance);
    const todos = await listarAlertas({});
    const item = todos.ok ? todos.dados.find((a) => a.id === a3.id) : undefined;
    expect(item).toMatchObject({ regra: "R3", status: "novo", cotacoes: [{ id: a3.cotacaoId, titulo: "Cotação de teste" }] });
    expect(item?.fornecedores.map((f) => f.razaoSocial).sort()).toEqual(["Alfa Ltda", "Beta Ltda"]);
    expect(item?.categoria).toMatch(/^Categoria /);

    const soR1 = await listarAlertas({ regra: "R1" });
    expect(soR1.ok && soR1.dados.every((a) => a.regra === "R1")).toBe(true);
    expect(soR1.ok && soR1.dados.some((a) => a.id === a1.id)).toBe(true);
    await mudarStatusAlerta({ alertaId: a1.id, para: "em_analise" });
    const novos = await listarAlertas({ status: "novo" });
    expect(novos.ok && novos.dados.some((a) => a.id === a1.id)).toBe(false);
  });

  it("filtro com valor fora do contrato: 'Entrada inválida'", async () => {
    await entrarComo(compliance);
    expect(await listarAlertas({ regra: "R4" } as never)).toEqual({ ok: false, erros: {}, mensagem: "Entrada inválida" });
  });

  it("detalhe traz evidências e as cotações com todas as propostas", async () => {
    const a = await alerta();
    await entrarComo(compliance);
    const r = await obterAlerta(a.id);
    expect(r.ok && r.dados.evidencias).toEqual({ cv: "0.000500", limite_cv: "0.01" });
    expect(r.ok && r.dados.cotacoes[0].propostas.map((p) => p.totalCentavos).sort()).toEqual([10_000, 10_010]); // 10 unidades × 1000 e × 1001
    expect(r.ok && r.dados.historico).toEqual([]);
  });

  it("alerta inexistente ou id malformado: 'Alerta não encontrado'", async () => {
    await entrarComo(compliance);
    for (const id of [crypto.randomUUID(), "x"]) {
      expect(await obterAlerta(id)).toEqual({ ok: false, erros: {}, mensagem: "Alerta não encontrado" });
    }
  });

  it("comprador e fornecedor não acessam alertas por nenhuma ação (H4, H15)", async () => {
    const a = await alerta();
    for (const u of [comprador, alfa]) {
      await entrarComo(u);
      expect(await listarAlertas({})).toEqual(NEGADO);
      expect(await obterAlerta(a.id)).toEqual(NEGADO);
      expect(await mudarStatusAlerta({ alertaId: a.id, para: "em_analise" })).toEqual(NEGADO);
    }
  });
});

describe("triagem (H15)", () => {
  it("Novo → Em análise sem justificativa; o histórico guarda autor, data, de e para", async () => {
    const a = await alerta();
    await entrarComo(compliance);
    expect(await mudarStatusAlerta({ alertaId: a.id, para: "em_analise" })).toEqual({ ok: true, dados: { status: "em_analise" } });
    const r = await obterAlerta(a.id);
    expect(r.ok && r.dados.alerta.status).toBe("em_analise");
    const [h] = r.ok ? r.dados.historico : [];
    expect(h).toMatchObject({ de: "novo", para: "em_analise", justificativa: null, autor: "Marina Teste" });
    expect(Date.now() - Date.parse(h.em)).toBeLessThan(60_000);
  });

  it("Descartado ou Procedente sem justificativa (ou só espaços) é recusado e nada muda", async () => {
    const a = await alerta();
    await entrarComo(compliance);
    for (const [para, justificativa] of [["descartado", undefined], ["procedente", "   "]] as const) {
      expect(await mudarStatusAlerta({ alertaId: a.id, para, justificativa }))
        .toEqual({ ok: false, erros: { justificativa: "Obrigatória para Descartado e Procedente" } });
    }
    const { data } = await servico().from("alerta_historico").select("id").eq("alerta_id", a.id);
    expect(data).toEqual([]);
  });

  it("Procedente com justificativa grava o texto; repetir o mesmo status é recusado", async () => {
    const a = await alerta();
    await entrarComo(compliance);
    expect((await mudarStatusAlerta({ alertaId: a.id, para: "procedente", justificativa: " Padrão confirmado " })).ok).toBe(true);
    expect(await mudarStatusAlerta({ alertaId: a.id, para: "procedente", justificativa: "de novo" }))
      .toEqual({ ok: false, erros: { para: "O alerta já está neste status" } });
    const r = await obterAlerta(a.id);
    expect(r.ok && r.dados.historico.map((h) => h.justificativa)).toEqual(["Padrão confirmado"]);
  });

  it("status fora do contrato: erro no campo para", async () => {
    const a = await alerta();
    await entrarComo(compliance);
    expect(await mudarStatusAlerta({ alertaId: a.id, para: "arquivado" as never })).toEqual({ ok: false, erros: { para: "Status inválido" } });
  });
});

describe("ordem das validações igual à do stub", () => {
  it("alerta inexistente com Descartado sem justificativa: 'Alerta não encontrado' primeiro", async () => {
    await entrarComo(compliance);
    expect(await mudarStatusAlerta({ alertaId: crypto.randomUUID(), para: "descartado" }))
      .toEqual({ ok: false, erros: {}, mensagem: "Alerta não encontrado" });
  });
});
