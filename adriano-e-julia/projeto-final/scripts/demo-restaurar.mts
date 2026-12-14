/**
 * npm run demo:restaurar   (só o Adriano; lê o .env.local)
 *
 * Recria os usuários fictícios (senha de DEMO_SENHA) e o cenário de demonstração. Contra a nuvem, pede
 * --confirmar: npm run demo:restaurar -- --confirmar
 */
import { createClient } from "@supabase/supabase-js";
import { alvoLocal, restaurarCenario } from "../lib/servidor/demo/restaurar.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
const senha = process.env.DEMO_SENHA;

if (!url || !chave || !senha) {
  console.error("Faltam variáveis no .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY e DEMO_SENHA.");
  process.exit(1);
}
if (!alvoLocal(url) && !process.argv.includes("--confirmar")) {
  console.error(`Isto apaga e recria o cenário de demonstração no projeto ${new URL(url).host}.`);
  console.error("Para continuar: npm run demo:restaurar -- --confirmar");
  process.exit(1);
}

const ids = await restaurarCenario(createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } }), senha);
console.log(`Cenário restaurado em ${new URL(url).host}: ${Object.keys(ids).length} usuários de demonstração.`);
console.log("As cotações encerradas são analisadas na primeira vez que alguém abrir o painel do comprador ou do compliance.");
