"use server";
// Fachada das ações de sessao (docs/contrato-acoes.md). Com o Supabase configurado, usa a ação real;
// sem ele (NEXT_PUBLIC_SUPABASE_URL ausente), usa o stub com o cenário fictício.

import { supabaseConfigurado } from "../supabase";
import { protegido } from "../real/comum";
import * as real from "../real/sessao";
import * as stub from "./stub/acoes/sessao";
import type { EntradaCadastro, EntradaEntrar, Papel, Resultado, Sessao } from "./tipos";

export async function cadastrarFornecedor(entrada: EntradaCadastro): Promise<Resultado<{ papel: "fornecedor" }>> {
  return supabaseConfigurado() ? protegido("cadastrarFornecedor", () => real.cadastrarFornecedor(entrada)) : stub.cadastrarFornecedor(entrada);
}

export async function entrar(entrada: EntradaEntrar): Promise<Resultado<{ papel: Papel }>> {
  return supabaseConfigurado() ? protegido("entrar", () => real.entrar(entrada)) : stub.entrar(entrada);
}

export async function sair(): Promise<Resultado<Record<string, never>>> {
  return supabaseConfigurado() ? protegido("sair", () => real.sair()) : stub.sair();
}

export async function obterSessao(): Promise<Resultado<Sessao | null>> {
  return supabaseConfigurado() ? protegido("obterSessao", () => real.obterSessao()) : stub.obterSessao();
}
