// F1: chamada de Server Action pela tela. A ação pode ser rejeitada no navegador (rede, tempo esgotado):
// a tela recebe um Resultado com erros.geral em vez de uma exceção (AGENTS.md, guia do frontend).
import { describe, expect, it } from "vitest";
import { executar, FALHA_GENERICA, mensagemGeral } from "@/lib/ui/acao";

describe("executar", () => {
  it("repassa o resultado da ação", async () => {
    await expect(executar(async () => ({ ok: true as const, dados: { id: "x" } }))).resolves.toEqual({ ok: true, dados: { id: "x" } });
  });
  it("transforma uma exceção na falha genérica do contrato", async () => {
    const r = await executar(async () => {
      throw new Error("rede");
    });
    expect(r).toEqual({ ok: false, erros: { geral: FALHA_GENERICA } });
    expect(FALHA_GENERICA).toBe("Não foi possível concluir. Tente de novo.");
  });
});

describe("mensagemGeral", () => {
  it("prefere erros.geral, depois mensagem; sem nenhum, null", () => {
    expect(mensagemGeral({ ok: false, erros: { geral: "A" }, mensagem: "B" })).toBe("A");
    expect(mensagemGeral({ ok: false, erros: {}, mensagem: "Acesso negado" })).toBe("Acesso negado");
    expect(mensagemGeral({ ok: false, erros: { titulo: "x" } })).toBeNull();
  });
});
