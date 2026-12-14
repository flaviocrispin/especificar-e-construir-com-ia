"use server";
// Fachada das ações de demo (docs/contrato-acoes.md). Com o Supabase configurado, usa a ação real;
// sem ele (NEXT_PUBLIC_SUPABASE_URL ausente), usa o stub com o cenário fictício.

import { supabaseConfigurado } from "../supabase";
import { protegido } from "../real/comum";
import * as real from "../real/demo";
import * as stub from "./stub/acoes/demo";
import type { AcessoDemo, Papel, Resultado } from "./tipos";

export async function listarAcessosDemo(): Promise<Resultado<AcessoDemo[]>> {
  return supabaseConfigurado() ? protegido("listarAcessosDemo", () => real.listarAcessosDemo()) : stub.listarAcessosDemo();
}

export async function entrarComoDemo(id: string): Promise<Resultado<{ papel: Papel }>> {
  return supabaseConfigurado() ? protegido("entrarComoDemo", () => real.entrarComoDemo(id)) : stub.entrarComoDemo(id);
}
