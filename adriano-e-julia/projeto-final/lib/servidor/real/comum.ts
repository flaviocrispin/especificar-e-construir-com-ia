/** Apoio às ações reais: sessão e papel lidos no servidor, nunca enviados pelo frontend. */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Papel, Sessao } from "../acoes/tipos";
import { usuarioDaSessao } from "../supabase";

/** Perfil do usuário da sessão, lido de `perfis` com a RLS (cada um lê o próprio). */
export async function perfilDaSessao(cliente: SupabaseClient): Promise<Sessao | null> {
  const id = await usuarioDaSessao(cliente);
  if (!id) return null;
  const { data, error } = await cliente.from("perfis").select("id, papel, nome").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Sessao | null;
}

/** O perfil, se o usuário da sessão tiver o papel pedido; senão null (a ação responde "Acesso negado"). */
export async function exigirPapel(cliente: SupabaseClient, papel: Papel): Promise<Sessao | null> {
  const perfil = await perfilDaSessao(cliente);
  return perfil?.papel === papel ? perfil : null;
}

/** Log estruturado sem dados sensíveis (só ids e o nome do evento). */
export function registrar(evento: string, campos: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ evento, ...campos }));
}
