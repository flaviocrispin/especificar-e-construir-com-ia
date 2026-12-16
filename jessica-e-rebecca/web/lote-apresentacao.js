import { mensagens } from "../src/core/mensagens.js";
import { exportarCsv } from "../src/lote/exportacao.js";
import { rotulosTipo } from "./apresentacao.js";

// Converte o lote processado nos textos da tela, sem tocar no DOM.

export const linhasNaPrevia = 50;

const filtros = {
  todas: () => true,
  validas: (resultado) => resultado.valida,
  invalidas: (resultado) => !resultado.valida,
  duplicadas: (resultado) => resultado.duplicada,
};

function rotuloTipo(tipo) {
  return rotulosTipo[tipo] ?? "Não reconhecido";
}

// Critério 4.2: as primeiras 50 linhas do filtro escolhido. O total do filtro
// vem junto para a tela dizer quantas ficaram só no CSV anotado.
export function previa({ cabecalho, registros, resultados }, filtro) {
  const indiceChave = cabecalho.indexOf("chave");
  const incluir = filtros[filtro];
  const linhas = [];
  let totalNoFiltro = 0;

  resultados.forEach((resultado, indice) => {
    if (!incluir(resultado)) return;
    totalNoFiltro += 1;
    if (linhas.length < linhasNaPrevia) {
      linhas.push({
        numero: indice + 1,
        chave: registros[indice][indiceChave],
        tipoRotulo: rotuloTipo(resultado.tipo),
        valida: resultado.valida,
        formatada: resultado.formatada ?? "—",
        motivo: resultado.motivo ? mensagens[resultado.motivo] : null,
        duplicada: resultado.duplicada,
      });
    }
  });

  return { linhas, totalNoFiltro };
}

// Critério 2.5: totais e contagem por tipo, com os rótulos da tela.
export function itensResumo(resumo) {
  return {
    totais: [
      ["Entradas", resumo.total],
      ["Válidas", resumo.validas],
      ["Inválidas", resumo.invalidas],
      ["Duplicadas", resumo.duplicadas],
    ],
    porTipo: Object.entries(resumo.porTipo).map(([tipo, quantidade]) => [rotuloTipo(tipo), quantidade]),
  };
}

// Critérios 4.2 e 4.6: o CSV anotado completo, com a mesma exportação da CLI.
// A máscara só entra quando a opção está ligada; o padrão é sem máscara.
export function arquivoParaBaixar(lote, nomeOriginal, { mascarar = false } = {}) {
  const base = nomeOriginal.replace(/\.csv$/i, "");
  return {
    nome: `${base}-conferida${mascarar ? "-mascarada" : ""}.csv`,
    conteudo: exportarCsv(lote, { mascarar }),
  };
}
