// F5 (H5, H6, H7) e F6 (H8): convites, proposta lacrada e resultado do fornecedor.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CotacaoDoFornecedor } from "@/lib/servidor/acoes/tipos";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const salvarProposta = vi.fn();
vi.mock("@/lib/servidor/acoes/fornecedor", () => ({ salvarProposta: (e: unknown) => salvarProposta(e) }));

import { FormProposta } from "@/components/fornecedor/FormProposta";
import { ListaConvites } from "@/components/fornecedor/ListaConvites";
import { ResultadoFornecedor } from "@/components/fornecedor/ResultadoFornecedor";
import { TelaCotacaoFornecedor } from "@/components/fornecedor/TelaCotacaoFornecedor";

beforeEach(() => {
  refresh.mockReset();
  salvarProposta.mockReset();
});
afterEach(cleanup);

const itens = [
  { id: "i1", descricao: "Parafuso sextavado M8", quantidade: 100 },
  { id: "i2", descricao: "Porca autotravante M8 (caixa)", quantidade: 20 },
];
const aberta: CotacaoDoFornecedor = { titulo: "Reposição de fixadores", prazo: "2026-12-20T21:00:00Z", status: "aberta", itens, minhaProposta: null, resultado: null };
const mudar = (rotulo: string, value: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });

