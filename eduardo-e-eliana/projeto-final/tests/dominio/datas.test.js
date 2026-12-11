import { describe, expect, it } from "vitest";
import { diasDoMes } from "@/dominio/datas";

describe("diasDoMes", () => {
  it("janeiro de 2026 tem 31 dias", () => {
    expect(diasDoMes(2026, 1)).toHaveLength(31);
  });

  it("fevereiro de 2026 tem 28 dias", () => {
    expect(diasDoMes(2026, 2)).toHaveLength(28);
  });

  it("fevereiro de 2028 tem 29 dias (ano bissexto)", () => {
    expect(diasDoMes(2028, 2)).toHaveLength(29);
  });

  it("a primeira data de março de 2026 é 2026-03-01", () => {
    expect(diasDoMes(2026, 3)[0]).toBe("2026-03-01");
  });

  it("devolve as datas em ordem, no formato AAAA-MM-DD", () => {
    const dias = diasDoMes(2026, 2);
    expect(dias[8]).toBe("2026-02-09");
    expect(dias.at(-1)).toBe("2026-02-28");
  });
});
