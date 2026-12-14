/** Uma falha inesperada na ação real (banco fora do ar, por exemplo) vira a falha genérica do contrato, nunca uma exceção. */
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/servidor/real/comprador", () => ({
  listarCategorias: async () => { throw new Error("PostgREST 503"); },
}));
vi.mock("@/lib/servidor/real/sessao", () => ({
  entrar: async () => { throw new Error("timeout"); },
}));

import { listarCategorias } from "@/lib/servidor/acoes/comprador";
import { entrar } from "@/lib/servidor/acoes/sessao";

const FALHA = { ok: false, erros: { geral: "Não foi possível concluir. Tente de novo." } };

afterEach(() => vi.unstubAllEnvs());

describe("fachadas no modo real", () => {
  it("exceção na ação real devolve a falha genérica", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "chave-de-teste");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    expect(await listarCategorias()).toEqual(FALHA);
    expect(await entrar({ email: "a@exemplo.test", senha: "x" })).toEqual(FALHA);
    const linhas = log.mock.calls.map((c) => String(c[0]));
    expect(linhas.some((l) => l.includes('"acao":"listarCategorias"'))).toBe(true);
    expect(linhas.join("\n")).not.toContain("a@exemplo.test"); // log sem e-mail
    log.mockRestore();
  });
});
