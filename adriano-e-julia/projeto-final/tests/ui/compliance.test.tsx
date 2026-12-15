// F7 (H13, H14, H15): fila com filtros, detalhe com evidências e triagem com justificativa.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AlertaDetalhe, AlertaResumo } from "@/lib/servidor/acoes/tipos";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const mudarStatusAlerta = vi.fn();
vi.mock("@/lib/servidor/acoes/compliance", () => ({ mudarStatusAlerta: (e: unknown) => mudarStatusAlerta(e) }));

import { DetalheAlerta } from "@/components/compliance/DetalheAlerta";
import { FiltrosAlertas } from "@/components/compliance/FiltrosAlertas";
import { FormTriagem } from "@/components/compliance/FormTriagem";
import { LegendaStatus } from "@/components/compliance/LegendaStatus";
import { TabelaAlertas } from "@/components/compliance/TabelaAlertas";
import { fracaoParaPercentual } from "@/lib/ui/formatar";

beforeEach(() => {
  refresh.mockReset();
  mudarStatusAlerta.mockReset();
});
afterEach(cleanup);

const PROIBIDAS = /cartel|fraude|culpad/i;
const alfa = { id: "f-1", razaoSocial: "Alfa Fixadores Ltda" };
const beta = { id: "f-2", razaoSocial: "Beta Metais Ltda" };
const gama = { id: "f-3", razaoSocial: "Gama Ferragens Ltda" };

function resumo(regra: AlertaResumo["regra"], extra: Partial<AlertaResumo> = {}): AlertaResumo {
  return { id: "a-3", regra, categoria: "Chapas de aço", fornecedores: [alfa, beta, gama], cotacoes: [{ id: "c-12", titulo: "Chapas de aço 2 mm" }], status: "novo", criadoEm: "2026-12-11T21:01:00Z", ...extra };
}

describe("fracaoParaPercentual", () => {
  it("converte a fração do motor sem float", () => {
    expect(fracaoParaPercentual("0.001630")).toBe("0,16%");
    expect(fracaoParaPercentual("0.1000")).toBe("10,00%");
    expect(fracaoParaPercentual("0.80", 0)).toBe("80%");
    expect(fracaoParaPercentual("0.05", 0)).toBe("5%");
    expect(fracaoParaPercentual("0.00995")).toBe("1,00%");
  });
});

