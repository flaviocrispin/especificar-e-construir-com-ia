// F1 (H2) e troca de perfil: navegação por papel, seletor de usuário e saída.
// A proteção de rotas é do proxy.ts; a tela só mostra os links do papel e chama as ações.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const refresh = vi.fn();
let caminho = "/comprador";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
  usePathname: () => caminho,
}));

const sair = vi.fn();
const entrarComoDemo = vi.fn();
vi.mock("@/lib/servidor/acoes/sessao", () => ({ sair: () => sair() }));
vi.mock("@/lib/servidor/acoes/demo", () => ({ entrarComoDemo: (id: string) => entrarComoDemo(id) }));

import { NavPapel } from "@/components/cabecalho/NavPapel";
import { SeletorUsuario } from "@/components/cabecalho/SeletorUsuario";

const acessos = [
  { id: "d-co", rotulo: "Comprador: Rafael Lima", papel: "comprador" as const },
  { id: "d-cp", rotulo: "Compliance: Marina Souza", papel: "compliance" as const },
  { id: "d-f1", rotulo: "Fornecedor: Alfa Parafusos", papel: "fornecedor" as const },
  { id: "d-f2", rotulo: "Fornecedor: Beta Fixadores", papel: "fornecedor" as const },
];

beforeEach(() => {
  for (const f of [push, refresh, sair, entrarComoDemo]) f.mockReset();
});
afterEach(cleanup);

