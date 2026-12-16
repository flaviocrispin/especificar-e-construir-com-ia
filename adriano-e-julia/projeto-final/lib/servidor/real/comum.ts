/** Apoio às ações reais: sessão e papel lidos no servidor, nunca enviados pelo frontend. */
import "server-only";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Papel, Resultado, Sessao } from "../acoes/tipos";
import { clienteDoUsuario, usuarioDaSessao } from "../supabase";

/** Perfil do usuário da sessão, lido de `perfis` com a RLS (cada um lê o próprio). */
export async function perfilDaSessao(cliente: SupabaseClient): Promise<Sessao | null> {
  const id = await usuarioDaSessao(cliente);
  if (!id) return null;
  const { data, error } = await cliente.from("perfis").select("id, papel, nome").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Sessao | null;
}

/**
 * Logo depois do login: o perfil do usuário, ou null. Se o perfil não existe ou não pôde ser lido, a sessão
 * recém-aberta é encerrada neste navegador, para ninguém ficar logado vendo uma mensagem de erro.
 */
export async function perfilDoLogin(cliente: SupabaseClient): Promise<Sessao | null> {
  let perfil: Sessao | null = null;
  try {
    perfil = await perfilDaSessao(cliente);
  } catch {
    perfil = null;
  }
  if (!perfil) await cliente.auth.signOut({ scope: "local" });
  return perfil;
}

/** O perfil, se o usuário da sessão tiver o papel pedido; senão null (a ação responde "Acesso negado"). */
/**
 * Perfil da sessão, lido uma vez por requisição: o layout e a página de uma mesma tela perguntam o papel, e cada
 * pergunta custava uma ida ao banco. Fora de uma renderização (testes, scripts), o `cache` do React não memoriza.
 */
export const perfilDaRequisicao = cache(async (): Promise<Sessao | null> => perfilDaSessao(await clienteDoUsuario()));

export async function exigirPapel(papel: Papel): Promise<Sessao | null> {
  const perfil = await perfilDaRequisicao();
  return perfil?.papel === papel ? perfil : null;
}

/** Log estruturado sem dados sensíveis (só ids e o nome do evento). */
export function registrar(evento: string, campos: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ evento, ...campos }));
}

/**
 * Roda uma ação real e transforma qualquer exceção inesperada (banco ou rede fora do ar) na falha genérica do
 * contrato, para a tela nunca receber um erro cru. O log leva só a ação e o código do erro: a mensagem do
 * Postgres pode conter dados como CNPJ ou e-mail.
 */
export async function protegido<T>(acao: string, executar: () => Promise<Resultado<T>>): Promise<Resultado<T>> {
  try {
    return await executar();
  } catch (erro) {
    // redirect(), notFound() e a interrupção do pré-render são controle de fluxo do Next, não falhas: passam adiante.
    unstable_rethrow(erro);
    const e = erro as { name?: string; code?: string };
    registrar("acao_falhou", { acao, tipo: e?.name ?? null, codigo: e?.code ?? null });
    return { ok: false, erros: { geral: "Não foi possível concluir. Tente de novo." } };
  }
}
