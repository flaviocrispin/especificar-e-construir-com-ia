/** S7 (H16): avaliação do fornecedor vencedor e a média por categoria enviada ao motor. */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { pote } from "./cookies";
import { criarCategoria, criarCotacaoDireta, criarPropostaDireta, criarUsuario, encerrarDireto, entrarComo, servico, type Usuario } from "./apoio";
import { avaliarFornecedor, obterCotacaoComprador } from "@/lib/servidor/acoes/comprador";

const NEGADO = { ok: false, erros: {}, mensagem: "Acesso negado" };
const NAO_PODE = { ok: false, erros: { geral: "Esta cotação não pode ser avaliada" } };
let comprador: Usuario, outro: Usuario, compliance: Usuario, alfa: Usuario, beta: Usuario;

beforeAll(async () => {
  [comprador, outro, compliance, alfa, beta] = await Promise.all([
    criarUsuario("comprador"), criarUsuario("comprador"), criarUsuario("compliance"), criarUsuario("fornecedor", "Alfa"), criarUsuario("fornecedor", "Beta"),
  ]);
});
afterEach(() => pote.clear());

async function encerrada(categoriaId?: string, vencedor: Usuario | null = alfa) {
  const cot = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id], categoriaId });
  if (vencedor) await criarPropostaDireta(cot, vencedor.id, 1000);
  await encerrarDireto(cot.id, vencedor?.id ?? null);
  await servico().from("cotacoes").update({ analisada_em: new Date().toISOString() }).eq("id", cot.id);
  return cot;
}

describe("avaliarFornecedor (H16)", () => {
  it("salva a nota para o vencedor, na categoria da cotação; aparece na cotação", async () => {
    const cot = await encerrada();
    await entrarComo(comprador);
    expect(await avaliarFornecedor({ cotacaoId: cot.id, nota: 4 })).toEqual({ ok: true, dados: { nota: 4 } });
    const { data } = await servico().from("avaliacoes").select("fornecedor_id, categoria_id, nota, comprador_id").eq("cotacao_id", cot.id).single();
    expect(data).toEqual({ fornecedor_id: alfa.id, categoria_id: cot.categoriaId, nota: 4, comprador_id: comprador.id });
    const r = await obterCotacaoComprador(cot.id);
    expect(r.ok && r.dados.status === "encerrada" && r.dados.avaliacao).toBe(4);
  });

  it("nota fora de 1 a 5 ou fracionária: 'A nota deve ser de 1 a 5'", async () => {
    const cot = await encerrada();
    await entrarComo(comprador);
    for (const nota of [0, 6, 4.5]) {
      expect(await avaliarFornecedor({ cotacaoId: cot.id, nota })).toEqual({ ok: false, erros: { nota: "A nota deve ser de 1 a 5" } });
    }
  });

  it("já avaliada, aberta, sem vencedor ou de outro comprador: não pode ser avaliada", async () => {
    const avaliada = await encerrada();
    const semVencedor = await encerrada(undefined, null);
    const aberta = await criarCotacaoDireta({ comprador: comprador.id, convidados: [alfa.id, beta.id] });
    await entrarComo(comprador);
    await avaliarFornecedor({ cotacaoId: avaliada.id, nota: 5 });
    for (const id of [avaliada.id, semVencedor.id, aberta.id, crypto.randomUUID(), "x"]) {
      expect(await avaliarFornecedor({ cotacaoId: id, nota: 3 })).toEqual(NAO_PODE);
    }
    const deOutro = await encerrada();
    await entrarComo(outro);
    expect(await avaliarFornecedor({ cotacaoId: deOutro.id, nota: 3 })).toEqual(NAO_PODE);
  });

  it("fornecedor e compliance: 'Acesso negado', também chamando o banco direto", async () => {
    const cot = await encerrada();
    for (const u of [alfa, compliance]) {
      await entrarComo(u);
      expect(await avaliarFornecedor({ cotacaoId: cot.id, nota: 5 })).toEqual(NEGADO);
      const { error } = await u.cliente.rpc("avaliar_fornecedor", { p_cotacao: cot.id, p_nota: 5 });
      expect(error).not.toBeNull();
    }
  });

  it("notas 5, 4 e 3 na categoria: o motor recebe a avaliação \"4.00\"", async () => {
    const categoriaId = await criarCategoria();
    const cots = [await encerrada(categoriaId), await encerrada(categoriaId), await encerrada(categoriaId)];
    await entrarComo(comprador);
    for (const [cot, nota] of cots.map((c, i) => [c, [5, 4, 3][i]] as const)) {
      expect((await avaliarFornecedor({ cotacaoId: cot.id, nota })).ok).toBe(true);
    }
    const { data } = await servico().rpc("historico_categoria", { p_categoria: categoriaId });
    const avaliacoes = (data as { cotacoes: { propostas: { avaliacao: string | null }[] }[] }).cotacoes.flatMap((c) => c.propostas.map((p) => p.avaliacao));
    expect(avaliacoes).toEqual(["4.00", "4.00", "4.00"]);
  });
});
