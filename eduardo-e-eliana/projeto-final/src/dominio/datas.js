// Datas são texto AAAA-MM-DD, sem hora, para evitar erros de fuso (design.md).

function doisDigitos(numero) {
  return String(numero).padStart(2, "0");
}

/**
 * Devolve as datas de um mês, em ordem, no formato AAAA-MM-DD.
 * @param {number} ano  ex.: 2026
 * @param {number} mes  1 (janeiro) a 12 (dezembro)
 * @returns {string[]}
 */
export function diasDoMes(ano, mes) {
  // Dia 0 do mês seguinte é o último dia deste mês. UTC para não depender do fuso.
  const quantidade = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const prefixo = `${ano}-${doisDigitos(mes)}-`;

  return Array.from(
    { length: quantidade },
    (_, indice) => prefixo + doisDigitos(indice + 1),
  );
}
