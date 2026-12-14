import "server-only";
// STUB (tarefa 0.5): substituído pela tarefa S2 (Supabase Auth, validador de CNPJ e perfis).
// Para navegar no stub: entre com qualquer e-mail do cenário (stub/dados.ts) e qualquer senha,
// exceto "errada", que simula senha incorreta.

import { obterEstado, novoId } from "../estado";
import { abrirSessao, fecharSessao, usuarioAtual } from "../sessao";
import { ehObjeto, ehTexto, entradaInvalida } from "../../../comum";
import type { EntradaCadastro, EntradaEntrar, Papel, Resultado, Sessao } from "../../tipos";

const apenasDigitos = (texto: string) => texto.replace(/\D/g, "");

export async function cadastrarFornecedor(entrada: EntradaCadastro): Promise<Resultado<{ papel: "fornecedor" }>> {
  if (!ehObjeto(entrada) || ![entrada.email, entrada.senha, entrada.razaoSocial, entrada.cnpj].every(ehTexto)) {
    return entradaInvalida();
  }
  const estado = obterEstado();
  const erros: Record<string, string> = {};
  const cnpj = apenasDigitos(entrada.cnpj);

  // No stub, "inválido" é: não ter 14 dígitos ou ter todos iguais (ex.: 11.111.111/1111-11).
  // A conferência dos dígitos verificadores é da S2.
  if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) erros.cnpj = "CNPJ inválido";
  else if (estado.fornecedores.some((f) => apenasDigitos(f.cnpj) === cnpj)) erros.cnpj = "CNPJ já cadastrado";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(entrada.email)) erros.email = "E-mail inválido";
  else if (estado.usuarios.some((u) => u.email === entrada.email)) erros.email = "E-mail já cadastrado";
  if (entrada.senha.length < 8) erros.senha = "A senha deve ter pelo menos 8 caracteres";
  if (!entrada.razaoSocial.trim()) erros.razaoSocial = "Informe a razão social";
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const fornecedorId = novoId("f");
  estado.fornecedores.push({ id: fornecedorId, razaoSocial: entrada.razaoSocial.trim(), cnpj: entrada.cnpj });
  const usuario = { id: novoId("u"), nome: entrada.razaoSocial.trim(), email: entrada.email, papel: "fornecedor" as const, fornecedorId };
  estado.usuarios.push(usuario);
  await abrirSessao(usuario);
  return { ok: true, dados: { papel: "fornecedor" } };
}

export async function entrar(entrada: EntradaEntrar): Promise<Resultado<{ papel: Papel }>> {
  if (!ehObjeto(entrada) || !ehTexto(entrada.email) || !ehTexto(entrada.senha)) return entradaInvalida();
  const usuario = obterEstado().usuarios.find((u) => u.email === entrada.email);
  if (!usuario || entrada.senha === "errada") {
    return { ok: false, erros: { geral: "E-mail ou senha inválidos" } };
  }
  await abrirSessao(usuario);
  return { ok: true, dados: { papel: usuario.papel } };
}

export async function sair(): Promise<Resultado<Record<string, never>>> {
  await fecharSessao();
  return { ok: true, dados: {} };
}

export async function obterSessao(): Promise<Resultado<Sessao | null>> {
  const usuario = await usuarioAtual();
  return { ok: true, dados: usuario ? { id: usuario.id, papel: usuario.papel, nome: usuario.nome } : null };
}
