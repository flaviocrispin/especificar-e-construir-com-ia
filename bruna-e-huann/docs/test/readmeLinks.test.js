import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const projectDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const readmePath = path.join(projectDirectory, "auditTrace/README.md");

test("a seção do Assistente no README aponta para os prints e o guia local", async () => {
  const contents = await readFile(readmePath, "utf8");
  const start = contents.indexOf("## Novidade: chatbot de consulta às regras");
  const end = contents.indexOf("## Sobre o AuditTrace", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const section = contents.slice(start, end);

  assert.match(
    section,
    /\]\(\.\.\/docs\/prototipo\/script\/capturas\/telas\/README\.md\)/,
  );
  assert.match(section, /\]\(\.\.\/docs\/spec\.md#como-rodar-localmente\)/);
});
