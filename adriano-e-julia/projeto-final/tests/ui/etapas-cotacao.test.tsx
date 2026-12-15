import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EtapasCotacao } from "@/components/ui/EtapasCotacao";

describe("EtapasCotacao", () => {
  it("marca propostas lacradas enquanto a cotação está aberta", () => {
    render(<EtapasCotacao status="aberta" />);
    expect(screen.getByRole("navigation", { name: "Etapas da cotação" })).toHaveTextContent("As propostas continuam protegidas até o prazo.");
    expect(screen.getByText("Propostas lacradas").parentElement).toHaveClass("etapa-atual");
  });

  it("marca o resultado ao encerrar", () => {
    render(<EtapasCotacao status="encerrada" />);
    const etapaResultado = screen.getAllByRole("navigation")[1].querySelector("li:last-child");
    expect(etapaResultado).toHaveClass("etapa-atual");
    expect(screen.getByText("A cotação foi encerrada e o resultado pode ser consultado.")).toBeInTheDocument();
  });
});
