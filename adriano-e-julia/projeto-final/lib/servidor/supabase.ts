/**
 * Clientes do Supabase no servidor.
 * - clienteDoUsuario: usa a sessão do cookie e a chave publicável, então toda consulta passa pela RLS.
 * - clienteServico: usa a chave secreta e ignora a RLS. Só para o encerramento (processarPendentes) e o
 *   script de demonstração. Nunca importe em código que roda no navegador.
 */
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";

/**
 * Sem URL e chave publicável, as ações usam os stubs (Julia e quem roda o projeto sem conta).
 * Na Vercel isso é um erro de configuração: a sessão dos stubs não é assinada, então nunca são publicados.
 */
export function supabaseConfigurado(): boolean {
  const configurado = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (!configurado && process.env.VERCEL) {
    throw new Error("Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY na Vercel");
  }
  return configurado;
}

/**
 * Cliente do usuário. O `io()` vem antes de tudo: o cliente lê o relógio ao conferir a sessão e consulta o banco,
 * e isso não pode acontecer na pré-renderização que o Next faz para validar as telas (Cache Components). Durante
 * ela o `io()` nunca resolve; numa requisição, nos testes e nos scripts, resolve na hora.
 */
export async function clienteDoUsuario(): Promise<SupabaseClient> {
  await io();
  const loja = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        // Num Server Component não dá para gravar cookies; o proxy.ts renova a sessão nesse caso.
        try {
          for (const { name, value, options } of lista) loja.set(name, value, options);
        } catch {}
      },
    },
  });
}

export function clienteServico(): SupabaseClient {
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!chave) throw new Error("SUPABASE_SECRET_KEY não configurada no servidor");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Id do usuário da sessão, conferido pela assinatura do token (getClaims), ou null. */
export async function usuarioDaSessao(cliente: SupabaseClient): Promise<string | null> {
  const { data, error } = await cliente.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
}
