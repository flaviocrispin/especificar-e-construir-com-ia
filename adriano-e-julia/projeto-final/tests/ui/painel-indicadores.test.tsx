import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PainelIndicadores } from "@/components/ui/PainelIndicadores";

describe("PainelIndicadores", () => {
  it("organiza a visão geral em indicadores legíveis", () => {
    render(
      <PainelIndicadores
        titulo="O que precisa da sua atenção"
        descricao="Acompanhe o ciclo."
        indicadores={[{ rotulo: "Em andamento", valor: 2, detalhe: "aguardando o prazo", destaque: true }]}
      />,
    );

    expect(screen.getByRole("region", { name: "O que precisa da sua atenção" })).toHaveTextContent("2");
    expect(screen.getByText("aguardando o prazo")).toBeInTheDocument();
  });
});
