/** Fábricas para os testes de integração: usuários reais de cada papel e dados mínimos. */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

export type Papel = "comprador" | "fornecedor" | "compliance";
export type Usuario = { id: string; email: string; senha: string; cliente: SupabaseClient };

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
const semSessao = { auth: { persistSession: false, autoRefreshToken: false } };

/** Cliente com a chave secreta: ignora a RLS. Só para preparar dados nos testes. */
export const servico = () => createClient(url(), process.env.SUPABASE_SECRET_KEY!, semSessao);
/** Cliente anônimo, como o navegador antes de entrar. */
export const anonimo = () => createClient(url(), process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, semSessao);

/** CNPJ com dígitos verificadores válidos, a partir de 12 dígitos aleatórios. */
export function gerarCnpj(): string {
  const base = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10));
  if (base.every((d) => d === base[0])) base[0] = (base[0] + 1) % 10;
  const digito = (numeros: number[]) => {
    const pesos = numeros.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const resto = numeros.reduce((soma, n, i) => soma + n * pesos[i], 0) % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = digito(base);
  return [...base, d1, digito([...base, d1])].join("");
}

export const emailUnico = (prefixo: string) => `${prefixo}-${randomUUID().slice(0, 8)}@exemplo.test`;

/** Cria um usuário pela API de administração e devolve um cliente já autenticado como ele. */
export async function criarUsuario(papel: Papel, nome = `Teste ${papel}`): Promise<Usuario> {
  const email = emailUnico(papel);
  const senha = randomUUID();
  const metadados = papel === "fornecedor" ? { razao_social: `${nome} Ltda`, cnpj: gerarCnpj() } : { nome };
  const { data, error } = await servico().auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: metadados });
  if (error) throw error;
  const id = data.user.id;
  if (papel !== "fornecedor") {
    const { error: e } = await servico().from("perfis").update({ papel }).eq("id", id);
    if (e) throw e;
  }
  const cliente = anonimo();
  const { error: e2 } = await cliente.auth.signInWithPassword({ email, password: senha });
  if (e2) throw e2;
  return { id, email, senha, cliente };
}

export async function criarCategoria(): Promise<string> {
  const { data, error } = await servico().from("categorias").insert({ nome: `Categoria ${randomUUID().slice(0, 8)}` }).select("id").single();
  if (error) throw error;
  return data.id;
}

type NovaCotacao = { comprador: string; convidados: string[]; categoriaId?: string; prazo?: Date; quantidades?: number[] };

/** Cotação aberta criada direto no banco (sem a RPC), para testar só a RLS. */
export async function criarCotacaoDireta(c: NovaCotacao) {
  const s = servico();
  const categoriaId = c.categoriaId ?? (await criarCategoria());
  const prazo = (c.prazo ?? new Date(Date.now() + 86_400_000)).toISOString();
  const { data: cot, error } = await s.from("cotacoes")
    .insert({ comprador_id: c.comprador, categoria_id: categoriaId, titulo: "Cotação de teste", prazo }).select("id").single();
  if (error) throw error;
  const quantidades = c.quantidades ?? [10];
  const { data: itens, error: e1 } = await s.from("cotacao_itens")
    .insert(quantidades.map((quantidade, i) => ({ cotacao_id: cot.id, ordem: i + 1, descricao: `Item ${i + 1}`, quantidade })))
    .select("id, quantidade, ordem").order("ordem");
  if (e1) throw e1;
  const { error: e2 } = await s.from("convites").insert(c.convidados.map((f) => ({ cotacao_id: cot.id, fornecedor_id: f })));
  if (e2) throw e2;
  return { id: cot.id as string, categoriaId, itens: itens as { id: string; quantidade: number }[] };
}

/** Proposta criada direto no banco, com o total calculado aqui (a RPC real calcula no banco). */
export async function criarPropostaDireta(cotacao: { id: string; itens: { id: string; quantidade: number }[] }, fornecedor: string, preco: number, frete = 0) {
  const s = servico();
  const total = cotacao.itens.reduce((t, i) => t + i.quantidade * preco, frete);
  const { data, error } = await s.from("propostas")
    .insert({ cotacao_id: cotacao.id, fornecedor_id: fornecedor, frete_centavos: frete, total_centavos: total }).select("id").single();
  if (error) throw error;
  const { error: e } = await s.from("proposta_itens")
    .insert(cotacao.itens.map((i) => ({ proposta_id: data.id, item_id: i.id, preco_unitario_centavos: preco })));
  if (e) throw e;
  return data.id as string;
}

/** Encerra a cotação direto no banco (como o encerramento faria), sem passar pelo motor. */
export async function encerrarDireto(cotacaoId: string, vencedorId: string | null = null) {
  const prazo = new Date(Date.now() - 1000).toISOString(); // encerrada_em é o prazo (TD-19)
  const { error } = await servico().from("cotacoes")
    .update({ status: "encerrada", encerrada_em: prazo, prazo, vencedor_id: vencedorId })
    .eq("id", cotacaoId);
  if (error) throw error;
}

/** Entra pela ação real `entrar`, deixando a sessão no pote de cookies falso do teste. */
export async function entrarComo(u: Usuario): Promise<void> {
  const { pote } = await import("./cookies");
  const { entrar } = await import("@/lib/servidor/acoes/sessao");
  pote.clear();
  const r = await entrar({ email: u.email, senha: u.senha });
  if (!r.ok) throw new Error(`não entrou como ${u.email}`);
}

export const emDias = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString();

/** Faz o prazo passar sem esperar: só move o prazo para o passado, a cotação continua "aberta". */
export async function vencerPrazo(cotacaoId: string): Promise<void> {
  const { error } = await servico().from("cotacoes").update({ prazo: new Date(Date.now() - 1000).toISOString() }).eq("id", cotacaoId);
  if (error) throw error;
}
