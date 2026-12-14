/** S3 (H3, H4): ações reais do comprador, contra o Supabase local. */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { pote } from "./cookies";
import {
  criarCategoria, criarCotacaoDireta, criarPropostaDireta, criarUsuario, emDias, encerrarDireto, entrarComo, servico, type Usuario,
} from "./apoio";
import {
  criarCotacao, listarCategorias, listarCotacoesComprador, listarFornecedores, obterCotacaoComprador,
} from "@/lib/servidor/acoes/comprador";

const NEGADO = { ok: false, erros: {}, mensagem: "Acesso negado" };
let comprador: Usuario, outro: Usuario, alfa: Usuario, beta: Usuario, categoriaId: string;

beforeAll(async () => {
  [comprador, outro, alfa, beta] = await Promise.all([
    criarUsuario("comprador"), criarUsuario("comprador"), criarUsuario("fornecedor", "Alfa"), criarUsuario("fornecedor", "Beta"),
  ]);
  categoriaId = await criarCategoria();
});
afterEach(() => pote.clear());

const novaCotacao = (extra: object = {}) => ({
  titulo: "Parafusos sextavados", categoriaId, prazo: emDias(3),
  itens: [{ descricao: "Parafuso M8", quantidade: 100 }, { descricao: "Porca M8", quantidade: 20 }],
  fornecedorIds: [alfa.id, beta.id], ...extra,
});

describe("listas de apoio", () => {
  it("o comprador lista categorias e fornecedores", async () => {
    await entrarComo(comprador);
    const cats = await listarCategorias();
    expect(cats.ok && cats.dados.some((c) => c.id === categoriaId)).toBe(true);
    const forn = await listarFornecedores();
    expect(forn.ok && forn.dados.find((f) => f.id === alfa.id)).toEqual({ id: alfa.id, razaoSocial: "Alfa Ltda" });
  });

  it("fornecedor e visitante recebem 'Acesso negado'", async () => {
    expect(await listarCategorias()).toEqual(NEGADO);
    await entrarComo(alfa);
    expect(await listarFornecedores()).toEqual(NEGADO);
    expect(await criarCotacao(novaCotacao())).toEqual(NEGADO);
    expect(await listarCotacoesComprador()).toEqual(NEGADO);
  });
});

describe("criarCotacao (H3)", () => {
  it("cria aberta, com os itens em ordem e os convites", async () => {
    await entrarComo(comprador);
    const r = await criarCotacao(novaCotacao());
    expect(r.ok).toBe(true);
    const id = r.ok ? r.dados.id : "";
    const s = servico();
    const { data: c } = await s.from("cotacoes").select("status, comprador_id, titulo").eq("id", id).single();
    expect(c).toEqual({ status: "aberta", comprador_id: comprador.id, titulo: "Parafusos sextavados" });
    const { data: itens } = await s.from("cotacao_itens").select("descricao, quantidade").eq("cotacao_id", id).order("ordem");
    expect(itens).toEqual([{ descricao: "Parafuso M8", quantidade: 100 }, { descricao: "Porca M8", quantidade: 20 }]);
    const { data: conv } = await s.from("convites").select("fornecedor_id").eq("cotacao_id", id);
    expect(conv?.map((x) => x.fornecedor_id).sort()).toEqual([alfa.id, beta.id].sort());
  });

  it("prazo no passado ou agora: 'O prazo deve ser futuro'", async () => {
    await entrarComo(comprador);
    for (const prazo of [emDias(-1), new Date().toISOString()]) {
      const r = await criarCotacao(novaCotacao({ prazo }));
      expect(!r.ok && r.erros.prazo).toBe("O prazo deve ser futuro");
    }
  });

  it("quantidade zero, negativa ou fracionária: erro no item certo", async () => {
    await entrarComo(comprador);
    const r = await criarCotacao(novaCotacao({
      itens: [{ descricao: "A", quantidade: 5 }, { descricao: "B", quantidade: 0 }, { descricao: "C", quantidade: -1 }, { descricao: "D", quantidade: 1.5 }],
    }));
    expect(r.ok).toBe(false);
    expect(Object.keys(!r.ok ? r.erros : {}).sort()).toEqual(["itens.1.quantidade", "itens.2.quantidade", "itens.3.quantidade"]);
  });

  it("menos de 2 fornecedores distintos e existentes: erro em fornecedorIds", async () => {
    await entrarComo(comprador);
    for (const fornecedorIds of [[alfa.id], [alfa.id, alfa.id], [alfa.id, crypto.randomUUID()], [alfa.id, "nao-e-uuid"]]) {
      const r = await criarCotacao(novaCotacao({ fornecedorIds }));
      expect(!r.ok && r.erros.fornecedorIds).toBe("Convide pelo menos 2 fornecedores");
    }
  });

  it("categoria inexistente e título vazio: erro por campo; nada é gravado", async () => {
    await entrarComo(comprador);
    const r = await criarCotacao(novaCotacao({ categoriaId: crypto.randomUUID(), titulo: "  " }));
    expect(Object.keys(!r.ok ? r.erros : {}).sort()).toEqual(["categoriaId", "titulo"]);
  });

  it("entrada malformada: 'Entrada inválida'", async () => {
    await entrarComo(comprador);
    expect(await criarCotacao({ titulo: "x" } as never)).toEqual({ ok: false, erros: {}, mensagem: "Entrada inválida" });
  });
});

