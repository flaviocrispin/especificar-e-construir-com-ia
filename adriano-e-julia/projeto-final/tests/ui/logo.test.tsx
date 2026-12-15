import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Logotipo, MarcaEscudo } from "@/components/ui/Logo";

it("a marca é decorativa: escudo, três propostas e o lacre do vencedor", () => {
  const { container } = render(<MarcaEscudo />);
  const svg = container.querySelector("svg")!;
  expect(svg).toHaveAttribute("aria-hidden", "true");
  expect(svg.querySelectorAll("g path")).toHaveLength(3);
  expect(svg.querySelector("circle")).not.toBeNull();
});

it("o logotipo é um link com nome acessível", () => {
  render(<Logotipo href="/comprador" rotulo="Bid Shield, minha área" />);
  expect(screen.getByRole("link", { name: "Bid Shield, minha área" })).toHaveAttribute("href", "/comprador");
});