describe("ListaConvites", () => {
  it("mostra cada convite com o próximo passo", () => {
    render(
      <ListaConvites
        convites={[
          { cotacaoId: "c-20", titulo: "Reposição de fixadores", prazo: "2026-12-20T21:00:00Z", status: "aberta", propostaEnviada: false, resultado: null },
          { cotacaoId: "c-12", titulo: "Chapas de aço 2 mm", prazo: "2026-12-11T21:00:00Z", status: "encerrada", propostaEnviada: true, resultado: "venceu" },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Enviar proposta para Reposição de fixadores" })).toHaveAttribute("href", "/fornecedor/cotacoes/c-20");
    expect(screen.getByRole("link", { name: "Ver resultado de Chapas de aço 2 mm" })).toHaveAttribute("href", "/fornecedor/cotacoes/c-12");
  });
  it("sem convites mostra o estado vazio", () => {
    render(<ListaConvites convites={[]} />);
    expect(screen.getByText("Nenhum convite por enquanto")).toBeInTheDocument();
  });
});

describe("FormProposta", () => {
  it("envia centavos inteiros e exibe o total devolvido pela ação, não a prévia (critério da F5)", async () => {
    // A prévia daria 100×112 + 20×7800 + 5000 = 172200; o servidor devolve outro total, e é ele que aparece.
    salvarProposta.mockResolvedValue({ ok: true, dados: { totalCentavos: 172300, atualizadaEm: "2026-12-14T18:05:00Z" } });
    render(<FormProposta cotacaoId="c-20" cotacao={aberta} />);
    mudar("Preço unitário de Parafuso sextavado M8", "1,12");
    mudar("Preço unitário de Porca autotravante M8 (caixa)", "78,00");
    mudar("Frete", "50,00");
    expect(screen.getByText("Prévia do total")).toBeInTheDocument();
    expect(screen.getByText("R$ 1.722,00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Enviar proposta" }));
    await waitFor(() =>
      expect(salvarProposta).toHaveBeenCalledWith({
        cotacaoId: "c-20",
        precos: [
          { itemId: "i1", precoUnitarioCentavos: 112 },
          { itemId: "i2", precoUnitarioCentavos: 7800 },
        ],
        freteCentavos: 5000,
      }),
    );
    const registrado = await screen.findByRole("region", { name: "Proposta registrada" });
    expect(within(registrado).getByText("R$ 1.723,00")).toBeInTheDocument();
    expect(within(registrado).getByText(/14\/12\/2026, 15:05/)).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  it("formulário desabilitado com cotação encerrada (critério da F5)", () => {
    render(<FormProposta cotacaoId="c-20" cotacao={{ ...aberta, status: "encerrada" }} />);
    expect(screen.getByLabelText("Preço unitário de Parafuso sextavado M8")).toBeDisabled();
    expect(screen.getByLabelText("Frete")).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Enviar proposta|Salvar alteração/ })).toBeNull();
    expect(screen.getByText(/prazo encerrado/i)).toBeInTheDocument();
  });

  it("proposta existente vem preenchida, com o total registrado e o botão de alteração", () => {
    render(
      <FormProposta
        cotacaoId="c-20"
        cotacao={{
          ...aberta,
          minhaProposta: { precos: [{ itemId: "i1", precoUnitarioCentavos: 1300 }, { itemId: "i2", precoUnitarioCentavos: 7900 }], freteCentavos: 5000, totalCentavos: 293000, atualizadaEm: "2026-12-13T12:00:00Z" },
        }}
      />,
    );
    expect(screen.getByLabelText("Preço unitário de Parafuso sextavado M8")).toHaveValue("13,00");
    expect(within(screen.getByRole("region", { name: "Proposta registrada" })).getByText("R$ 2.930,00")).toBeInTheDocument();
    // Proposta já enviada abre só para leitura, com o botão explícito de edição.
    expect(screen.getByLabelText("Preço unitário de Parafuso sextavado M8")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Salvar alteração" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Editar proposta" }));
    expect(screen.getByLabelText("Preço unitário de Parafuso sextavado M8")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Salvar alteração" })).toBeInTheDocument();
  });

  it("cancelar a edição devolve os valores registrados e volta à leitura", () => {
    const minha = { precos: [{ itemId: "i1", precoUnitarioCentavos: 1300 }, { itemId: "i2", precoUnitarioCentavos: 7900 }], freteCentavos: 5000, totalCentavos: 293000, atualizadaEm: "2026-12-13T12:00:00Z" };
    render(<FormProposta cotacaoId="c-20" cotacao={{ ...aberta, minhaProposta: minha }} />);
    fireEvent.click(screen.getByRole("button", { name: "Editar proposta" }));
    mudar("Preço unitário de Parafuso sextavado M8", "99,00");
    fireEvent.click(screen.getByRole("button", { name: "Cancelar edição" }));
    expect(screen.getByLabelText("Preço unitário de Parafuso sextavado M8")).toHaveValue("13,00");
    expect(screen.getByLabelText("Preço unitário de Parafuso sextavado M8")).toBeDisabled();
  });

  it("formato inválido é avisado no campo sem chamar a ação; erros do servidor aparecem por campo e no topo", async () => {
    render(<FormProposta cotacaoId="c-20" cotacao={aberta} />);
    mudar("Preço unitário de Parafuso sextavado M8", "abc");
    fireEvent.click(screen.getByRole("button", { name: "Enviar proposta" }));
    expect(screen.getByLabelText("Preço unitário de Parafuso sextavado M8")).toHaveAccessibleDescription(/Use o formato 1.234,56/);
    expect(salvarProposta).not.toHaveBeenCalled();

    salvarProposta.mockResolvedValue({ ok: false, erros: { "precos.i2": "Informe um preço maior que zero", geral: "O prazo desta cotação já passou" } });
    mudar("Preço unitário de Parafuso sextavado M8", "1,00");
    mudar("Preço unitário de Porca autotravante M8 (caixa)", "0");
    mudar("Frete", "0");
    fireEvent.click(screen.getByRole("button", { name: "Enviar proposta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O prazo desta cotação já passou");
    expect(screen.getByLabelText("Preço unitário de Porca autotravante M8 (caixa)")).toHaveAccessibleDescription("Informe um preço maior que zero");
    // Erro geral (prazo passou com a tela aberta): a página é relida para mostrar o resultado.
    expect(refresh).toHaveBeenCalled();
    // O foco vai para o primeiro campo inválido.
    await waitFor(() => expect(screen.getByLabelText("Preço unitário de Porca autotravante M8 (caixa)")).toHaveFocus());
  });

  it("ação rejeitada vira a falha genérica, com o botão liberado para tentar de novo", async () => {
    salvarProposta.mockRejectedValue(new Error("tempo esgotado"));
    render(<FormProposta cotacaoId="c-20" cotacao={aberta} />);
    mudar("Preço unitário de Parafuso sextavado M8", "1,00");
    mudar("Preço unitário de Porca autotravante M8 (caixa)", "2,00");
    mudar("Frete", "0");
    fireEvent.click(screen.getByRole("button", { name: "Enviar proposta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir. Tente de novo.");
    expect(await screen.findByRole("button", { name: "Enviar proposta" })).toBeEnabled();
  });
});

describe("TelaCotacaoFornecedor (decisão da página)", () => {
  it("cotação encerrada não mostra formulário: nenhum campo de preço nem botão de envio (critério da F5)", () => {
    render(<TelaCotacaoFornecedor cotacaoId="c-20" cotacao={{ ...aberta, status: "encerrada", resultado: null }} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("heading", { name: "Você não enviou proposta para esta cotação." })).toBeInTheDocument();
  });
  it("cotação aberta mostra o formulário", () => {
    render(<TelaCotacaoFornecedor cotacaoId="c-20" cotacao={aberta} />);
    expect(screen.getByRole("button", { name: "Enviar proposta" })).toBeEnabled();
  });
});

describe("ResultadoFornecedor (F6)", () => {
  const minhaProposta = { precos: [{ itemId: "i1", precoUnitarioCentavos: 1200 }, { itemId: "i2", precoUnitarioCentavos: 7800 }], freteCentavos: 4000, totalCentavos: 280000, atualizadaEm: "2026-12-13T12:00:00Z" };
  const encerrada: CotacaoDoFornecedor = { ...aberta, status: "encerrada", minhaProposta, resultado: "venceu" };

  it("venceu: mostra o resultado e a própria proposta, sem dados de concorrentes", () => {
    render(<ResultadoFornecedor cotacao={encerrada} />);
    expect(screen.getByRole("heading", { name: "Sua proposta venceu." })).toBeInTheDocument();
    expect(screen.getByText("R$ 2.800,00")).toBeInTheDocument();
    expect(screen.queryByText(/lugar|posição|ranking/i)).toBeNull();
  });
  it("não venceu", () => {
    render(<ResultadoFornecedor cotacao={{ ...encerrada, resultado: "nao_venceu" }} />);
    expect(screen.getByRole("heading", { name: "Sua proposta não venceu." })).toBeInTheDocument();
  });
  it("resultado ainda nulo: em análise", () => {
    render(<ResultadoFornecedor cotacao={{ ...encerrada, resultado: null }} />);
    expect(screen.getByRole("heading", { name: "Resultado em análise." })).toBeInTheDocument();
  });
  it("sem proposta enviada", () => {
    render(<ResultadoFornecedor cotacao={{ ...encerrada, minhaProposta: null, resultado: null }} />);
    expect(screen.getByRole("heading", { name: "Você não enviou proposta para esta cotação." })).toBeInTheDocument();
  });
});
