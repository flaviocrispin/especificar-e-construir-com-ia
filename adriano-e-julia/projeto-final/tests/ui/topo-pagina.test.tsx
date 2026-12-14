// Cabeçalho das áreas: mostra o alcance do papel (o que a pessoa vê), só como informação.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { ALCANCE_PAPEL } from "@/lib/ui/perfisDemo";

afterEach(cleanup);

describe("TopoPagina", () => {
  it("mostra o alcance do papel quando informado", () => {
    render(<TopoPagina area="Área de compliance" titulo="Alertas" alcance={ALCANCE_PAPEL.compliance} />);
    expect(screen.getByText("Vê todas as categorias")).toBeInTheDocument();
  });
  it("os textos de alcance de cada papel", () => {
    expect(ALCANCE_PAPEL).toEqual({
      comprador: "Vê só as cotações que criou",
      fornecedor: "Vê só os convites recebidos",
      compliance: "Vê todas as categorias",
    });
  });
});
