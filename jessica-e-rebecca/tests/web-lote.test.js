import { test } from "node:test";
import assert from "node:assert/strict";

import { conferirPlanilha, limiteWeb } from "../web/lote-execucao.js";

function planilhaComLinhas(quantidade) {
  return ["chave", ...Array.from({ length: quantidade }, () => "52998224725")].join("\n");
}

test("T20 — confere a planilha no próprio navegador com o mesmo processamento da CLI", () => {
  const lote = conferirPlanilha(["nome;chave", "Pessoa A;529.982.247-25", "Pessoa B;texto qualquer"].join("\n"));

  assert.equal(lote.separador, ";");
  assert.deepEqual(lote.resumo, {
    total: 2,
    validas: 1,
    invalidas: 1,
    duplicadas: 0,
    porTipo: { CPF: 1, CNPJ: 0, EMAIL: 0, TELEFONE: 0, EVP: 0, NAO_RECONHECIDO: 1 },
  });
});

test("2.7 — a Web aceita 10 mil linhas e recusa 10.001 informando o limite", () => {
  assert.equal(limiteWeb, 10000);
  assert.equal(conferirPlanilha(planilhaComLinhas(10000)).resumo.total, 10000);
  assert.throws(() => conferirPlanilha(planilhaComLinhas(10001)), /limite de 10000 linhas/);
});

test("2.6 — planilha sem a coluna chave é recusada com a mensagem do leitor", () => {
  assert.throws(() => conferirPlanilha("nome\nPessoa A"), /a planilha deve ter a coluna chave/);
});

test("4.5 — informa o progresso em linhas até chegar ao total", () => {
  const avisos = [];
  conferirPlanilha(planilhaComLinhas(1200), {
    aoProgredir: (processadas, total) => avisos.push([processadas, total]),
  });

  assert.ok(avisos.length >= 2);
  assert.ok(avisos.every(([, total]) => total === 1200));
  assert.ok(avisos.every(([processadas], i) => i === 0 || processadas > avisos[i - 1][0]));
  assert.deepEqual(avisos.at(-1), [1200, 1200]);
});

import { itensResumo, previa } from "../web/lote-apresentacao.js";

function loteMisto() {
  // 60 CPFs válidos iguais (duplicados), 55 textos inválidos e 1 e-mail único.
  const linhas = [
    ...Array.from({ length: 60 }, () => "529.982.247-25"),
    ...Array.from({ length: 55 }, () => "texto qualquer"),
    "p.ix@exemplo.com",
  ];
  return conferirPlanilha(["chave", ...linhas].join("\n"));
}

test("4.2 — a prévia mostra só as primeiras 50 linhas do filtro escolhido", () => {
  const lote = loteMisto();

  const todas = previa(lote, "todas");
  assert.equal(todas.totalNoFiltro, 116);
  assert.equal(todas.linhas.length, 50);
  assert.equal(todas.linhas[0].numero, 1);

  const invalidas = previa(lote, "invalidas");
  assert.equal(invalidas.totalNoFiltro, 55);
  assert.equal(invalidas.linhas.length, 50);
  assert.equal(invalidas.linhas[0].numero, 61);
  assert.deepEqual(invalidas.linhas[0], {
    numero: 61,
    chave: "texto qualquer",
    tipoRotulo: "Não reconhecido",
    valida: false,
    formatada: "—",
    motivo: "formato de chave PIX não reconhecido",
    duplicada: false,
  });

  const validas = previa(lote, "validas");
  assert.equal(validas.totalNoFiltro, 61);
  assert.equal(validas.linhas.at(-1).numero, 50);

  const duplicadas = previa(lote, "duplicadas");
  assert.equal(duplicadas.totalNoFiltro, 60);
  assert.ok(duplicadas.linhas.every((linha) => linha.duplicada && linha.tipoRotulo === "CPF"));
});

test("2.5 — o resumo mostra totais e a contagem por tipo com os rótulos da tela", () => {
  assert.deepEqual(itensResumo(loteMisto().resumo), {
    totais: [
      ["Entradas", 116],
      ["Válidas", 61],
      ["Inválidas", 55],
      ["Duplicadas", 60],
    ],
    porTipo: [
      ["CPF", 60],
      ["CNPJ", 0],
      ["E-mail", 1],
      ["Telefone", 0],
      ["Chave aleatória (EVP)", 0],
      ["Não reconhecido", 55],
    ],
  });
});

import { arquivoParaBaixar } from "../web/lote-apresentacao.js";
import { exportarCsv } from "../src/lote/exportacao.js";

test("4.2 e 4.6 — o download traz todas as linhas, sem máscara por padrão", () => {
  const lote = loteMisto();
  const arquivo = arquivoParaBaixar(lote, "fornecedores.csv");

  assert.equal(arquivo.nome, "fornecedores-conferida.csv");
  assert.equal(arquivo.conteudo, exportarCsv(lote));
  assert.equal(arquivo.conteudo.trimEnd().split("\n").length, 117);
  assert.ok(arquivo.conteudo.includes("529.982.247-25"));
});

test("4.6 — com a opção ligada, o download usa a mesma máscara da exportação da CLI", () => {
  const lote = loteMisto();
  const arquivo = arquivoParaBaixar(lote, "Fornecedores.CSV", { mascarar: true });

  assert.equal(arquivo.nome, "Fornecedores-conferida-mascarada.csv");
  assert.equal(arquivo.conteudo, exportarCsv(lote, { mascarar: true }));
  assert.equal(arquivo.conteudo.trimEnd().split("\n").length, 117);
  assert.ok(!arquivo.conteudo.includes("529.982.247-25"));
  assert.ok(arquivo.conteudo.includes("***.982.247-**"));
});
