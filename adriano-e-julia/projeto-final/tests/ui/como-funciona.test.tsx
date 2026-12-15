import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ComoFunciona } from "@/components/ui/ComoFunciona";

it("explica o fluxo, o vencedor, as regras e a triagem, em linguagem neutra", () => {
  render(<ComoFunciona />);
  fireEvent.click(screen.getByText("Como funciona a disputa"));
  for (const t of ["Convite", "Proposta lacrada", "Encerramento", "Análise"]) expect(screen.getByRole("heading", { name: t })).toBeInTheDocument();
  expect(screen.getByText(/menor total/)).toBeInTheDocument();
  for (const r of ["R1", "R2", "R3"]) expect(screen.getByText(new RegExp(`^${r}`))).toBeInTheDocument();
  expect(screen.getByText(/Procedente/)).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/cartel|fraude|culpad|comprovad/i);
});
