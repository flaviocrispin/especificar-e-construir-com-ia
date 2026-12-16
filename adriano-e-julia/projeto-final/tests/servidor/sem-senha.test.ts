/**
 * H17: "nenhuma senha aparece no navegador nem no repositório". Varre os arquivos do projeto que o Git versiona ou
 * versionaria (novos e não ignorados). Se um segredo estiver no ambiente, o valor dele não pode aparecer em nenhum.
 * Em caso de falha, a mensagem lista só os nomes dos arquivos, nunca o valor.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SEGREDOS = ["DEMO_SENHA", "SUPABASE_SECRET_KEY", "MOTOR_SECRET"] as const;

const arquivos = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "."], { encoding: "utf8" })
  .split("\0")
  .filter((f) => f && existsSync(f) && !/\.(png|jpe?g|gif|ico|svg|woff2?|pdf)$/i.test(f))
  .filter((f) => f !== "tests/servidor/sem-senha.test.ts"); // os exemplos falsos abaixo seriam acusados
const conteudo = arquivos.map((f) => [f, readFileSync(f, "utf8")] as const);
const comAchado = (teste: (texto: string) => boolean) => conteudo.filter(([, texto]) => teste(texto)).map(([f]) => f);

const nomes = SEGREDOS.join("|");
// Valor literal: CHAVE = "x", CHAVE: 'x', "CHAVE": "x" (JSON), CHAVE: x (YAML). Copiar de outra variável não conta.
const literal = new RegExp(`\\b(${nomes})["']?\\s*[=:]\\s*(["'])[^"'$\\s|]{6,}\\2`);
const yaml = new RegExp(`^\\s*(${nomes}):\\s+[^\\s"'$<{]{6,}\\s*$`, "m");
// Linha de .env ou de shell: CHAVE=valor, export CHAVE=valor, também indentada (bloco de código em Markdown).
const linhaEnv = new RegExp(`^\\s*(export\\s+)?(${nomes})=[^\\s$<"'\`]{6,}`, "m");

describe("nenhuma senha no repositório (H17)", () => {
  it("nenhum arquivo .env é versionado (o .env.example é permitido)", () => {
    expect(arquivos.filter((f) => /(^|\/)\.env/.test(f) && !/\.env\.example$/.test(f))).toEqual([]);
  });

  it("nenhum arquivo atribui um valor literal a DEMO_SENHA, SUPABASE_SECRET_KEY ou MOTOR_SECRET", () => {
    expect(comAchado((t) => literal.test(t) || yaml.test(t) || linhaEnv.test(t))).toEqual([]);
  });

  it("nenhuma chave secreta do Supabase (sb_secret_) aparece no código", () => {
    expect(comAchado((t) => /sb_secret_[A-Za-z0-9_-]{10,}/.test(t))).toEqual([]);
  });

  const presentes = SEGREDOS.filter((nome) => (process.env[nome] ?? "").length >= 6);
  it.runIf(presentes.length > 0)("o valor dos segredos presentes no ambiente não está em nenhum arquivo", () => {
    for (const nome of presentes) {
      const valor = process.env[nome]!;
      expect(comAchado((t) => t.includes(valor)), nome).toEqual([]);
    }
  });
});

describe("a varredura pega os formatos comuns", () => {
  it.each([
    ['const x = { DEMO_SENHA: "abcdef123" };', "objeto"],
    ['{ "MOTOR_SECRET": "abcdef123" }', "JSON"],
    ["  MOTOR_SECRET: abcdef123", "YAML"],
    ["SUPABASE_SECRET_KEY=abcdef123", ".env"],
    ["    export DEMO_SENHA=abcdef123", "shell indentado"],
  ])("%s (%s)", (texto) => {
    expect(literal.test(texto) || yaml.test(texto) || linhaEnv.test(texto)).toBe(true);
  });

  it.each([
    "process.env.SUPABASE_SECRET_KEY = status.SECRET_KEY;",
    `MOTOR_SECRET="$(grep '^MOTOR_SECRET=' .env.local | cut -d= -f2-)" npm run motor:local`,
    "| `MOTOR_SECRET` | Segredo do header |",
  ])("não acusa: %s", (texto) => {
    expect(literal.test(texto) || yaml.test(texto) || linhaEnv.test(texto)).toBe(false);
  });
});
