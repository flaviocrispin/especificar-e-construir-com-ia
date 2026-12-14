/**
 * S2 (H17): acesso de demonstração. Só funciona com DEMO_HABILITADO=true. Entra pelo login normal do Supabase,
 * com a senha de DEMO_SENHA, no servidor: o navegador recebe só id, rótulo e papel. O papel da sessão vem de
 * `perfis`, como em qualquer login, e não do botão clicado.
 */
import "server-only";
import type { AcessoDemo, Papel, Resultado } from "../acoes/tipos";
import { ehTexto } from "../comum";
import { USUARIOS_DEMO } from "../demo/cenario";
import { clienteDoUsuario } from "../supabase";
import { perfilDaSessao } from "./comum";

const ROTULO: Record<Papel, string> = { comprador: "Comprador", compliance: "Compliance", fornecedor: "Fornecedor" };
const INDISPONIVEL = { ok: false as const, erros: { geral: "Acesso de demonstração indisponível" } };

const demoHabilitada = () => process.env.DEMO_HABILITADO === "true" && Boolean(process.env.DEMO_SENHA);

export async function listarAcessosDemo(): Promise<Resultado<AcessoDemo[]>> {
  if (!demoHabilitada()) return { ok: true, dados: [] };
  return { ok: true, dados: USUARIOS_DEMO.map((u) => ({ id: u.id, rotulo: `${ROTULO[u.papel]}: ${u.nome}`, papel: u.papel })) };
}

export async function entrarComoDemo(id: string): Promise<Resultado<{ papel: Papel }>> {
  const usuario = ehTexto(id) ? USUARIOS_DEMO.find((u) => u.id === id) : undefined;
  if (!demoHabilitada() || !usuario) return INDISPONIVEL;
  const cliente = await clienteDoUsuario();
  const { error } = await cliente.auth.signInWithPassword({ email: usuario.email, password: process.env.DEMO_SENHA! });
  if (error) return INDISPONIVEL;
  const perfil = await perfilDaSessao(cliente);
  if (!perfil) return INDISPONIVEL;
  return { ok: true, dados: { papel: perfil.papel } };
}
