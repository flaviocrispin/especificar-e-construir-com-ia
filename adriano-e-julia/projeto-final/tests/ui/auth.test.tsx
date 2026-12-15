// F2 (H1, H2, H17): login com olho na senha, cadastro do fornecedor e acesso de demonstração pelo seletor de perfis.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

const entrar = vi.fn();
const cadastrarFornecedor = vi.fn();
const entrarComoDemo = vi.fn();
vi.mock("@/lib/servidor/acoes/sessao", () => ({
  entrar: (e: unknown) => entrar(e),
  cadastrarFornecedor: (e: unknown) => cadastrarFornecedor(e),
}));
vi.mock("@/lib/servidor/acoes/demo", () => ({ entrarComoDemo: (id: string) => entrarComoDemo(id) }));

import { FormCadastro } from "@/components/auth/FormCadastro";
import { FormLogin } from "@/components/auth/FormLogin";

beforeEach(() => {
  for (const f of [push, refresh, entrar, cadastrarFornecedor, entrarComoDemo]) f.mockReset();
});
afterEach(cleanup);

function digitar(rotulo: string, valor: string) {
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
}

describe("FormLogin", () => {
  it("entra e vai para a área do papel devolvido pela ação", async () => {
    entrar.mockResolvedValue({ ok: true, dados: { papel: "compliance" } });
    render(<FormLogin acessos={[]} />);
    digitar("E-mail", "marina.souza@exemplo.test");
    digitar("Senha", "qualquer1");
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/compliance"));
    expect(entrar).toHaveBeenCalledWith({ email: "marina.souza@exemplo.test", senha: "qualquer1" });
  });
  it("mostra erros.geral no topo do formulário", async () => {
    entrar.mockResolvedValue({ ok: false, erros: { geral: "E-mail ou senha inválidos" } });
    render(<FormLogin acessos={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha inválidos");
    expect(push).not.toHaveBeenCalled();
  });
  it("ação rejeitada vira a falha genérica", async () => {
    entrar.mockRejectedValue(new Error("rede"));
    render(<FormLogin acessos={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir. Tente de novo.");
  });
});

describe("FormCadastro", () => {
  it('mostra "CNPJ inválido" sob o campo quando a ação devolve esse erro (critério da F2)', async () => {
    cadastrarFornecedor.mockResolvedValue({ ok: false, erros: { cnpj: "CNPJ inválido" } });
    render(<FormCadastro />);
    digitar("CNPJ", "11.111.111/1111-11");
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    const campo = screen.getByLabelText("CNPJ");
    await waitFor(() => expect(campo).toHaveAccessibleDescription(/CNPJ inválido/));
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("CNPJ inválido")).toHaveClass("erro-campo");
  });
  it("explica que comprador e compliance não se cadastram pela tela", () => {
    render(<FormCadastro />);
    expect(screen.getByText(/Contas de comprador e de compliance são criadas pela equipe responsável/)).toBeInTheDocument();
  });
  it("cadastro aceito leva ao painel do fornecedor", async () => {
    cadastrarFornecedor.mockResolvedValue({ ok: true, dados: { papel: "fornecedor" } });
    render(<FormCadastro />);
    digitar("E-mail", "contato@nova.test");
    digitar("Senha", "senhalonga");
    digitar("Razão social", "Nova Ltda");
    digitar("CNPJ", "11.444.777/0001-61");
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/fornecedor"));
    expect(cadastrarFornecedor).toHaveBeenCalledWith({
      email: "contato@nova.test",
      senha: "senhalonga",
      razaoSocial: "Nova Ltda",
      cnpj: "11.444.777/0001-61",
    });
  });
});

describe("CampoSenha (olho)", () => {
  it("alterna entre mostrar e ocultar a senha", () => {
    render(<FormLogin acessos={[]} />);
    const senha = screen.getByLabelText("Senha");
    expect(senha).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(senha).toHaveAttribute("type", "text");
    const olho = screen.getByRole("button", { name: "Ocultar senha" });
    expect(olho).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(olho);
    expect(senha).toHaveAttribute("type", "password");
  });
  it("o cadastro também tem o olho", () => {
    render(<FormCadastro />);
    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "text");
  });
});

describe("Perfis de demonstração no login", () => {
  const acessos = [
    { id: "u-1", rotulo: "Comprador: Rafael Lima", papel: "comprador" as const },
    { id: "u-2", rotulo: "Compliance: Marina Souza", papel: "compliance" as const },
    { id: "u-3", rotulo: "Fornecedor: Alfa Parafusos", papel: "fornecedor" as const },
    { id: "u-4", rotulo: "Fornecedor: Beta Fixadores", papel: "fornecedor" as const },
  ];
  const abrir = () => fireEvent.click(screen.getByRole("button", { name: "Entrar com um perfil de demonstração" }));

  it("um único botão abre os perfis, com um só fornecedor", () => {
    render(<FormLogin acessos={acessos} />);
    expect(screen.queryByRole("button", { name: /Marina Souza/ })).toBeNull();
    abrir();
    const lista = screen.getByRole("list", { name: "Perfis de demonstração" });
    expect(within(lista).getAllByRole("button").map((b) => b.textContent)).toEqual([
      expect.stringContaining("Rafael Lima"),
      expect.stringContaining("Alfa Parafusos"),
      expect.stringContaining("Marina Souza"),
    ]);
  });
  it("escolher um perfil preenche os campos só na aparência e Entrar usa entrarComoDemo", async () => {
    entrarComoDemo.mockResolvedValue({ ok: true, dados: { papel: "compliance" } });
    render(<FormLogin acessos={acessos} />);
    abrir();
    fireEvent.click(screen.getByRole("button", { name: /Marina Souza/ }));
    const email = screen.getByLabelText("E-mail demonstrativo");
    const senha = screen.getByLabelText("Senha");
    expect(email).toHaveValue("marina.souza@example.com");
    expect(email).toHaveAttribute("readonly");
    expect(senha).toHaveValue("••••••••");
    expect(senha).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Mostrar senha" })).toBeDisabled();
    // Explica por que o olho fica desligado: a senha de demonstração nunca chega ao navegador.
    expect(senha).toHaveAccessibleDescription(/fica no servidor e não é exibida/);
    expect(screen.getByText(/Acesso de demonstração/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/compliance"));
    expect(entrarComoDemo).toHaveBeenCalledWith("u-2");
    expect(entrar).not.toHaveBeenCalled();
  });
  it("Usar outro e-mail volta ao login normal", () => {
    render(<FormLogin acessos={acessos} />);
    abrir();
    fireEvent.click(screen.getByRole("button", { name: /Rafael Lima/ }));
    fireEvent.click(screen.getByRole("button", { name: "Usar outro e-mail" }));
    const email = screen.getByLabelText("E-mail");
    expect(email).toHaveValue("");
    expect(email).not.toHaveAttribute("readonly");
    expect(screen.getByLabelText("Senha")).toHaveValue("");
  });
  it("o botão de demonstração some quando listarAcessosDemo devolve [] (critério da F2)", () => {
    render(<FormLogin acessos={[]} />);
    expect(screen.queryByRole("button", { name: "Entrar com um perfil de demonstração" })).toBeNull();
  });
  it("mostra o erro geral da entrada de demonstração", async () => {
    entrarComoDemo.mockResolvedValue({ ok: false, erros: { geral: "Acesso de demonstração indisponível" } });
    render(<FormLogin acessos={acessos} />);
    abrir();
    fireEvent.click(screen.getByRole("button", { name: /Rafael Lima/ }));
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Acesso de demonstração indisponível");
    expect(push).not.toHaveBeenCalled();
  });
});
