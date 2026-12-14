/** S2 (H1): validador de CNPJ pelos dígitos verificadores. Valores conferidos à mão. */
import { describe, expect, it } from "vitest";
import { cnpjValido, normalizarCnpj } from "@/lib/servidor/cnpj";

describe("cnpjValido", () => {
  it.each([
    "11.444.777/0001-61", // exemplo clássico: 1º dígito 6, 2º dígito 1
    "11444777000161",
    "90.741.238/0001-60", // fornecedores do cenário fictício
    "90.741.256/0001-42",
  ])("aceita %s", (cnpj) => expect(cnpjValido(cnpj)).toBe(true));

  it.each([
    ["dígito verificador trocado", "11.444.777/0001-62"],
    ["primeiro dígito errado", "11.444.777/0001-71"],
    ["todos os dígitos iguais", "11.111.111/1111-11"],
    ["13 dígitos", "1144477700016"],
    ["15 dígitos", "114447770001611"],
    ["letras", "11.444.777/0001-6A"],
    ["vazio", ""],
  ])("recusa %s", (_, cnpj) => expect(cnpjValido(cnpj)).toBe(false));

  it("resto menor que 2 vira dígito 0 (CNPJ 00.000.000/0001-91)", () => {
    expect(cnpjValido("00.000.000/0001-91")).toBe(true);
  });
});

describe("normalizarCnpj", () => {
  it("deixa só os dígitos", () => expect(normalizarCnpj(" 11.444.777/0001-61 ")).toBe("11444777000161"));
});
