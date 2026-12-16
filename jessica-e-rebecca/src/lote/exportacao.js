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

// Proteção contra fórmulas (design, "Preocupações transversais"): planilhas
// interpretam células que começam com =, +, - ou @ (e tabulação ou retorno de
// carro, usados para escondê-los) como fórmula. O prefixo ' força texto. Vale
// para todas as células, porque a chave normalizada também vem da entrada:
// "=1+1@exemplo.com" é um e-mail válido e "+5561912345678", um telefone.
const inicioDeFormula = /^[=+\-@\t\r]/;

function protegerFormula(texto) {
  return inicioDeFormula.test(texto) ? `'${texto}` : texto;
}

function campoCsv(valor, separador) {
  const texto = protegerFormula(String(valor));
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
// A proteção contra fórmulas é aplicada por último, sobre o valor já mascarado.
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
