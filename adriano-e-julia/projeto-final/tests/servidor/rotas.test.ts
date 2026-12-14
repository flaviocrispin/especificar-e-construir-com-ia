/** S2 (H2): decisão do proxy.ts por rota e papel. */
import { describe, expect, it } from "vitest";
import { decidirAcesso } from "@/lib/servidor/rotas";

describe("decidirAcesso", () => {
  it("rotas públicas passam para todos", () => {
    for (const caminho of ["/", "/login", "/cadastro"]) {
      expect(decidirAcesso(caminho, null)).toEqual({ tipo: "seguir" });
    }
  });

  it("visitante sem sessão numa tela interna vai para o login", () => {
    for (const caminho of ["/comprador", "/fornecedor/cotacoes/1", "/compliance/alertas"]) {
      expect(decidirAcesso(caminho, null)).toEqual({ tipo: "redirecionar", para: "/login" });
    }
  });

  it("cada papel entra na própria área", () => {
    expect(decidirAcesso("/comprador/cotacoes/nova", "comprador")).toEqual({ tipo: "seguir" });
    expect(decidirAcesso("/fornecedor", "fornecedor")).toEqual({ tipo: "seguir" });
    expect(decidirAcesso("/compliance/alertas/a-1", "compliance")).toEqual({ tipo: "seguir" });
  });

  it("papel em área de outro papel é levado ao próprio painel, sem ver dados", () => {
    expect(decidirAcesso("/comprador", "fornecedor")).toEqual({ tipo: "redirecionar", para: "/fornecedor" });
    expect(decidirAcesso("/compliance/alertas", "comprador")).toEqual({ tipo: "redirecionar", para: "/comprador" });
    expect(decidirAcesso("/fornecedor/x", "compliance")).toEqual({ tipo: "redirecionar", para: "/compliance" });
  });

  it("prefixo parecido não conta como área (/compradores não é /comprador)", () => {
    expect(decidirAcesso("/compradores", null)).toEqual({ tipo: "seguir" });
  });
});
