import { test } from "node:test";
import assert from "node:assert/strict";

import { lerCsv } from "../src/lote/leitura.js";

test("2.1 — CSV com vírgula e CSV com ponto e vírgula e BOM produzem o mesmo cabeçalho e os mesmos valores", () => {
  const comVirgula = [
    "nome,chave",
    "Pessoa A,529.982.247-25",
    "Empresa B,11.222.333/0001-81",
  ].join("\n");

  const comPontoEVirgulaEBom = "﻿" + [
    "nome;chave",
    "Pessoa A;529.982.247-25",
    "Empresa B;11.222.333/0001-81",
  ].join("\n");

  const cabecalhoEsperado = ["nome", "chave"];
  const registrosEsperados = [
    ["Pessoa A", "529.982.247-25"],
    ["Empresa B", "11.222.333/0001-81"],
  ];

  const resultadoVirgula = lerCsv(comVirgula);
  const resultadoPontoEVirgula = lerCsv(comPontoEVirgulaEBom);

  assert.equal(resultadoVirgula.separador, ",");
  assert.deepEqual(resultadoVirgula.cabecalho, cabecalhoEsperado);
  assert.deepEqual(resultadoVirgula.registros, registrosEsperados);

  assert.equal(resultadoPontoEVirgula.separador, ";");
  assert.deepEqual(resultadoPontoEVirgula.cabecalho, cabecalhoEsperado);
  assert.deepEqual(resultadoPontoEVirgula.registros, registrosEsperados);
});
