/** S2 (H1, H2): cadastro, login e sessão com o Supabase Auth. O papel vem sempre de `perfis`. */
import "server-only";
import type { EntradaCadastro, EntradaEntrar, Papel, Resultado, Sessao } from "../acoes/tipos";
import { cnpjValido, normalizarCnpj } from "../cnpj";
import { ehObjeto, ehTexto, entradaInvalida } from "../comum";
import { clienteDoUsuario } from "../supabase";
import { perfilDaSessao, perfilDoLogin, registrar } from "./comum";

const FALHA_CADASTRO = { ok: false as const, erros: { geral: "Não foi possível concluir o cadastro. Tente de novo." } };

export async function cadastrarFornecedor(entrada: EntradaCadastro): Promise<Resultado<{ papel: "fornecedor" }>> {
  if (!ehObjeto(entrada) || ![entrada.email, entrada.senha, entrada.razaoSocial, entrada.cnpj].every(ehTexto)) {
    return entradaInvalida();
  }
  const email = entrada.email.trim().toLowerCase();
  const razaoSocial = entrada.razaoSocial.trim();
  const erros: Record<string, string> = {};
  if (!cnpjValido(entrada.cnpj)) erros.cnpj = "CNPJ inválido";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) erros.email = "E-mail inválido";
  if (entrada.senha.length < 8) erros.senha = "A senha deve ter pelo menos 8 caracteres";
  if (!razaoSocial) erros.razaoSocial = "Informe a razão social";
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const cnpj = normalizarCnpj(entrada.cnpj);
  const cliente = await clienteDoUsuario();
  const { data: livre, error: erroCnpj } = await cliente.rpc("cnpj_disponivel", { p_cnpj: cnpj });
  if (erroCnpj) {
    registrar("cadastro_falhou", { etapa: "cnpj_disponivel" });
    return FALHA_CADASTRO;
  }
  if (!livre) return { ok: false, erros: { cnpj: "CNPJ já cadastrado" } };

  // O papel não vai nos metadados: o trigger do banco sempre cria "fornecedor".
  const { data, error } = await cliente.auth.signUp({ email, password: entrada.senha, options: { data: { razao_social: razaoSocial, cnpj } } });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") return { ok: false, erros: { email: "E-mail já cadastrado" } };
    if (error.code === "weak_password") return { ok: false, erros: { senha: "Senha fraca demais" } };
    if (error.code === "unexpected_failure" || /database error/i.test(error.message)) {
      // Corrida: outro cadastro levou o CNPJ entre a checagem e a gravação (índice único no banco).
      return { ok: false, erros: { cnpj: "CNPJ já cadastrado" } };
    }
    registrar("cadastro_falhou", { etapa: "signUp", codigo: error.code ?? null });
    return FALHA_CADASTRO;
  }
  if (!data.session) {
    // Só acontece com "Confirm email" ligado no projeto do Supabase, que precisa ficar desligado (tarefa 0.3).
    // Nesse modo o Supabase também não avisa e-mail repetido, então não dá para dizer mais nada com certeza.
    registrar("cadastro_falhou", { etapa: "signUp", codigo: "sem_sessao" });
    return FALHA_CADASTRO;
  }
  return { ok: true, dados: { papel: "fornecedor" } };
}

export async function entrar(entrada: EntradaEntrar): Promise<Resultado<{ papel: Papel }>> {
  if (!ehObjeto(entrada) || !ehTexto(entrada.email) || !ehTexto(entrada.senha)) return entradaInvalida();
  const cliente = await clienteDoUsuario();
  const { error } = await cliente.auth.signInWithPassword({ email: entrada.email.trim().toLowerCase(), password: entrada.senha });
  if (error) return { ok: false, erros: { geral: "E-mail ou senha inválidos" } };
  const perfil = await perfilDoLogin(cliente);
  if (!perfil) return { ok: false, erros: { geral: "Não foi possível concluir. Tente de novo." } };
  return { ok: true, dados: { papel: perfil.papel } };
}

export async function sair(): Promise<Resultado<Record<string, never>>> {
  const cliente = await clienteDoUsuario();
  // "local": encerra só a sessão deste navegador. O padrão ("global") derrubaria todos os visitantes que
  // usam a mesma conta de demonstração, e numa falha de rede nem apagaria os cookies.
  const { error } = await cliente.auth.signOut({ scope: "local" });
  if (error) {
    registrar("sair_falhou", { codigo: error.code ?? null });
    return { ok: false, erros: { geral: "Não foi possível concluir. Tente de novo." } };
  }
  return { ok: true, dados: {} };
}

export async function obterSessao(): Promise<Resultado<Sessao | null>> {
  const cliente = await clienteDoUsuario();
  return { ok: true, dados: await perfilDaSessao(cliente) };
}
