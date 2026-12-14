import type { Convite, CotacaoResumoComprador } from "@/lib/servidor/acoes/tipos";

/** Filtro de lista: só lê campos que as ações já entregam. */
export type Filtro<T> = { chave: string; rotulo: string; aceita: (item: T) => boolean };

/** Convite com o resultado da própria proposta (obterCotacaoFornecedor); null quando não há resultado. */
export type ConviteComResultado = Convite & { resultado: "venceu" | "nao_venceu" | null };

export const FILTROS_COTACAO: Filtro<CotacaoResumoComprador>[] = [
  { chave: "todas", rotulo: "Todas", aceita: () => true },
  { chave: "abertas", rotulo: "Abertas", aceita: (c) => c.status === "aberta" },
  { chave: "encerradas", rotulo: "Encerradas", aceita: (c) => c.status === "encerrada" },
  { chave: "sem_propostas", rotulo: "Sem propostas", aceita: (c) => c.status === "encerrada" && c.qtdPropostas === 0 },
];

export const FILTROS_CONVITE: Filtro<ConviteComResultado>[] = [
  { chave: "todas", rotulo: "Todos", aceita: () => true },
  { chave: "pendentes", rotulo: "Pendentes", aceita: (c) => c.status === "aberta" && !c.propostaEnviada },
  { chave: "lacradas", rotulo: "Lacradas", aceita: (c) => c.status === "aberta" && c.propostaEnviada },
  { chave: "enviadas", rotulo: "Enviadas", aceita: (c) => c.propostaEnviada },
  { chave: "vencedoras", rotulo: "Vencedoras", aceita: (c) => c.resultado === "venceu" },
  { chave: "nao_vencedoras", rotulo: "Não vencedoras", aceita: (c) => c.resultado === "nao_venceu" },
  { chave: "encerradas", rotulo: "Encerradas", aceita: (c) => c.status === "encerrada" },
];

/** Minúsculas, sem acentos e sem espaços nas pontas, para a busca textual. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
}

export function contarPorFiltro<T>(filtros: Filtro<T>[], itens: T[]): Record<string, number> {
  return Object.fromEntries(filtros.map((f) => [f.chave, itens.filter(f.aceita).length]));
}

/** Aplica o filtro ativo e a busca (em qualquer um dos textos de cada item). */
export function filtrar<T>(itens: T[], filtro: Filtro<T> | undefined, busca: string, textos: (item: T) => string[]): T[] {
  const termo = normalizar(busca);
  return itens.filter((i) => (!filtro || filtro.aceita(i)) && (!termo || textos(i).some((t) => normalizar(t).includes(termo))));
}
