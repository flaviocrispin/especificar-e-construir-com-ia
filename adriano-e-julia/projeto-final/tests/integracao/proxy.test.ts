/** S2 (H2): o proxy.ts confere a sessão de verdade (assinatura do token) e o papel em `perfis`. */
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", async () => (await import("./cookies")).modulo);

import { NextRequest } from "next/server";
import { pote } from "./cookies";
import { emailUnico, gerarCnpj } from "./apoio";
import { cadastrarFornecedor } from "@/lib/servidor/acoes/sessao";
import { proxy } from "@/proxy";

afterEach(() => pote.clear());

function requisicao(caminho: string) {
  const cookie = [...pote].map(([n, v]) => `${n}=${v}`).join("; ");
  return new NextRequest(`http://localhost:3000${caminho}`, { headers: cookie ? { cookie } : {} });
}
const destino = (r: Response) => (r.headers.get("location") ? new URL(r.headers.get("location")!).pathname : null);

describe("proxy.ts", () => {
  it("sem sessão: tela interna vai para o login; tela pública segue", async () => {
    expect(destino(await proxy(requisicao("/comprador")))).toBe("/login");
    expect(destino(await proxy(requisicao("/login")))).toBeNull();
  });

  it("fornecedor logado não abre a área do comprador nem a do compliance", async () => {
    await cadastrarFornecedor({ email: emailUnico("px"), senha: "senha-segura-1", razaoSocial: "Px Ltda", cnpj: gerarCnpj() });
    expect(destino(await proxy(requisicao("/comprador/cotacoes")))).toBe("/fornecedor");
    expect(destino(await proxy(requisicao("/compliance")))).toBe("/fornecedor");
    expect(destino(await proxy(requisicao("/fornecedor/convites")))).toBeNull();
  });

  it("cookie forjado não abre tela interna", async () => {
    pote.set("sb-127-auth-token", "base64-eyJhY2Nlc3NfdG9rZW4iOiJmYWxzbyJ9");
    expect(destino(await proxy(requisicao("/fornecedor")))).toBe("/login");
  });
});
