/** X1: o script só roda contra a nuvem com --confirmar (proteção contra rodar no projeto errado). */
import { describe, expect, it } from "vitest";
import { alvoLocal } from "@/lib/servidor/demo/restaurar";

describe("alvoLocal", () => {
  it("reconhece o Supabase local", () => {
    expect(alvoLocal("http://127.0.0.1:54321")).toBe(true);
    expect(alvoLocal("http://localhost:54321")).toBe(true);
  });
  it("trata qualquer outro endereço como nuvem", () => {
    expect(alvoLocal("https://abcd.supabase.co")).toBe(false);
    expect(alvoLocal("http://127.0.0.1.exemplo.test")).toBe(false);
  });
});
