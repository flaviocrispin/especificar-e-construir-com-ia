/**
 * Chamada de Server Action a partir da tela. Toda ação devolve Resultado<T>, mas a chamada pode ser
 * rejeitada no navegador (rede caiu, tempo da função esgotado). `executar` transforma isso na mesma
 * falha genérica que o servidor usa, para a tela tratar um único formato.
 */
import type { Resultado } from "@/lib/servidor/acoes/tipos";

export const FALHA_GENERICA = "Não foi possível concluir. Tente de novo.";

export async function executar<T>(acao: () => Promise<Resultado<T>>): Promise<Resultado<T>> {
  try {
    return await acao();
  } catch {
    return { ok: false, erros: { geral: FALHA_GENERICA } };
  }
}

type Falha = Extract<Resultado<unknown>, { ok: false }>;

/** Mensagem para o topo do formulário ou da página: erros.geral, senão mensagem ("Acesso negado"). */
export function mensagemGeral(falha: Falha): string | null {
  return falha.erros.geral ?? falha.mensagem ?? null;
}
