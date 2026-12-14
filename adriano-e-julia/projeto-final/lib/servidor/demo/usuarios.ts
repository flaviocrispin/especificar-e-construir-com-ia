/**
 * Cria ou atualiza os usuários de demonstração pela API de administração (chave secreta).
 * Idempotente: rodar de novo só redefine a senha e os dados. Usado pelo script `demo:restaurar` e pelos testes.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { USUARIOS_DEMO } from "./cenario.ts";

/** Devolve o id (uuid do Supabase) de cada usuário de demonstração, pela chave do cenário. */
export async function garantirUsuariosDemo(servico: SupabaseClient, senha: string): Promise<Record<string, string>> {
  if (senha.length < 8) throw new Error("DEMO_SENHA precisa ter pelo menos 8 caracteres");
  const existentes = new Map<string, string>();
  for (let pagina = 1; ; pagina++) {
    const { data, error } = await servico.auth.admin.listUsers({ page: pagina, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) if (u.email) existentes.set(u.email, u.id);
    if (data.users.length < 1000) break;
  }

  const ids: Record<string, string> = {};
  for (const u of USUARIOS_DEMO) {
    const metadados = u.cnpj ? { razao_social: u.nome, cnpj: u.cnpj } : { nome: u.nome };
    let id = existentes.get(u.email);
    if (id) {
      const { error } = await servico.auth.admin.updateUserById(id, { password: senha, user_metadata: metadados });
      if (error) throw error;
    } else {
      const { data, error } = await servico.auth.admin.createUser({ email: u.email, password: senha, email_confirm: true, user_metadata: metadados });
      if (error) throw error;
      id = data.user.id;
    }
    // O papel só muda pela chave secreta; o cadastro sempre cria fornecedor.
    const { error: e1 } = await servico.from("perfis").update({ papel: u.papel, nome: u.nome }).eq("id", id);
    if (e1) throw e1;
    if (u.cnpj) {
      const { error: e2 } = await servico.from("fornecedores").upsert({ id, razao_social: u.nome, cnpj: u.cnpj });
      if (e2) throw e2;
    }
    ids[u.id] = id;
  }
  return ids;
}
