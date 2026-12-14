// Filtros por cards, busca e limpar nas listas do comprador e do fornecedor.
// Só usam campos que as ações já entregam; o resultado do fornecedor vem de obterCotacaoFornecedor.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CotacoesFiltradas } from "@/components/comprador/CotacoesFiltradas";
import { ConvitesFiltrados } from "@/components/fornecedor/ConvitesFiltrados";
import { contarPorFiltro, FILTROS_CONVITE, FILTROS_COTACAO, normalizar } from "@/lib/ui/filtros";

afterEach(cleanup);

const cotacoes = [
  { id: "x1", titulo: "Parafusos M8", categoria: "Parafusos e fixadores", prazo: "2026-12-20T15:00:00Z", status: "aberta" as const, qtdPropostas: 2 },
  { id: "x2", titulo: "Chapas de aço", categoria: "Chapas de aço", prazo: "2026-12-01T15:00:00Z", status: "encerrada" as const, qtdPropostas: 3 },
  { id: "x3", titulo: "Arruelas lisas", categoria: "Parafusos e fixadores", prazo: "2026-11-01T15:00:00Z", status: "encerrada" as const, qtdPropostas: 0 },
];

const convites = [
  { cotacaoId: "k1", titulo: "Porcas M10", prazo: "2026-12-20T15:00:00Z", status: "aberta" as const, propostaEnviada: false },
  { cotacaoId: "k2", titulo: "Parafusos M8", prazo: "2026-12-21T15:00:00Z", status: "aberta" as const, propostaEnviada: true },
  { cotacaoId: "k3", titulo: "Chapas de aço", prazo: "2026-12-01T15:00:00Z", status: "encerrada" as const, propostaEnviada: true },
  { cotacaoId: "k4", titulo: "Arruelas lisas", prazo: "2026-11-01T15:00:00Z", status: "encerrada" as const, propostaEnviada: true },
  { cotacaoId: "k5", titulo: "Pregos", prazo: "2026-10-01T15:00:00Z", status: "encerrada" as const, propostaEnviada: false },
];
const resultados = { k3: "venceu" as const, k4: "nao_venceu" as const };

describe("lógica dos filtros", () => {
  it("ignora acentos e maiúsculas na busca", () => {
    expect(normalizar("  Chapas de AÇO ")).toBe("chapas de aco");
  });
  it("conta as cotações do comprador por status, inclusive encerrada sem propostas", () => {
    expect(contarPorFiltro(FILTROS_COTACAO, cotacoes)).toEqual({ todas: 3, abertas: 1, encerradas: 2, sem_propostas: 1 });
  });
  it("conta os convites do fornecedor pelos dados da lista e pelo resultado de cada cotação", () => {
    const itens = convites.map((c) => ({ ...c, resultado: resultados[c.cotacaoId as keyof typeof resultados] ?? null }));
    expect(contarPorFiltro(FILTROS_CONVITE, itens)).toEqual({
      todas: 5, pendentes: 1, lacradas: 1, enviadas: 3, vencedoras: 1, nao_vencedoras: 1, encerradas: 3,
    });
  });
});

const linhas = () => screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell")[0].textContent);

describe("CotacoesFiltradas (comprador)", () => {
  it("o card clicado filtra a lista, fica destacado e o contador acompanha", () => {
    render(<CotacoesFiltradas cotacoes={cotacoes} />);
    expect(screen.getByText("3 de 3 cotações")).toBeInTheDocument();
    const encerradas = screen.getByRole("button", { name: /Encerradas/ });
    fireEvent.click(encerradas);
    expect(encerradas).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Todas/ })).toHaveAttribute("aria-pressed", "false");
    expect(linhas()).toEqual(["Chapas de aço", "Arruelas lisas"]);
    expect(screen.getByText("2 de 3 cotações")).toBeInTheDocument();
  });
  it("a busca procura no título e na categoria, e Limpar filtros volta tudo", () => {
    render(<CotacoesFiltradas cotacoes={cotacoes} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar cotação" }), { target: { value: "parafusos" } });
    expect(linhas()).toEqual(["Parafusos M8", "Arruelas lisas"]);
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(linhas()).toHaveLength(3);
    expect(screen.getByRole("searchbox", { name: "Buscar cotação" })).toHaveValue("");
  });
  it("sem resultado, mostra o estado vazio com a opção de limpar", () => {
    render(<CotacoesFiltradas cotacoes={cotacoes} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar cotação" }), { target: { value: "inexistente" } });
    expect(screen.getByText("Nenhuma cotação com esses filtros")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Limpar filtros" }).length).toBeGreaterThan(0);
  });
});

describe("ConvitesFiltrados (fornecedor)", () => {
  it("filtra vencedoras e não vencedoras pelo resultado da própria proposta", () => {
    render(<ConvitesFiltrados convites={convites} resultados={resultados} />);
    fireEvent.click(screen.getByRole("button", { name: /^Vencedoras/ }));
    expect(linhas()).toEqual(["Chapas de aço"]);
    fireEvent.click(screen.getByRole("button", { name: /Não vencedoras/ }));
    expect(linhas()).toEqual(["Arruelas lisas"]);
  });
  it("pendentes são as abertas sem proposta; lacradas, as abertas com proposta", () => {
    render(<ConvitesFiltrados convites={convites} resultados={resultados} />);
    fireEvent.click(screen.getByRole("button", { name: /Pendentes/ }));
    expect(linhas()).toEqual(["Porcas M10"]);
    fireEvent.click(screen.getByRole("button", { name: /Lacradas/ }));
    expect(linhas()).toEqual(["Parafusos M8"]);
    expect(screen.getByText("1 de 5 convites")).toBeInTheDocument();
  });
});
