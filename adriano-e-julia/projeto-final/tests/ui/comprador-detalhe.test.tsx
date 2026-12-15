// F4 (H4, H9): lista e detalhe do comprador. Aberta mostra só a contagem; encerrada mostra propostas e vencedor.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { CotacaoDoComprador, CotacaoResumoComprador } from "@/lib/servidor/acoes/tipos";
import { DetalheCotacao } from "@/components/comprador/DetalheCotacao";
import { TabelaCotacoes } from "@/components/comprador/TabelaCotacoes";

afterEach(cleanup);

const itens = [
  { id: "i1", descricao: "Parafuso sextavado M8", quantidade: 100 },
  { id: "i2", descricao: "Porca autotravante M8 (caixa)", quantidade: 20 },
];
const base = { id: "c-20", titulo: "Reposição de fixadores", categoria: "Parafusos e fixadores", prazo: "2026-12-20T21:00:00Z", itens };

const aberta: CotacaoDoComprador = { ...base, status: "aberta", qtdPropostas: 1 };

// Totais calculados à mão: Alfa 100×1200 + 20×7800 + 4000 = 280000; Beta 100×1300 + 20×7900 + 5000 = 293000.
const encerrada: CotacaoDoComprador = {
  ...base,
  status: "encerrada",
  vencedorId: "f-1",
  avaliacao: null,
  propostas: [
    { fornecedor: { id: "f-1", razaoSocial: "Alfa Fixadores Ltda" }, totalCentavos: 280000, freteCentavos: 4000, precos: [{ itemId: "i1", precoUnitarioCentavos: 1200 }, { itemId: "i2", precoUnitarioCentavos: 7800 }] },
    { fornecedor: { id: "f-2", razaoSocial: "Beta Metais Ltda" }, totalCentavos: 293000, freteCentavos: 5000, precos: [{ itemId: "i1", precoUnitarioCentavos: 1300 }, { itemId: "i2", precoUnitarioCentavos: 7900 }] },
  ],
};

describe("DetalheCotacao aberta", () => {
  it("mostra itens e a contagem de propostas, sem valores nem fornecedores", () => {
    render(<DetalheCotacao cotacao={aberta} />);
    expect(screen.getByText("Aberta")).toBeInTheDocument();
    expect(screen.getByText("Parafuso sextavado M8")).toBeInTheDocument();
    expect(screen.getByText("1 proposta recebida")).toBeInTheDocument();
    expect(screen.queryByText(/R\$/)).toBeNull();
    expect(screen.queryByText(/Alfa|Beta/)).toBeNull();
  });
});

describe("DetalheCotacao encerrada", () => {
  it("destaca o vencedor e lista as propostas com os totais do servidor", () => {
    render(<DetalheCotacao cotacao={encerrada} />);
    const destaque = screen.getByRole("region", { name: "Vencedor" });
    expect(within(destaque).getByText("Alfa Fixadores Ltda")).toBeInTheDocument();
    expect(within(destaque).getByText("R$ 2.800,00")).toBeInTheDocument();
    const linhas = screen.getAllByRole("row");
    expect(linhas[1]).toHaveClass("venc");
    expect(within(linhas[2]).getByText("R$ 2.930,00")).toBeInTheDocument();
    // (293000 − 280000) / 280000 = 4,64%
    expect(within(linhas[2]).getByText("+4,64%")).toBeInTheDocument();
    expect(within(linhas[1]).getByText("Vencedor")).toBeInTheDocument();
  });
  it("sem vencedor ainda (motor pendente) avisa que a análise está em andamento", () => {
    render(<DetalheCotacao cotacao={{ ...encerrada, vencedorId: null }} />);
    expect(screen.getByRole("status")).toHaveTextContent(/em análise/i);
    expect(screen.queryByRole("region", { name: "Vencedor" })).toBeNull();
  });
  it("encerrada sem propostas mostra o estado vazio", () => {
    render(<DetalheCotacao cotacao={{ ...encerrada, vencedorId: null, propostas: [] }} />);
    expect(screen.getByText("Encerrada sem propostas")).toBeInTheDocument();
  });
});

describe("TabelaCotacoes", () => {
  const lista: CotacaoResumoComprador[] = [
    { id: "c-20", titulo: "Reposição de fixadores", categoria: "Parafusos e fixadores", prazo: "2026-12-20T21:00:00Z", status: "aberta", qtdPropostas: 1 },
    { id: "c-12", titulo: "Chapas de aço 2 mm", categoria: "Chapas de aço", prazo: "2026-12-11T21:00:00Z", status: "encerrada", qtdPropostas: 3 },
  ];
  it("lista com link, categoria, prazo em Brasília, propostas e status", () => {
    render(<TabelaCotacoes cotacoes={lista} />);
    expect(screen.getByRole("link", { name: "Reposição de fixadores" })).toHaveAttribute("href", "/comprador/cotacoes/c-20");
    expect(screen.getByText("20/12/2026, 18:00")).toBeInTheDocument();
    expect(screen.getByText("Encerrada")).toBeInTheDocument();
    expect(screen.getByText("3 propostas")).toBeInTheDocument();
  });
  it("sem cotações mostra o estado vazio com o próximo passo", () => {
    render(<TabelaCotacoes cotacoes={[]} />);
    expect(screen.getByText(/Nenhuma cotação ainda/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Criar a primeira cotação" })).toHaveAttribute("href", "/comprador/nova");
  });
});

describe("melhorias de leitura do comprador", () => {
  it("a linha inteira da cotação é clicável pelo link do título", () => {
    const lista: CotacaoResumoComprador[] = [{ id: "q1", titulo: "Parafusos", categoria: "Fixadores", prazo: "2026-12-20T15:00:00Z", status: "aberta", qtdPropostas: 1 }];
    render(<TabelaCotacoes cotacoes={lista} />);
    const linha = screen.getAllByRole("row")[1];
    expect(linha).toHaveClass("linha-link");
    expect(within(linha).getByRole("link", { name: "Parafusos" })).toHaveAttribute("href", "/comprador/cotacoes/q1");
  });

  it("o resultado mostra a posição de cada proposta na ordem do servidor", () => {
    render(<DetalheCotacao cotacao={encerrada} />);
    const linhas = within(screen.getByRole("region", { name: "Propostas abertas" })).getAllByRole("row").slice(1);
    expect(within(linhas[0]).getAllByRole("cell")[0]).toHaveTextContent("1º");
    expect(within(linhas[1]).getAllByRole("cell")[0]).toHaveTextContent("2º");
  });
});
