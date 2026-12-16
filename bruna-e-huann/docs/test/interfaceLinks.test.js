import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const docsDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const printSpecPath = path.join(docsDirectory, "spec.md");
const interfaceSpecPath = path.join(
  docsDirectory,
  "prototipo/especificacao-interface-agent.md",
);

function readScreenNames(spec) {
  const start = spec.indexOf("## Lista de prints (contrato entre as frentes)");
  const end = spec.indexOf("## Jornadas do usuário", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  return [
    ...spec.slice(start, end).matchAll(/^\|\s*(?:\d+|A|B)\s*\|\s*`([^`]+)`/gm),
  ].map(([, filename]) => filename);
}

test("cada prancheta tem link para seu print e para o índice", async () => {
  const spec = await readFile(printSpecPath, "utf8");
  const interfaceSpec = await readFile(interfaceSpecPath, "utf8");
  const expected = readScreenNames(spec);
  const links = [
    ...interfaceSpec.matchAll(
      /\[[^\]]+\]\(script\/capturas\/telas\/([^)]+\.png)\)/g,
    ),
  ].map(([, filename]) => filename);

  assert.deepEqual(links, expected);
  assert.match(interfaceSpec, /\]\(script\/capturas\/telas\/README\.md\)/);
  assert.match(
    interfaceSpec,
    /\]\(https:\/\/claude\.ai\/artifact\/[^)]+\) \(referência secundária\)/,
  );
});