describe("FormTriagem", () => {
  it("indica que a justificativa é obrigatória para Descartado e Procedente e mostra o erro do servidor (critério da F7)", async () => {
    mudarStatusAlerta.mockResolvedValue({ ok: false, erros: { justificativa: "Obrigatória para Descartado e Procedente" } });
    render(<FormTriagem alertaId="a-3" statusAtual="novo" />);
    expect(screen.getByLabelText(/Justificativa/)).toHaveAccessibleName(/opcional para Em análise/);
    fireEvent.click(screen.getByLabelText("Descartado"));
    expect(screen.getByLabelText(/Justificativa/)).toHaveAccessibleName(/obrigatória para Descartado/);
    fireEvent.click(screen.getByRole("button", { name: "Salvar decisão" }));
    await waitFor(() => expect(mudarStatusAlerta).toHaveBeenCalledWith({ alertaId: "a-3", para: "descartado", justificativa: undefined }));
    expect(await screen.findByText("Obrigatória para Descartado e Procedente")).toBeInTheDocument();
    expect(screen.getByLabelText(/Justificativa/)).toHaveAttribute("aria-invalid", "true");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("salva com justificativa e atualiza a página", async () => {
    mudarStatusAlerta.mockResolvedValue({ ok: true, dados: { status: "procedente" } });
    render(<FormTriagem alertaId="a-3" statusAtual="em_analise" />);
    fireEvent.click(screen.getByLabelText("Procedente"));
    fireEvent.change(screen.getByLabelText(/Justificativa/), { target: { value: "  Preços idênticos em 3 lotes  " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar decisão" }));
    await waitFor(() => expect(mudarStatusAlerta).toHaveBeenCalledWith({ alertaId: "a-3", para: "procedente", justificativa: "Preços idênticos em 3 lotes" }));
    const aviso = await screen.findByRole("status");
    expect(aviso).toHaveTextContent("Decisão salva: Procedente");
    expect(aviso).toHaveTextContent("registrada no histórico");
    expect(refresh).toHaveBeenCalled();
  });

  it("alerta já triado começa sem opção marcada e pede uma escolha antes de chamar a ação", async () => {
    render(<FormTriagem alertaId="a-3" statusAtual="descartado" />);
    for (const nome of ["Em análise", "Descartado", "Procedente"]) expect(screen.getByLabelText(nome)).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Salvar decisão" }));
    expect(await screen.findByText("Escolha o novo status")).toBeInTheDocument();
    expect(mudarStatusAlerta).not.toHaveBeenCalled();
  });

  it("mostra o erro de para e a falha genérica", async () => {
    mudarStatusAlerta.mockResolvedValueOnce({ ok: false, erros: { para: "O alerta já está neste status" } });
    mudarStatusAlerta.mockRejectedValueOnce(new Error("rede"));
    render(<FormTriagem alertaId="a-3" statusAtual="em_analise" />);
    fireEvent.click(screen.getByLabelText("Em análise"));
    fireEvent.click(screen.getByRole("button", { name: "Salvar decisão" }));
    expect(await screen.findByText("O alerta já está neste status")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Salvar decisão" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir. Tente de novo.");
  });
});

describe("DetalheAlerta", () => {
  const r3: AlertaDetalhe = {
    alerta: resumo("R3"),
    evidencias: { cv: "0.001630", n_propostas: 3, limite_cv: "0.01", min_propostas: 3 },
    cotacoes: [{ id: "c-12", titulo: "Chapas de aço 2 mm", propostas: [{ fornecedor: alfa, totalCentavos: 100000 }, { fornecedor: beta, totalCentavos: 100200 }] }],
    historico: [{ de: "novo", para: "em_analise", justificativa: null, autor: "Marina Souza", em: "2026-12-12T12:40:00Z" }],
  };

  it("R3: mostra o CV em percentual, o limite, as propostas e o histórico, com texto neutro", () => {
    const { container } = render(<DetalheAlerta detalhe={r3} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Preços próximos demais");
    expect(screen.getByText("0,16%")).toBeInTheDocument();
    expect(screen.getByText(/abaixo de 1,00%/)).toBeInTheDocument();
    expect(screen.getByText("R$ 1.002,00")).toBeInTheDocument();
    expect(screen.getByText(/indício para analisar, não uma conclusão/)).toBeInTheDocument();
    const hist = screen.getByRole("region", { name: "Histórico" });
    expect(within(hist).getByText(/Novo → Em análise/)).toBeInTheDocument();
    expect(within(hist).getByText(/Marina Souza/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(PROIBIDAS);
  });

  it("R2: traduz os vencedores da sequência para nomes", () => {
    const { container } = render(
      <DetalheAlerta
        detalhe={{
          ...r3,
          alerta: resumo("R2"),
          evidencias: { tamanho_sequencia: 6, vencedores: ["f-1", "f-2", "f-3", "f-1", "f-2", "f-3"], min_cotacoes: 6, min_fornecedores: 3 },
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Rodízio de vencedores");
    expect(screen.getByText("Alfa Fixadores Ltda → Beta Metais Ltda → Gama Ferragens Ltda → Alfa Fixadores Ltda → Beta Metais Ltda → Gama Ferragens Ltda")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(PROIBIDAS);
  });

  it("R1: participações na faixa e diferença média", () => {
    const { container } = render(
      <DetalheAlerta
        detalhe={{
          ...r3,
          alerta: resumo("R1", { fornecedores: [{ id: "f-4", razaoSocial: "Delta Suprimentos Ltda" }] }),
          evidencias: { participacoes: 5, na_faixa: 5, diferenca_media_na_faixa: "0.1000", min_participacoes: 5, proporcao_minima: "0.80", faixa_min: "0.05", faixa_max: "0.20" },
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Proposta de cobertura");
    expect(screen.getByText("5 de 5")).toBeInTheDocument();
    expect(screen.getByText("+10,00%")).toBeInTheDocument();
    expect(screen.getByText(/entre 5% e 20% acima/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(PROIBIDAS);
  });
});

describe("fila", () => {
  it("filtros viram links com o filtro na URL e marcam o atual", () => {
    render(<FiltrosAlertas filtro={{ status: "novo" }} />);
    expect(screen.getByRole("link", { name: /^Novo/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "R2" })).toHaveAttribute("href", "/compliance?status=novo&regra=R2");
    expect(screen.getByRole("link", { name: /^Todos/ })).toHaveAttribute("href", "/compliance");
  });
  it("as abas de status mostram quantos alertas há em cada uma", () => {
    render(<FiltrosAlertas filtro={{}} contagens={{ novo: 2, em_analise: 1, descartado: 0, procedente: 3 }} />);
    expect(screen.getByRole("link", { name: "Todos, 6 alertas" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Novo, 2 alertas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Em análise, 1 alerta" })).toBeInTheDocument();
  });
  it("a legenda explica cada status sem tratar indício como irregularidade comprovada", () => {
    render(<LegendaStatus />);
    for (const s of ["Novo", "Em análise", "Descartado", "Procedente"]) expect(screen.getByText(s)).toBeInTheDocument();
    const texto = document.body.textContent ?? "";
    expect(texto).toMatch(/indício/);
    expect(texto).not.toMatch(/comprovad|culpad|fraude|cartel/i);
  });
  it("tabela lista o alerta com regra, categoria, fornecedores e status", () => {
    render(<TabelaAlertas alertas={[resumo("R3")]} />);
    const linha = screen.getAllByRole("row")[1];
    expect(within(linha).getByText("R3")).toBeInTheDocument();
    expect(within(linha).getByText("Chapas de aço")).toBeInTheDocument();
    expect(within(linha).getByText("Novo")).toBeInTheDocument();
    expect(within(linha).getByRole("link", { name: /Analisar/ })).toHaveAttribute("href", "/compliance/alertas/a-3");
  });
  it("sem alertas com esses filtros mostra o estado vazio", () => {
    render(<TabelaAlertas alertas={[]} />);
    expect(screen.getByText("Nenhum alerta com esses filtros.")).toBeInTheDocument();
  });
});
