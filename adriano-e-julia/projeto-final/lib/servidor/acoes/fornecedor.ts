"use server";
// Fachada das ações de fornecedor (docs/contrato-acoes.md). Com o Supabase configurado, usa a ação real;
// sem ele (NEXT_PUBLIC_SUPABASE_URL ausente), usa o stub com o cenário fictício.

import { supabaseConfigurado } from "../supabase";
import { protegido } from "../real/comum";
import * as real from "../real/fornecedor";
import * as stub from "./stub/acoes/fornecedor";
import type { Convite, CotacaoDoFornecedor, EntradaSalvarProposta, PropostaSalva, Resultado } from "./tipos";

export async function listarConvites(): Promise<Resultado<Convite[]>> {
  return supabaseConfigurado() ? protegido("listarConvites", () => real.listarConvites()) : stub.listarConvites();
}

export async function obterCotacaoFornecedor(id: string): Promise<Resultado<CotacaoDoFornecedor>> {
  return supabaseConfigurado() ? protegido("obterCotacaoFornecedor", () => real.obterCotacaoFornecedor(id)) : stub.obterCotacaoFornecedor(id);
}

export async function salvarProposta(entrada: EntradaSalvarProposta): Promise<Resultado<PropostaSalva>> {
  return supabaseConfigurado() ? protegido("salvarProposta", () => real.salvarProposta(entrada)) : stub.salvarProposta(entrada);
}
