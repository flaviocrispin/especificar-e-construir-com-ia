import { mensagens } from "../core/mensagens.js";
import { mascararChave } from "./mascaramento.js";

export const colunasResultado = [
  "tipo",
  "valida",
  "chave_normalizada",
  "chave_formatada",
  "motivo_erro",
  "duplicada",
];

function simOuNao(valor) {
  return valor ? "sim" : "não";
}

function campoCsv(valor, separador) {
  const texto = String(valor);
  if (texto.includes(separador) || /["\r\n]/.test(texto)) {
    return `"${texto.replaceAll('"', '""')}"`;
  }
  return texto;
}

function camposResultado(resultado, ocultar) {
  return [
    resultado.tipo ?? "",
    simOuNao(resultado.valida),
    resultado.normalizada ? ocultar(resultado.normalizada) : "",
    resultado.formatada ? ocultar(resultado.formatada) : "",
    resultado.motivo ? mensagens[resultado.motivo] : "",
    simOuNao(resultado.duplicada),
  ];
}

// Serializa o lote processado com o separador original: as colunas de entrada
// na mesma ordem, seguidas das seis colunas de resultado (critério 2.1).
// Com mascarar, a chave aparece mascarada na coluna original e nas colunas de
// resultado; tipo, validade, motivo e duplicidade não mudam (critério 3.5).
export function exportarCsv({ separador, cabecalho, registros, resultados }, { mascarar = false } = {}) {
  const indiceChave = cabecalho.indexOf("chave");
  const linhas = [[...cabecalho, ...colunasResultado]];

  registros.forEach((campos, indice) => {
    const resultado = resultados[indice];
    const ocultar = mascarar ? (valor) => mascararChave(valor, resultado.tipo) : (valor) => valor;
    const originais = campos.map((campo, coluna) => (coluna === indiceChave ? ocultar(campo) : campo));
    linhas.push([...originais, ...camposResultado(resultado, ocultar)]);
  });

  return linhas
    .map((campos) => campos.map((campo) => campoCsv(campo, separador)).join(separador))
    .join("\n")
    .concat("\n");
}
