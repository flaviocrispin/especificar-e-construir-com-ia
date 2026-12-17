/**
 * Com Cache Components, o `next dev` pré-renderiza as telas para validar a navegação instantânea. O cliente do
 * Supabase lê o relógio (Date.now) ao conferir a sessão e faz consultas que seriam cortadas no meio, o que aparecia
 * como "Date.now() while prerendering" e `acao_falhou` no log. O `clienteDoUsuario` precisa esperar o `io()`
 * antes de criar o cliente: durante a pré-renderização ele nunca resolve, e numa requisição resolve na hora.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const io = vi.fn();
const cookies = vi.fn(async () => ({ getAll: () => [], set: () => {} }));
const createServerClient = vi.fn(() => ({ cliente: true }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: () => io() }));
vi.mock("next/headers", () => ({ cookies: () => cookies() }));
vi.mock("@supabase/ssr", () => ({ createServerClient: (...a: unknown[]) => createServerClient(...(a as [])) }));

const { clienteDoUsuario } = await import("@/lib/servidor/supabase");

describe("clienteDoUsuario espera o io() antes de abrir a sessão", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "chave-publica-de-teste";
  });

  it("na pré-renderização (io pendente), não cria o cliente nem lê o relógio", async () => {
    io.mockReturnValue(new Promise(() => {}));
    const agora = vi.spyOn(Date, "now");
    void clienteDoUsuario();
    await new Promise((r) => setTimeout(r, 20));
    expect(io).toHaveBeenCalledTimes(1);
    expect(createServerClient).not.toHaveBeenCalled();
    expect(agora).not.toHaveBeenCalled();
    agora.mockRestore();
  });

  it("numa requisição (io resolvido), cria o cliente com os cookies da sessão", async () => {
    io.mockResolvedValue(undefined);
    await expect(clienteDoUsuario()).resolves.toEqual({ cliente: true });
    expect(createServerClient).toHaveBeenCalledTimes(1);
  });
});
