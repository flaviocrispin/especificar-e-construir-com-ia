// F8 (H16): as estrelas só aparecem em cotação encerrada, com vencedor e sem avaliação.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CotacaoDoComprador } from "@/lib/servidor/acoes/tipos";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const avaliarFornecedor = vi.fn();
vi.mock("@/lib/servidor/acoes/comprador", () => ({ avaliarFornecedor: (e: unknown) => avaliarFornecedor(e) }));

import { AvaliacaoFornecedor } from "@/components/comprador/AvaliacaoFornecedor";

beforeEach(() => {
  refresh.mockReset();
  avaliarFornecedor.mockReset();
});
afterEach(cleanup);

const itens = [{ id: "i1", descricao: "Chapa", quantidade: 10 }];
const base = { id: "c-12", titulo: "Chapas", categoria: "Chapas de aço", prazo: "2026-12-11T21:00:00Z", itens };
const proposta = { fornecedor: { id: "f-1", razaoSocial: "Alfa Fixadores Ltda" }, totalCentavos: 100000, freteCentavos: 0, precos: [] };
const encerrada: CotacaoDoComprador = { ...base, status: "encerrada", vencedorId: "f-1", avaliacao: null, propostas: [proposta] };
const estrelas = () => screen.queryAllByRole("button", { name: /estrelas?$/ });

describe("visibilidade (critério da F8)", () => {
  it("encerrada, com vencedor e sem avaliação: mostra 5 estrelas clicáveis", () => {
    render(<AvaliacaoFornecedor cotacao={encerrada} />);
    expect(estrelas()).toHaveLength(5);
    expect(screen.getByText(/Alfa Fixadores Ltda/)).toBeInTheDocument();
  });
  it("cotação aberta: nada", () => {
    const { container } = render(<AvaliacaoFornecedor cotacao={{ ...base, status: "aberta", qtdPropostas: 2 }} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("encerrada sem vencedor: nada", () => {
    const { container } = render(<AvaliacaoFornecedor cotacao={{ ...encerrada, vencedorId: null }} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("já avaliada: só mostra a nota, sem estrelas clicáveis", () => {
    render(<AvaliacaoFornecedor cotacao={{ ...encerrada, avaliacao: 4 }} />);
    expect(estrelas()).toHaveLength(0);
    expect(screen.getByRole("img", { name: "Nota 4 de 5" })).toBeInTheDocument();
  });
});

describe("salvar", () => {
  it("escolhe a nota, salva e atualiza a página", async () => {
    avaliarFornecedor.mockResolvedValue({ ok: true, dados: { nota: 4 } });
    render(<AvaliacaoFornecedor cotacao={encerrada} />);
    const salvar = screen.getByRole("button", { name: "Salvar avaliação" });
    expect(salvar).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "4 estrelas" }));
    expect(screen.getByRole("button", { name: "4 estrelas" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(salvar);
    await waitFor(() => expect(avaliarFornecedor).toHaveBeenCalledWith({ cotacaoId: "c-12", nota: 4 }));
    expect(await screen.findByRole("img", { name: "Nota 4 de 5" })).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });
  it("mostra o erro do campo nota e o erro geral", async () => {
    avaliarFornecedor.mockResolvedValueOnce({ ok: false, erros: { nota: "A nota deve ser de 1 a 5" } });
    avaliarFornecedor.mockResolvedValueOnce({ ok: false, erros: { geral: "Esta cotação não pode ser avaliada" } });
    render(<AvaliacaoFornecedor cotacao={encerrada} />);
    fireEvent.click(screen.getByRole("button", { name: "5 estrelas" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar avaliação" }));
    expect(await screen.findByText("A nota deve ser de 1 a 5")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Salvar avaliação" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Esta cotação não pode ser avaliada");
  });
});