describe("NavPapel", () => {
  it("comprador vê Cotações e Nova cotação, com a página atual marcada", () => {
    caminho = "/comprador/cotacoes/abc";
    render(<NavPapel papel="comprador" />);
    expect(screen.getByRole("link", { name: "Cotações" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Nova cotação" })).not.toHaveAttribute("aria-current");
  });
  it("fornecedor vê só Convites; compliance vê só Alertas", () => {
    caminho = "/fornecedor";
    const { unmount } = render(<NavPapel papel="fornecedor" />);
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["Convites"]);
    unmount();
    render(<NavPapel papel="compliance" />);
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["Alertas"]);
  });
});

function abrir() {
  fireEvent.click(screen.getByRole("button", { name: /Rafael Lima/ }));
  return screen.getByRole("menu");
}

describe("SeletorUsuario", () => {
  it("mostra quem está logado e abre a lista com um só fornecedor e o perfil atual marcado", () => {
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    const botao = screen.getByRole("button", { name: /Rafael Lima/ });
    expect(botao).toHaveAttribute("aria-expanded", "false");
    const menu = abrir();
    expect(botao).toHaveAttribute("aria-expanded", "true");
    const opcoes = within(menu).getAllByRole("menuitemradio");
    expect(opcoes.map((o) => o.textContent)).toEqual([
      expect.stringContaining("Rafael Lima"),
      expect.stringContaining("Alfa Parafusos"),
      expect.stringContaining("Marina Souza"),
    ]);
    expect(within(menu).getByRole("menuitemradio", { name: /Rafael Lima/ })).toHaveAttribute("aria-checked", "true");
    expect(within(menu).queryByText(/Beta Fixadores/)).toBeNull();
  });
  it("trocar de perfil entra como o usuário escolhido e abre a área do papel dele", async () => {
    entrarComoDemo.mockResolvedValue({ ok: true, dados: { papel: "compliance" } });
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    fireEvent.click(within(abrir()).getByRole("menuitemradio", { name: /Marina Souza/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/compliance"));
    expect(entrarComoDemo).toHaveBeenCalledWith("d-cp");
    expect(refresh).toHaveBeenCalled();
  });
  it("escolher o perfil atual só fecha o menu", () => {
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    fireEvent.click(within(abrir()).getByRole("menuitemradio", { name: /Rafael Lima/ }));
    expect(entrarComoDemo).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });
  it("mostra o erro da troca e continua na página", async () => {
    entrarComoDemo.mockResolvedValue({ ok: false, erros: { geral: "Acesso de demonstração indisponível" } });
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    fireEvent.click(within(abrir()).getByRole("menuitemradio", { name: /Alfa Parafusos/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Acesso de demonstração indisponível");
    expect(push).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: /Rafael Lima/ })).toHaveFocus();
  });
  it("as setas e Home/End percorrem as opções; Tab fecha o menu", () => {
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    const menu = abrir();
    const itens = [...within(menu).getAllByRole("menuitemradio"), within(menu).getByRole("menuitem", { name: "Sair" })];
    expect(itens[0]).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(itens[1]).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(itens[3]).toHaveFocus();
    fireEvent.keyDown(menu, { key: "Home" });
    expect(itens[0]).toHaveFocus();
    fireEvent.keyDown(menu, { key: "End" });
    expect(itens[3]).toHaveFocus();
    fireEvent.keyDown(menu, { key: "Tab" });
    expect(screen.queryByRole("menu")).toBeNull();
  });
  it("Esc fecha o menu e devolve o foco ao botão", () => {
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    const menu = abrir();
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: /Rafael Lima/ })).toHaveFocus();
  });
  it("cada perfil mostra o alcance do papel", () => {
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    const menu = abrir();
    expect(within(menu).getByRole("menuitemradio", { name: /Rafael Lima/ })).toHaveTextContent("Vê só as cotações que criou");
    expect(within(menu).getByRole("menuitemradio", { name: /Alfa Parafusos/ })).toHaveTextContent("Vê só os convites recebidos");
    expect(within(menu).getByRole("menuitemradio", { name: /Marina Souza/ })).toHaveTextContent("Vê todas as categorias");
  });
  it("numa conta que não é de demonstração, a troca avisa e pede confirmação", async () => {
    entrarComoDemo.mockResolvedValue({ ok: true, dados: { papel: "compliance" } });
    render(<SeletorUsuario nome="Nova Ltda" papel="fornecedor" acessos={acessos} />);
    fireEvent.click(screen.getByRole("button", { name: /Nova Ltda/ }));
    const menu = screen.getByRole("menu");
    expect(menu).toHaveAccessibleDescription(/encerra a sua sessão atual/);
    fireEvent.click(within(menu).getByRole("menuitemradio", { name: /Marina Souza/ }));
    expect(entrarComoDemo).not.toHaveBeenCalled();
    expect(within(menu).getByText(/Entrar como Marina Souza encerra a sua sessão atual/)).toBeInTheDocument();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Cancelar" }));
    expect(within(menu).queryByRole("menuitem", { name: "Confirmar troca" })).toBeNull();
    fireEvent.click(within(menu).getByRole("menuitemradio", { name: /Marina Souza/ }));
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Confirmar troca" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/compliance"));
    expect(entrarComoDemo).toHaveBeenCalledWith("d-cp");
  });
  it("num perfil de demonstração, a troca é direta e sem aviso", () => {
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    expect(abrir()).not.toHaveAccessibleDescription(/encerra/);
  });
  it("um fornecedor de demonstração que não é atalho também troca sem aviso", () => {
    render(<SeletorUsuario nome="Beta Fixadores" papel="fornecedor" acessos={acessos} />);
    fireEvent.click(screen.getByRole("button", { name: /Beta Fixadores/ }));
    expect(screen.getByRole("menu")).not.toHaveAccessibleDescription(/encerra/);
  });
  it("sem demonstração, o menu tem só Sair", () => {
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={[]} />);
    const menu = abrir();
    expect(within(menu).queryAllByRole("menuitemradio")).toHaveLength(0);
    expect(within(menu).getByRole("menuitem", { name: "Sair" })).toBeInTheDocument();
  });
  it("Sair chama a ação e volta para o login", async () => {
    sair.mockResolvedValue({ ok: true, dados: {} });
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    fireEvent.click(within(abrir()).getByRole("menuitem", { name: "Sair" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/login"));
    expect(refresh).toHaveBeenCalled();
  });
  it("se sair for rejeitado, avisa e continua na página", async () => {
    sair.mockRejectedValue(new Error("rede"));
    render(<SeletorUsuario nome="Rafael Lima" papel="comprador" acessos={acessos} />);
    fireEvent.click(within(abrir()).getByRole("menuitem", { name: "Sair" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir. Tente de novo.");
    expect(push).not.toHaveBeenCalled();
  });
});
