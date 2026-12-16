import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const docsDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const interfaceSpecPath = path.join(
  docsDirectory,
  "prototipo/especificacao-interface-agent.md",
);

test("a especificação registra o teste de clique e o caso pendente da regra 5", async () => {
  const contents = await readFile(interfaceSpecPath, "utf8");
  const start = contents.indexOf("## Teste de clique");
  assert.notEqual(start, -1, 'seção "Teste de clique" ausente');
  const section = contents.slice(start);

  assert.match(section, /regra 5/i);
  assert.match(section, /R04/);
  assert.match(section, /CA3\.4/);
  assert.match(section, /Pendente/);
  assert.match(section, /sem travar/);
  assert.match(section, /\[PERGUNTA: nomes/);
  assert.match(section, /\[PERGUNTA: data/);
});