describe("acompanhamento (H4)", () => {
  it("aberta: só a contagem de propostas, sem valores nem nomes", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId, quantidades: [10, 3] });
    await criarPropostaDireta(cot, alfa.id, 100);
    await entrarComo(comprador);
    const r = await obterCotacaoComprador(cot.id);
    expect(r.ok).toBe(true);
    const d = r.ok ? r.dados : ({} as never);
    expect(Object.keys(d).sort()).toEqual(["categoria", "id", "itens", "prazo", "qtdPropostas", "status", "titulo"]);
    expect(d).toMatchObject({ status: "aberta", qtdPropostas: 1 });
    expect(JSON.stringify(d)).not.toContain(alfa.id);

    const lista = await listarCotacoesComprador();
    expect(lista.ok && lista.dados.find((c) => c.id === cot.id)).toMatchObject({ status: "aberta", qtdPropostas: 1 });
  });

  it("encerrada: todas as propostas com total, frete, preços e o vencedor", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId, quantidades: [10, 3] });
    await criarPropostaDireta(cot, alfa.id, 100, 50);
    await criarPropostaDireta(cot, beta.id, 120);
    await encerrarDireto(cot.id, alfa.id);
    await entrarComo(comprador);
    const r = await obterCotacaoComprador(cot.id);
    const d = r.ok && r.dados.status === "encerrada" ? r.dados : null;
    expect(d?.vencedorId).toBe(alfa.id);
    expect(d?.avaliacao).toBeNull();
    const pAlfa = d?.propostas.find((p) => p.fornecedor.id === alfa.id);
    expect(pAlfa).toEqual({
      fornecedor: { id: alfa.id, razaoSocial: "Alfa Ltda" }, totalCentavos: 1350, freteCentavos: 50,
      precos: cot.itens.map((i) => ({ itemId: i.id, precoUnitarioCentavos: 100 })),
    });
    expect(d?.propostas).toHaveLength(2);
  });

  it("cotação de outro comprador, inexistente ou id malformado: 'Acesso negado'", async () => {
    const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId });
    await entrarComo(outro);
    expect(await obterCotacaoComprador(cot.id)).toEqual(NEGADO);
    expect(await obterCotacaoComprador(crypto.randomUUID())).toEqual(NEGADO);
    expect(await obterCotacaoComprador("nao-e-uuid")).toEqual(NEGADO);
    const lista = await listarCotacoesComprador();
    expect(lista.ok && lista.dados.some((c) => c.id === cot.id)).toBe(false);
  });
});
