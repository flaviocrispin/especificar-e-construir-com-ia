"use server";
// Fachada das ações de comprador (docs/contrato-acoes.md). Com o Supabase configurado, usa a ação real;
// sem ele (NEXT_PUBLIC_SUPABASE_URL ausente), usa o stub com o cenário fictício.

import { supabaseConfigurado } from "../supabase";
import { protegido } from "../real/comum";
import * as real from "../real/comprador";
import * as stub from "./stub/acoes/comprador";
import type { Categoria, CotacaoDoComprador, CotacaoResumoComprador, EntradaAvaliar, EntradaCriarCotacao, FornecedorResumo, Resultado } from "./tipos";

export async function listarCategorias(): Promise<Resultado<Categoria[]>> {
  return supabaseConfigurado() ? protegido("listarCategorias", () => real.listarCategorias()) : stub.listarCategorias();
}

export async function listarFornecedores(): Promise<Resultado<FornecedorResumo[]>> {
  return supabaseConfigurado() ? protegido("listarFornecedores", () => real.listarFornecedores()) : stub.listarFornecedores();
}

export async function criarCotacao(entrada: EntradaCriarCotacao): Promise<Resultado<{ id: string }>> {
  return supabaseConfigurado() ? protegido("criarCotacao", () => real.criarCotacao(entrada)) : stub.criarCotacao(entrada);
}

export async function listarCotacoesComprador(): Promise<Resultado<CotacaoResumoComprador[]>> {
  return supabaseConfigurado() ? protegido("listarCotacoesComprador", () => real.listarCotacoesComprador()) : stub.listarCotacoesComprador();
}

export async function obterCotacaoComprador(id: string): Promise<Resultado<CotacaoDoComprador>> {
  return supabaseConfigurado() ? protegido("obterCotacaoComprador", () => real.obterCotacaoComprador(id)) : stub.obterCotacaoComprador(id);
}

export async function avaliarFornecedor(entrada: EntradaAvaliar): Promise<Resultado<{ nota: number }>> {
  return supabaseConfigurado() ? protegido("avaliarFornecedor", () => real.avaliarFornecedor(entrada)) : stub.avaliarFornecedor(entrada);
}
