/** Os stubs não têm sessão assinada: na Vercel, sem as variáveis do Supabase, o app recusa em vez de cair neles. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { supabaseConfigurado } from "@/lib/servidor/supabase";

afterEach(() => vi.unstubAllEnvs());

describe("supabaseConfigurado", () => {
  it("local, sem as variáveis: usa os stubs", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(supabaseConfigurado()).toBe(false);
  });

  it("com URL e chave publicável: usa as ações reais", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "chave-de-teste");
    expect(supabaseConfigurado()).toBe(true);
  });

  it("na Vercel, sem as variáveis: erro, nunca os stubs", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(() => supabaseConfigurado()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });
});
