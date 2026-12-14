/**
 * STUB (tarefa 0.5): sessão falsa num cookie, para navegar como cada perfil sem banco.
 * O cookie não é assinado: serve só para desenvolvimento local. Não publique os stubs na Vercel.
 * A sessão real (Supabase Auth, S2) substitui este arquivo.
 */
import "server-only";
import { cookies } from "next/headers";
import type { Papel } from "../tipos";
import type { UsuarioStub } from "./dados";
import { obterEstado } from "./estado";

const COOKIE = "stub_usuario";

export async function usuarioAtual(): Promise<UsuarioStub | null> {
  const id = (await cookies()).get(COOKIE)?.value;
  return obterEstado().usuarios.find((u) => u.id === id) ?? null;
}

export async function abrirSessao(usuario: UsuarioStub): Promise<void> {
  (await cookies()).set(COOKIE, usuario.id, { httpOnly: true, sameSite: "lax", path: "/" });
}

export async function fecharSessao(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** Devolve o usuário se ele tiver o papel pedido; senão, null (a ação responde "Acesso negado"). */
export async function exigirPapel(papel: Papel): Promise<UsuarioStub | null> {
  const usuario = await usuarioAtual();
  return usuario?.papel === papel ? usuario : null;
}
