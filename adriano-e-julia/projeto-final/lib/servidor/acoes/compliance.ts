"use server";
// Fachada das ações de compliance (docs/contrato-acoes.md). Com o Supabase configurado, usa a ação real;
// sem ele (NEXT_PUBLIC_SUPABASE_URL ausente), usa o stub com o cenário fictício.

import { supabaseConfigurado } from "../supabase";
import * as real from "../real/compliance";
import * as stub from "./stub/acoes/compliance";
import type { AlertaDetalhe, AlertaResumo, EntradaMudarStatus, FiltroAlertas, Resultado, StatusAlerta } from "./tipos";

export async function listarAlertas(filtro: FiltroAlertas = {}): Promise<Resultado<AlertaResumo[]>> {
  return (supabaseConfigurado() ? real : stub).listarAlertas(filtro);
}

export async function obterAlerta(id: string): Promise<Resultado<AlertaDetalhe>> {
  return (supabaseConfigurado() ? real : stub).obterAlerta(id);
}

export async function mudarStatusAlerta(entrada: EntradaMudarStatus): Promise<Resultado<{ status: StatusAlerta }>> {
  return (supabaseConfigurado() ? real : stub).mudarStatusAlerta(entrada);
}
