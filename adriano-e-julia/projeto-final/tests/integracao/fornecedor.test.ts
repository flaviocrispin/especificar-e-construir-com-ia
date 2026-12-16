/** S4 (H5 a H8): ações reais do fornecedor, contra o Supabase local. */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { pote } from "./cookies";
import { criarCotacaoDireta, criarUsuario, encerrarDireto, entrarComo, servico, vencerPrazo, type Usuario } from "./apoio";
import { listarConvites, obterCotacaoFornecedor, salvarProposta } from "@/lib/servidor/acoes/fornecedor";

const NEGADO = { ok: false, erros: {}, mensagem: "Acesso negado" };
let comprador: Usuario, alfa: Usuario, beta: Usuario, gama: Usuario, delta: Usuario;

beforeAll(async () => {
  [comprador, alfa, beta, gama, delta] = await Promise.all([
    criarUsuario("comprador"), criarUsuario("fornecedor", "Alfa"), criarUsuario("fornecedor", "Beta"),
    criarUsuario("fornecedor", "Gama"), criarUsuario("fornecedor", "Delta"),
  ]);
});
afterEach(() => pote.clear());

/** Exemplo do PRD (H6): 10 un × R$ 12,35 + 3 un × R$ 0,10 + frete R$ 5,00 = R$ 128,80. */
async function cotacaoDoPrd() {
  return criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id, gama.id], quantidades: [10, 3] });
}
const precosDoPrd = (itens: { id: string }[]) => [
  { itemId: itens[0].id, precoUnitarioCentavos: 1235 }, { itemId: itens[1].id, precoUnitarioCentavos: 10 },
];

describe("salvarProposta (H6, H7)", () => {
  it("exemplo do PRD: total de 12.880 centavos, calculado no servidor", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(alfa);
    const r = await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 500 });
    expect(r.ok && r.dados.totalCentavos).toBe(12_880);
    const { data } = await servico().from("propostas").select("total_centavos, frete_centavos").eq("cotacao_id", cot.id).single();
    expect(data).toEqual({ total_centavos: 12_880, frete_centavos: 500 });
  });

  it("um total enviado pelo cliente é ignorado", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(alfa);
    const r = await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 500, totalCentavos: 1 } as never);
    expect(r.ok && r.dados.totalCentavos).toBe(12_880);
  });

  it("item sem preço, preço zero, fracionário e frete negativo: erro em cada campo", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(alfa);
    const faltando = await salvarProposta({ cotacaoId: cot.id, precos: [{ itemId: cot.itens[0].id, precoUnitarioCentavos: 1235 }], freteCentavos: -1 });
    expect(!faltando.ok && Object.keys(faltando.erros).sort()).toEqual(["freteCentavos", `precos.${cot.itens[1].id}`].sort());
    const ruins = await salvarProposta({
      cotacaoId: cot.id, freteCentavos: 0,
      precos: [{ itemId: cot.itens[0].id, precoUnitarioCentavos: 0 }, { itemId: cot.itens[1].id, precoUnitarioCentavos: 1.5 }],
    });
    expect(!ruins.ok && Object.keys(ruins.erros).sort()).toEqual(cot.itens.map((i) => `precos.${i.id}`).sort());
    const { data } = await servico().from("propostas").select("id").eq("cotacao_id", cot.id);
    expect(data).toEqual([]);
  });

  it("corrigir a proposta atualiza o total e o horário da última alteração", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(alfa);
    const primeira = await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 500 });
    await new Promise((r) => setTimeout(r, 20));
    const segunda = await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 0 });
    expect(segunda.ok && segunda.dados.totalCentavos).toBe(12_380);
    expect(primeira.ok && segunda.ok && segunda.dados.atualizadaEm > primeira.dados.atualizadaEm).toBe(true);
    const { data } = await servico().from("propostas").select("id").eq("cotacao_id", cot.id);
    expect(data).toHaveLength(1);
  });

  it("depois do prazo: recusada pela ação e também pelo banco, chamado direto", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(alfa);
    await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 500 });
    await vencerPrazo(cot.id);
    const r = await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 1 });
    expect(r).toEqual({ ok: false, erros: { geral: "O prazo desta cotação já passou" } });
    const { error } = await alfa.cliente.rpc("salvar_proposta", {
      p_cotacao: cot.id, p_precos: precosDoPrd(cot.itens).map((p) => ({ item_id: p.itemId, preco: p.precoUnitarioCentavos })), p_frete: 1,
    });
    expect(error).not.toBeNull();
    const { data } = await servico().from("propostas").select("frete_centavos").eq("cotacao_id", cot.id).single();
    expect(data?.frete_centavos).toBe(500);
  });

  it("fornecedor não convidado: 'Acesso negado', também chamando o banco direto", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(delta);
    expect(await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 0 })).toEqual(NEGADO);
    const { error } = await delta.cliente.rpc("salvar_proposta", {
      p_cotacao: cot.id, p_precos: precosDoPrd(cot.itens).map((p) => ({ item_id: p.itemId, preco: p.precoUnitarioCentavos })), p_frete: 0,
    });
    expect(error).not.toBeNull();
  });

  it("comprador ou visitante: 'Acesso negado'; entrada malformada: 'Entrada inválida'", async () => {
    const cot = await cotacaoDoPrd();
    expect(await salvarProposta({ cotacaoId: cot.id, precos: [], freteCentavos: 0 })).toEqual(NEGADO);
    await entrarComo(comprador);
    expect(await salvarProposta({ cotacaoId: cot.id, precos: [], freteCentavos: 0 })).toEqual(NEGADO);
    await entrarComo(alfa);
    expect(await salvarProposta({ cotacaoId: cot.id } as never)).toEqual({ ok: false, erros: {}, mensagem: "Entrada inválida" });
  });
});

