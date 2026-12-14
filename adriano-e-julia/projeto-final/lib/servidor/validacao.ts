/**
 * Validações das entradas de cotação e proposta, iguais no stub e na ação real (mesmas mensagens do contrato).
 * O banco confere de novo as regras que importam para a segurança (prazo, convite, total).
 */
import type { EntradaCriarCotacao, EntradaSalvarProposta, Item, PrecoItem } from "./acoes/tipos";
import { ehInteiroSeguro, ehObjeto, ehTexto } from "./comum";

/** Teto do total: o maior inteiro exato do JavaScript (o banco aceita até 2^63 − 1). */
export const TOTAL_MAXIMO = Number.MAX_SAFE_INTEGER;

export function formatoCotacaoOk(entrada: unknown): entrada is EntradaCriarCotacao {
  return (
    ehObjeto(entrada) && ehTexto(entrada.titulo) && ehTexto(entrada.categoriaId) && ehTexto(entrada.prazo)
    && Array.isArray(entrada.itens) && entrada.itens.every((i) => ehObjeto(i) && ehTexto(i.descricao))
    && Array.isArray(entrada.fornecedorIds) && entrada.fornecedorIds.every(ehTexto)
  );
}

type Contexto = { agora: number; categoriaExiste: boolean; fornecedorExiste: (id: string) => boolean };

/** Erros por campo e os convidados válidos (sem repetição). */
export function validarCotacao(entrada: EntradaCriarCotacao, ctx: Contexto) {
  const erros: Record<string, string> = {};
  if (!entrada.titulo.trim()) erros.titulo = "Informe o título";
  if (!ctx.categoriaExiste) erros.categoriaId = "Escolha uma categoria";
  const prazo = Date.parse(entrada.prazo);
  if (Number.isNaN(prazo) || prazo <= ctx.agora) erros.prazo = "O prazo deve ser futuro";
  if (entrada.itens.length === 0) erros.itens = "Inclua pelo menos um item";
  entrada.itens.forEach((item, n) => {
    if (!item.descricao.trim()) erros[`itens.${n}.descricao`] = "Informe a descrição";
    if (!ehInteiroSeguro(item.quantidade) || item.quantidade <= 0) {
      erros[`itens.${n}.quantidade`] = "A quantidade deve ser um inteiro maior que zero";
    }
  });
  const convidados = [...new Set(entrada.fornecedorIds)].filter(ctx.fornecedorExiste);
  if (convidados.length < 2) erros.fornecedorIds = "Convide pelo menos 2 fornecedores";
  return { erros, convidados, prazoIso: Number.isNaN(prazo) ? "" : new Date(prazo).toISOString() };
}

export function formatoPropostaOk(entrada: unknown): entrada is EntradaSalvarProposta {
  return (
    ehObjeto(entrada) && ehTexto(entrada.cotacaoId) && Array.isArray(entrada.precos)
    && entrada.precos.every((p) => ehObjeto(p) && ehTexto(p.itemId))
  );
}

/** Confere preço de todos os itens e o frete; devolve os preços na ordem dos itens e o total oficial. */
export function validarProposta(itens: Item[], entrada: EntradaSalvarProposta) {
  const erros: Record<string, string> = {};
  const precoDe = new Map(entrada.precos.map((p) => [p.itemId, p.precoUnitarioCentavos]));
  for (const item of itens) {
    const preco = precoDe.get(item.id);
    if (!ehInteiroSeguro(preco) || preco <= 0) erros[`precos.${item.id}`] = "Informe um preço maior que zero";
  }
  if (!ehInteiroSeguro(entrada.freteCentavos) || entrada.freteCentavos < 0) {
    erros.freteCentavos = "O frete não pode ser negativo";
  }
  if (Object.keys(erros).length > 0) return { erros, precos: [] as PrecoItem[], totalCentavos: 0 };
  const precos = itens.map((item) => ({ itemId: item.id, precoUnitarioCentavos: precoDe.get(item.id)! }));
  // Σ(quantidade × preço unitário) + frete, em centavos.
  const totalCentavos = itens.reduce((soma, item) => soma + item.quantidade * precoDe.get(item.id)!, 0) + entrada.freteCentavos;
  if (totalCentavos > TOTAL_MAXIMO) erros.geral = "O total da proposta é alto demais";
  return { erros, precos, totalCentavos };
}
