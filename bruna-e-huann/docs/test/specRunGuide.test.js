import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const docsDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const projectDirectory = path.resolve(docsDirectory, "..");
const appDirectory = path.join(projectDirectory, "auditTrace");
const printSpecPath = path.join(docsDirectory, "spec.md");

async function readLocalGuide() {
  const contents = await readFile(printSpecPath, "utf8");
  const start = contents.indexOf("## Como rodar localmente");
  const end = contents.indexOf("## Invariantes afetados", start);
  assert.notEqual(start, -1, "a spec deve conter o passo a passo local");
  assert.notEqual(end, -1, "a seção local deve terminar antes dos invariantes");
  return { contents, guide: contents.slice(start, end) };
}

function readTableRows(contents, heading, nextHeading) {
  const start = contents.indexOf(heading);
  const end = contents.indexOf(nextHeading, start);
  assert.notEqual(start, -1, `seção ausente: ${heading}`);
  assert.notEqual(end, -1, `seção seguinte ausente: ${nextHeading}`);

  return contents
    .slice(start, end)
    .split(/\r?\n/)
    .filter((line) => line.startsWith("|"))
    .slice(2)
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
}

test("o passo a passo usa Node, scripts, portas e rotas existentes", async () => {
  const { guide } = await readLocalGuide();
  const nodeVersion = (
    await readFile(path.join(appDirectory, ".nvmrc"), "utf8")
  ).trim();
  const rootPackage = JSON.parse(
    await readFile(path.join(appDirectory, "package.json"), "utf8"),
  );
  const server = await readFile(
    path.join(appDirectory, "src/backend/src/server.js"),
    "utf8",
  );
  const viteConfig = await readFile(
    path.join(appDirectory, "src/frontend/vite.config.js"),
    "utf8",
  );
  const routes = await readFile(
    path.join(appDirectory, "src/frontend/src/app/App.jsx"),
    "utf8",
  );

  assert.match(
    guide,
    new RegExp(`Node\\.js ${nodeVersion.replaceAll(".", "\\.")}`),
  );

  const scripts = [...guide.matchAll(/npm run ([\w:-]+)/g)].map(
    ([, script]) => script,
  );
  assert.ok(scripts.length > 0, "o guia deve mostrar comandos npm run");
  for (const script of scripts) {
    assert.ok(rootPackage.scripts[script], `script inexistente: ${script}`);
  }

  assert.match(guide, /3000/);
  assert.match(server, /process\.env\.PORT\s*\?\?\s*3000/);
  assert.match(guide, /5173/);
  assert.doesNotMatch(viteConfig, /server:\s*\{\s*port\s*:/);
  assert.match(guide, /\/acesso/);
  assert.match(routes, /path:\s*'\/acesso'/);
  assert.match(guide, /\/agent/);
  assert.match(routes, /path="\/agent"/);
});

test("cada problema comum documentado tem evidência verificável no projeto", async () => {
  const { contents } = await readLocalGuide();
  const rows = readTableRows(
    contents,
    "### Problemas comuns",
    "## Invariantes afetados",
  );
  const apiReadiness = await readFile(
    path.join(appDirectory, "src/frontend/src/shared/api/apiReadiness.js"),
    "utf8",
  );
  const server = await readFile(
    path.join(appDirectory, "src/backend/src/server.js"),
    "utf8",
  );
  const viteConfig = await readFile(
    path.join(appDirectory, "src/frontend/vite.config.js"),
    "utf8",
  );
  const rootPackage = JSON.parse(
    await readFile(path.join(appDirectory, "package.json"), "utf8"),
  );
  const nodeVersion = (
    await readFile(path.join(appDirectory, ".nvmrc"), "utf8")
  ).trim();
  const knownSymptoms = [
    {
      symptom: /npm install.*erro de versão/i,
      evidence: (row) =>
        /Node\.js antigo/i.test(row[1]) &&
        /node -v/i.test(row[2]) &&
        nodeVersion.startsWith("24."),
    },
    {
      symptom: /Preparando o assistente/i,
      evidence: (row) =>
        /API não está rodando/i.test(row[1]) &&
        /npm run dev:backend:demo/i.test(row[2]) &&
        /checkHealth|\/health/.test(apiReadiness),
    },
    {
      symptom: /Porta `5173` ou `3000` em uso/i,
      evidence: (row) =>
        /programa já usa a porta/i.test(row[1]) &&
        /3000/.test(server) &&
        !/server:\s*\{\s*port\s*:/.test(viteConfig),
    },
    {
      symptom: /comandos `npm run` não são encontrados/i,
      evidence: (row) =>
        /fora da pasta `auditTrace\/?`/i.test(row[1]) &&
        /bruna-e-huann\/auditTrace/i.test(row[2]) &&
        Boolean(rootPackage.scripts["dev:frontend"]),
    },
  ];

  assert.equal(rows.length, knownSymptoms.length);
  for (const row of rows) {
    const known = knownSymptoms.find(({ symptom }) => symptom.test(row[0]));
    assert.ok(known, `sintoma sem evidência conhecida: ${row[0]}`);
    assert.ok(known.evidence(row), `causa ou correção não confere: ${row[0]}`);
  }
});
