"use server";
// Fachada das ações de sessao (docs/contrato-acoes.md). Com o Supabase configurado, usa a ação real;
// sem ele (NEXT_PUBLIC_SUPABASE_URL ausente), usa o stub com o cenário fictício.

import { supabaseConfigurado } from "../supabase";
import * as real from "../real/sessao";
import * as stub from "./stub/acoes/sessao";
import type { EntradaCadastro, EntradaEntrar, Papel, Resultado, Sessao } from "./tipos";

export async function cadastrarFornecedor(entrada: EntradaCadastro): Promise<Resultado<{ papel: "fornecedor" }>> {
  return (supabaseConfigurado() ? real : stub).cadastrarFornecedor(entrada);
}

export async function entrar(entrada: EntradaEntrar): Promise<Resultado<{ papel: Papel }>> {
  return (supabaseConfigurado() ? real : stub).entrar(entrada);
}

export async function sair(): Promise<Resultado<Record<string, never>>> {
  return (supabaseConfigurado() ? real : stub).sair();
}

export async function obterSessao(): Promise<Resultado<Sessao | null>> {
  return (supabaseConfigurado() ? real : stub).obterSessao();
}
