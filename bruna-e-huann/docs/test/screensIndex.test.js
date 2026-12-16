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
const indexPath = path.join(
  docsDirectory,
  "prototipo/script/capturas/telas/README.md",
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

test("o índice lista os 13 prints em ordem, com descrição e link para a interface", async () => {
  const spec = await readFile(printSpecPath, "utf8");
  const index = await readFile(indexPath, "utf8");
  const expected = readScreenNames(spec);
  const links = [...index.matchAll(/\[([^\]]+)\]\(\.\/([^)]+\.png)\)/g)];

  assert.equal(expected.length, 13);
  assert.deepEqual(
    links.map(([, label, filename]) => ({ label, filename })),
    expected.map((filename) => ({ label: filename, filename })),
  );
  for (const filename of expected) {
    const row = index
      .split(/\r?\n/)
      .find((line) => line.includes(`](./${filename})`));
    assert.ok(row, `link ausente: ${filename}`);
    assert.ok(row.split("|").at(-2).trim(), `descrição ausente: ${filename}`);
  }
  assert.match(
    index,
    /\]\(\.\.\/\.\.\/\.\.\/especificacao-interface-agent\.md\)/,
  );
});
