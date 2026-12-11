"use server";
// STUB (tarefa 0.5): substituído pela tarefa S2. No stub, a demonstração está sempre habilitada;
// na versão real, depende de DEMO_HABILITADO=true e entra com a senha de DEMO_SENHA, no servidor.

import { CENARIO } from "./stub/dados";
import { obterEstado } from "./stub/estado";
import { abrirSessao } from "./stub/sessao";
import type { AcessoDemo, Papel, Resultado } from "./tipos";

const ROTULO: Record<Papel, string> = { comprador: "Comprador", compliance: "Compliance", fornecedor: "Fornecedor" };
const ORDEM: Papel[] = ["comprador", "compliance", "fornecedor"];

export async function listarAcessosDemo(): Promise<Resultado<AcessoDemo[]>> {
  const acessos = CENARIO.usuarios
    .map((u) => ({ id: u.id, rotulo: `${ROTULO[u.papel]}: ${u.nome}`, papel: u.papel }))
    .sort((a, b) => ORDEM.indexOf(a.papel) - ORDEM.indexOf(b.papel));
  return { ok: true, dados: acessos };
}

export async function entrarComoDemo(id: string): Promise<Resultado<{ papel: Papel }>> {
  const ehDoCenario = CENARIO.usuarios.some((u) => u.id === id);
  const usuario = obterEstado().usuarios.find((u) => u.id === id);
  if (!ehDoCenario || !usuario) {
    return { ok: false, erros: { geral: "Acesso de demonstração indisponível" } };
  }
  await abrirSessao(usuario);
  return { ok: true, dados: { papel: usuario.papel } };
}
