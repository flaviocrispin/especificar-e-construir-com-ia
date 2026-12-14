// F1 (H2): formatação de dinheiro e datas. Valores esperados calculados à mão.
import { describe, expect, it } from "vitest";
import { campoParaIso, formatarCentavos, formatarDataHora, formatarDiferenca, reaisParaCentavos } from "@/lib/ui/formatar";

describe("formatarCentavos", () => {
  it("12880 vira R$ 128,80 (critério do plano)", () => {
    expect(formatarCentavos(12880)).toBe("R$ 128,80");
  });
  it("agrupa milhares e completa os centavos", () => {
    expect(formatarCentavos(184240)).toBe("R$ 1.842,40");
    expect(formatarCentavos(100000000)).toBe("R$ 1.000.000,00");
    expect(formatarCentavos(5)).toBe("R$ 0,05");
    expect(formatarCentavos(0)).toBe("R$ 0,00");
  });
});

describe("reaisParaCentavos", () => {
  it('"128,80" vira 12880 (critério do plano)', () => {
    expect(reaisParaCentavos("128,80")).toBe(12880);
  });
  it("aceita milhar com ponto, uma casa decimal, inteiro e o prefixo R$", () => {
    expect(reaisParaCentavos("1.842,40")).toBe(184240);
    expect(reaisParaCentavos("0,38")).toBe(38);
    expect(reaisParaCentavos("1,1")).toBe(110);
    expect(reaisParaCentavos("128")).toBe(12800);
    expect(reaisParaCentavos(" R$ 111,20 ")).toBe(11120);
  });
  it("não sofre erro de ponto flutuante", () => {
    // 1,13 * 100 em float dá 112,99999999999999
    expect(reaisParaCentavos("1,13")).toBe(113);
    expect(reaisParaCentavos("0,29")).toBe(29);
  });
  it("devolve null para texto vazio ou inválido", () => {
    for (const v of ["", "  ", "abc", "1,234", "1.2,00", "-5", "12,", "1.000.00"]) {
      expect(reaisParaCentavos(v)).toBeNull();
    }
  });
});

describe("formatarDiferenca", () => {
  it("percentual acima da base, com duas casas e vírgula", () => {
    expect(formatarDiferenca(293000, 280000)).toBe("+4,64%");
    expect(formatarDiferenca(184690, 184240)).toBe("+0,24%");
    expect(formatarDiferenca(280000, 280000)).toBe("+0,00%");
  });
});

describe("formatarDataHora", () => {
  it("exibe em America/Sao_Paulo (UTC-3)", () => {
    expect(formatarDataHora("2026-12-12T21:00:00Z")).toBe("12/12/2026, 18:00");
    expect(formatarDataHora("2026-12-11T01:30:00.000Z")).toBe("10/12/2026, 22:30");
  });
});

describe("campoParaIso", () => {
  it("converte o valor do campo datetime-local para ISO em UTC", () => {
    const iso = campoParaIso("2026-12-12T18:00");
    expect(iso).toMatch(/Z$/);
    expect(new Date(iso).getTime()).toBe(new Date("2026-12-12T18:00").getTime());
  });
  it("campo vazio vira string vazia, para o servidor devolver erros.prazo", () => {
    expect(campoParaIso("")).toBe("");
  });
});
