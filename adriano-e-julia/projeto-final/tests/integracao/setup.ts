/**
 * Testes de integração: rodam contra o Supabase LOCAL (Docker), nunca contra a nuvem (TD-18).
 * As chaves são lidas do `supabase status` da máquina, então nenhuma chave fica no repositório.
 */
import { execFileSync } from "node:child_process";

function statusLocal(): Record<string, string> {
  try {
    const saida = execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return JSON.parse(saida.slice(saida.indexOf("{"), saida.lastIndexOf("}") + 1));
  } catch {
    throw new Error("Supabase local fora do ar. Rode `npx supabase start` antes de `npm run test:integracao`.");
  }
}

const status = statusLocal();
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(status.API_URL)) {
  throw new Error("Os testes de integração só rodam contra o Supabase local.");
}
process.env.NEXT_PUBLIC_SUPABASE_URL = status.API_URL;
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = status.PUBLISHABLE_KEY;
process.env.SUPABASE_SECRET_KEY = status.SECRET_KEY;
