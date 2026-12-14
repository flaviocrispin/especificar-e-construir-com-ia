/** Validador de CNPJ (H1). O banco confere o mesmo algoritmo em privado.cnpj_valido. */

export const normalizarCnpj = (texto: string) => texto.replace(/\D/g, "");

function digitoVerificador(numeros: number[]): number {
  const pesos = numeros.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const resto = numeros.reduce((soma, n, i) => soma + n * pesos[i], 0) % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** Aceita com ou sem máscara; recusa letras, tamanho diferente de 14 e todos os dígitos iguais. */
export function cnpjValido(texto: string): boolean {
  if (!/^[\d./\s-]*$/.test(texto)) return false;
  const cnpj = normalizarCnpj(texto);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const d = [...cnpj].map(Number);
  return digitoVerificador(d.slice(0, 12)) === d[12] && digitoVerificador(d.slice(0, 13)) === d[13];
}
