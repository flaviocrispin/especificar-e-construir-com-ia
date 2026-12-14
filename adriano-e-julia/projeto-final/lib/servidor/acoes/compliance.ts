"use server";
// Fachada das ações de compliance (docs/contrato-acoes.md). Com o Supabase configurado, usa a ação real;
// sem ele (NEXT_PUBLIC_SUPABASE_URL ausente), usa o stub com o cenário fictício.

import { supabaseConfigurado } from "../supabase";
import { protegido } from "../real/comum";
import * as real from "../real/compliance";
import * as stub from "./stub/acoes/compliance";
import type { AlertaDetalhe, AlertaResumo, EntradaMudarStatus, FiltroAlertas, Resultado, StatusAlerta } from "./tipos";

export async function listarAlertas(filtro: FiltroAlertas = {}): Promise<Resultado<AlertaResumo[]>> {
  return supabaseConfigurado() ? protegido("listarAlertas", () => real.listarAlertas(filtro)) : stub.listarAlertas(filtro);
}

export async function obterAlerta(id: string): Promise<Resultado<AlertaDetalhe>> {
  return supabaseConfigurado() ? protegido("obterAlerta", () => real.obterAlerta(id)) : stub.obterAlerta(id);
}

export async function mudarStatusAlerta(entrada: EntradaMudarStatus): Promise<Resultado<{ status: StatusAlerta }>> {
  return supabaseConfigurado() ? protegido("mudarStatusAlerta", () => real.mudarStatusAlerta(entrada)) : stub.mudarStatusAlerta(entrada);
}
