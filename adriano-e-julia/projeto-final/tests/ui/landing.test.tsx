// Landing page pública: apresenta o propósito, o fluxo, os perfis e as regras, e leva ao login.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ConteudoLanding } from "@/components/landing/ConteudoLanding";

afterEach(cleanup);

describe("ConteudoLanding", () => {
  it("tem as seções principais, com âncoras para a navegação por scroll", () => {
    const { container } = render(<ConteudoLanding />);
    for (const id of ["como-funciona", "perfis", "analise", "sigilo"]) {
      expect(container.querySelector(`section#${id}`)).not.toBeNull();
    }
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Conhecer o fluxo" })).toHaveAttribute("href", "#como-funciona");
  });
  it("apresenta a proposta de valor com a frase aprovada", () => {
    render(<ConteudoLanding />);
    expect(
      screen.getByText(
        "Gerencie cotações de ponta a ponta, identifique padrões suspeitos entre fornecedores e fortaleça a integridade dos processos de compras.",
      ),
    ).toBeInTheDocument();
  });
  it("leva ao login pelas chamadas para ação", () => {
    render(<ConteudoLanding />);
    const links = screen.getAllByRole("link", { name: /Entrar|Acessar/ });
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) expect(l).toHaveAttribute("href", "/login");
  });
  it("apresenta os três perfis e as três regras", () => {
    render(<ConteudoLanding />);
    const perfis = screen.getByRole("region", { name: /Um lugar para cada papel/ });
    for (const p of ["Comprador", "Fornecedor", "Compliance"]) expect(within(perfis).getByRole("heading", { name: p })).toBeInTheDocument();
    const analise = screen.getByRole("region", { name: /Três padrões/ });
    for (const r of ["R1", "R2", "R3"]) expect(within(analise).getByText(r)).toBeInTheDocument();
  });
  it("usa linguagem neutra sobre os alertas", () => {
    const { container } = render(<ConteudoLanding />);
    expect(container.textContent).not.toMatch(/cartel|fraude|culpad/i);
    expect(container.textContent).toMatch(/indício/i);
  });
});
