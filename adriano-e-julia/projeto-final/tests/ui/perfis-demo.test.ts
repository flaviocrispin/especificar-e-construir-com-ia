// Atalhos de demonstração: um perfil por papel de compra e um só fornecedor (os outros seguem no cenário).
import { describe, expect, it } from "vitest";
import { emailVisualDemo, iniciais, nomeDoRotulo, perfisParaTroca } from "@/lib/ui/perfisDemo";

const acessos = [
  { id: "x-f2", rotulo: "Fornecedor: Beta Fixadores", papel: "fornecedor" as const },
  { id: "x-cp", rotulo: "Compliance: Marina Souza", papel: "compliance" as const },
  { id: "x-f1", rotulo: "Fornecedor: Alfa Parafusos", papel: "fornecedor" as const },
  { id: "x-co", rotulo: "Comprador: Rafael Lima", papel: "comprador" as const },
];

describe("perfisParaTroca", () => {
  it("ordena comprador, fornecedor e compliance, com só o primeiro fornecedor da lista", () => {
    expect(perfisParaTroca(acessos).map((a) => a.id)).toEqual(["x-co", "x-f2", "x-cp"]);
  });
  it("lista vazia continua vazia", () => {
    expect(perfisParaTroca([])).toEqual([]);
  });
});

describe("nomeDoRotulo e iniciais", () => {
  it("tira o papel do rótulo", () => {
    expect(nomeDoRotulo("Compliance: Marina Souza")).toBe("Marina Souza");
    expect(nomeDoRotulo("Sem papel")).toBe("Sem papel");
  });
  it("usa a primeira letra das duas primeiras palavras", () => {
    expect(iniciais("Rafael Lima")).toBe("RL");
    expect(iniciais("alfa")).toBe("A");
    expect(iniciais("  ")).toBe("?");
  });
});

describe("emailVisualDemo", () => {
  it("gera um endereço fictício sem depender do contrato", () => {
    expect(emailVisualDemo("Compliance: Marina Souza")).toBe("marina.souza@example.com");
    expect(emailVisualDemo("Fornecedor: Alfa Fixadores Ltda")).toBe("alfa.fixadores.ltda@example.com");
  });
});
