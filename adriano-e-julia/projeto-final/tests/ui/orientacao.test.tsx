import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrientacaoPapel } from "@/components/ui/OrientacaoPapel";

describe("OrientacaoPapel", () => {
  it("explica o próximo passo e oferece a ação contextual", () => {
    render(
      <OrientacaoPapel eyebrow="Seu próximo passo" titulo="Crie uma cotação" acao={{ href: "/comprador/nova", rotulo: "Criar cotação" }}>
        Defina itens e prazo.
      </OrientacaoPapel>,
    );

    expect(screen.getByRole("region", { name: "Crie uma cotação" })).toHaveTextContent("Defina itens e prazo.");
    expect(screen.getByRole("link", { name: "Criar cotação" })).toHaveAttribute("href", "/comprador/nova");
  });
});