describe("convites e cotação (H5, H8)", () => {
  it("lista só as cotações para as quais foi convidado, marcando se já enviou proposta", async () => {
    const cot = await cotacaoDoPrd();
    const outra = await criarCotacaoDireta({ comprador: comprador.id, convidados: [beta.id, gama.id] });
    await entrarComo(alfa);
    await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 0 });
    const r = await listarConvites();
    const ids = r.ok ? r.dados.map((c) => c.cotacaoId) : [];
    expect(ids).toContain(cot.id);
    expect(ids).not.toContain(outra.id);
    expect(r.ok && r.dados.find((c) => c.cotacaoId === cot.id)).toMatchObject({ status: "aberta", propostaEnviada: true });
  });

  it("traz o resultado de cada convite, sem uma leitura por cotação: venceu, não venceu, ou null (H8)", async () => {
    const [ganha, perde, semProposta, aberta] = await Promise.all([cotacaoDoPrd(), cotacaoDoPrd(), cotacaoDoPrd(), cotacaoDoPrd()]);
    await entrarComo(alfa);
    for (const c of [ganha, perde, aberta]) await salvarProposta({ cotacaoId: c.id, precos: precosDoPrd(c.itens), freteCentavos: 0 });
    await encerrarDireto(ganha.id, alfa.id);
    await encerrarDireto(perde.id, beta.id);
    await encerrarDireto(semProposta.id, beta.id);
    const r = await listarConvites();
    const resultado = (id: string) => (r.ok ? r.dados.find((c) => c.cotacaoId === id)?.resultado : "falhou");
    expect(resultado(ganha.id)).toBe("venceu");
    expect(resultado(perde.id)).toBe("nao_venceu");
    expect(resultado(semProposta.id)).toBeNull();
    expect(resultado(aberta.id)).toBeNull();
  });

  it("não convidado não vê a cotação (H5)", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(delta);
    expect(await obterCotacaoFornecedor(cot.id)).toEqual(NEGADO);
    expect(await obterCotacaoFornecedor("nao-e-uuid")).toEqual(NEGADO);
  });

  it("aberta: itens e a própria proposta, sem resultado", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(alfa);
    const antes = await obterCotacaoFornecedor(cot.id);
    expect(antes.ok && antes.dados).toMatchObject({ status: "aberta", minhaProposta: null, resultado: null });
    expect(antes.ok && antes.dados.itens.map((i) => i.quantidade)).toEqual([10, 3]);
    await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 500 });
    const depois = await obterCotacaoFornecedor(cot.id);
    expect(depois.ok && depois.dados.minhaProposta).toMatchObject({ freteCentavos: 500, totalCentavos: 12_880, precos: precosDoPrd(cot.itens) });
  });

  it("encerrada: só 'venceu' ou 'não venceu', nunca dados dos concorrentes (H8)", async () => {
    const cot = await cotacaoDoPrd();
    for (const [u, preco] of [[alfa, 1235], [beta, 1300]] as const) {
      await entrarComo(u);
      await salvarProposta({ cotacaoId: cot.id, precos: cot.itens.map((i) => ({ itemId: i.id, precoUnitarioCentavos: preco })), freteCentavos: 0 });
    }
    await encerrarDireto(cot.id, alfa.id);

    await entrarComo(alfa);
    const venceu = await obterCotacaoFornecedor(cot.id);
    expect(venceu.ok && venceu.dados.resultado).toBe("venceu");

    await entrarComo(beta);
    const perdeu = await obterCotacaoFornecedor(cot.id);
    expect(perdeu.ok && perdeu.dados.resultado).toBe("nao_venceu");
    expect(Object.keys(perdeu.ok ? perdeu.dados : {}).sort()).toEqual(["itens", "minhaProposta", "prazo", "resultado", "status", "titulo"]);
    expect(JSON.stringify(perdeu)).not.toContain(alfa.id);

    await entrarComo(gama); // convidado, sem proposta
    const semProposta = await obterCotacaoFornecedor(cot.id);
    expect(semProposta.ok && semProposta.dados).toMatchObject({ status: "encerrada", minhaProposta: null, resultado: null });
  });
});

describe("encerrada e ainda não analisada pelo motor (H8)", () => {
  it("sem vencedor definido, quem enviou proposta não recebe 'não venceu': resultado fica null", async () => {
    const cot = await cotacaoDoPrd();
    await entrarComo(alfa);
    await salvarProposta({ cotacaoId: cot.id, precos: precosDoPrd(cot.itens), freteCentavos: 0 });
    await encerrarDireto(cot.id, null);
    const r = await obterCotacaoFornecedor(cot.id);
    expect(r.ok && r.dados).toMatchObject({ status: "encerrada", resultado: null });
    expect(r.ok && r.dados.minhaProposta).not.toBeNull();
  });
});
