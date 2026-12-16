import { test } from "node:test";
import assert from "node:assert/strict";

import { lerCsv } from "../src/lote/leitura.js";
import { processarLote } from "../src/lote/processamento.js";
import { exportarCsv } from "../src/lote/exportacao.js";

function conferir(texto, opcoes) {
  return exportarCsv(processarLote(lerCsv(texto)), opcoes);
}

test("2.1 — mantém as colunas originais e acrescenta as seis colunas de resultado", () => {
  const saida = conferir(["nome,chave", "Pessoa A,529.982.247-25", "Pessoa B,529.982.247-26"].join("\n"));

  assert.equal(
    saida,
    [
      "nome,chave,tipo,valida,chave_normalizada,chave_formatada,motivo_erro,duplicada",
      "Pessoa A,529.982.247-25,CPF,sim,52998224725,529.982.247-25,,não",
      "Pessoa B,529.982.247-26,CPF,não,,,dígito verificador inválido,não",
      "",
    ].join("\n"),
  );
});

test("2.1 — usa o separador original e coloca entre aspas os campos que precisam", () => {
  const saida = conferir(['chave;nota', '52998224725;"a;b ""c"""', "52998224725;x"].join("\n"));

  assert.equal(
    saida,
    [
      "chave;nota;tipo;valida;chave_normalizada;chave_formatada;motivo_erro;duplicada",
      '52998224725;"a;b ""c""";CPF;sim;52998224725;529.982.247-25;;sim',
      "52998224725;x;CPF;sim;52998224725;529.982.247-25;;sim",
      "",
    ].join("\n"),
  );
});

test("2.1 e 2.3 — a saída pode ser lida de novo e preserva célula com várias chaves", () => {
  const entrada = ["chave,nome", '"529.982.247-25\n11.222.333/0001-81",Pessoa A', ",Pessoa B"].join("\n");
  const relida = lerCsv(conferir(entrada));

  assert.equal(relida.separador, ",");
  assert.deepEqual(relida.registros, [
    ["529.982.247-25\n11.222.333/0001-81", "Pessoa A", "", "não", "", "", "mais de uma chave na mesma célula", "não"],
    ["", "Pessoa B", "", "não", "", "", "chave vazia", "não"],
  ]);
});
