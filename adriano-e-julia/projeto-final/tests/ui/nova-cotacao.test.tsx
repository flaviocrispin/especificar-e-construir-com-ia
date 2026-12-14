// F3 (H3): nova cotação com itens dinâmicos e convidados. Erros do contrato exibidos por campo.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
const criarCotacao = vi.fn();
vi.mock("@/lib/servidor/acoes/comprador", () => ({ criarCotacao: (e: unknown) => criarCotacao(e) }));

import { FormNovaCotacao } from "@/components/comprador/FormNovaCotacao";

const categorias = [
  { id: "cat-1", nome: "Parafusos e fixadores" },
  { id: "cat-2", nome: "Chapas de aço" },
];
const fornecedores = [
  { id: "f-1", razaoSocial: "Alfa Fixadores Ltda" },
  { id: "f-2", razaoSocial: "Beta Metais Ltda" },
  { id: "f-3", razaoSocial: "Gama Ferragens Ltda" },
];

beforeEach(() => {
  push.mockReset();
  refresh.mockReset();
  criarCotacao.mockReset();
});
afterEach(cleanup);

const linhas = () => screen.getAllByRole("group", { name: /^Item \d+$/ });
const mudar = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });

function renderizar() {
  return render(<FormNovaCotacao categorias={categorias} fornecedores={fornecedores} />);
}

describe("itens dinâmicos", () => {
  it("adiciona e remove itens", () => {
    renderizar();
    expect(linhas()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar item" }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar item" }));
    expect(linhas()).toHaveLength(3);
    mudar(within(linhas()[1]).getByLabelText("Descrição do item 2"), "Porca M8");
    fireEvent.click(within(linhas()[0]).getByRole("button", { name: "Remover item 1" }));
    expect(linhas()).toHaveLength(2);
    expect(within(linhas()[0]).getByLabelText("Descrição do item 1")).toHaveValue("Porca M8");
  });
  it("não deixa remover o último item", () => {
    renderizar();
    expect(within(linhas()[0]).getByRole("button", { name: "Remover item 1" })).toBeDisabled();
  });
});

describe("envio", () => {
  it("envia o contrato com prazo em ISO (Z), quantidades inteiras e convidados, e abre a cotação", async () => {
    criarCotacao.mockResolvedValue({ ok: true, dados: { id: "nova-1" } });
    renderizar();
    mudar(screen.getByLabelText("Título"), "Reposição dez/2026");
    mudar(screen.getByLabelText("Categoria"), "cat-2");
    mudar(screen.getByLabelText("Prazo para propostas"), "2026-12-20T18:00");
    mudar(within(linhas()[0]).getByLabelText("Descrição do item 1"), "Chapa 2 mm");
    mudar(within(linhas()[0]).getByLabelText("Quantidade do item 1"), "40");
    fireEvent.click(screen.getByLabelText("Alfa Fixadores Ltda"));
    fireEvent.click(screen.getByLabelText("Gama Ferragens Ltda"));
    fireEvent.click(screen.getByRole("button", { name: "Criar cotação" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/comprador/cotacoes/nova-1"));
    const enviado = criarCotacao.mock.calls[0][0];
    expect(enviado).toMatchObject({
      titulo: "Reposição dez/2026",
      categoriaId: "cat-2",
      itens: [{ descricao: "Chapa 2 mm", quantidade: 40 }],
      fornecedorIds: ["f-1", "f-3"],
    });
    expect(enviado.prazo).toMatch(/Z$/);
    expect(new Date(enviado.prazo).getTime()).toBe(new Date("2026-12-20T18:00").getTime());
    expect(refresh).toHaveBeenCalled();
  });

  it("mostra os erros do contrato junto a cada campo", async () => {
    criarCotacao.mockResolvedValue({
      ok: false,
      erros: {
        titulo: "Informe o título",
        prazo: "O prazo deve ser futuro",
        "itens.1.quantidade": "A quantidade deve ser um inteiro maior que zero",
        fornecedorIds: "Convide pelo menos 2 fornecedores",
      },
    });
    renderizar();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar item" }));
    fireEvent.click(screen.getByRole("button", { name: "Criar cotação" }));
    await waitFor(() => expect(screen.getByLabelText("Título")).toHaveAccessibleDescription("Informe o título"));
    expect(screen.getByLabelText("Prazo para propostas")).toHaveAccessibleDescription(/O prazo deve ser futuro/);
    expect(within(linhas()[1]).getByLabelText("Quantidade do item 2")).toHaveAccessibleDescription("A quantidade deve ser um inteiro maior que zero");
    expect(within(linhas()[0]).getByLabelText("Quantidade do item 1")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText("Convide pelo menos 2 fornecedores")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("A cotação não foi criada");
    expect(push).not.toHaveBeenCalled();
  });

  it("quantidade que não é inteira vai como 0, para o servidor devolver o erro do campo", async () => {
    criarCotacao.mockResolvedValue({ ok: false, erros: { "itens.0.quantidade": "A quantidade deve ser um inteiro maior que zero" } });
    renderizar();
    mudar(within(linhas()[0]).getByLabelText("Quantidade do item 1"), "1,5");
    fireEvent.click(screen.getByRole("button", { name: "Criar cotação" }));
    await waitFor(() => expect(criarCotacao).toHaveBeenCalled());
    expect(criarCotacao.mock.calls[0][0].itens[0].quantidade).toBe(0);
  });
});
