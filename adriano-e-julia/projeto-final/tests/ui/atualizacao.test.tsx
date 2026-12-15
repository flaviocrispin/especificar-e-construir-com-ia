// Atualização automática: relê a página sem apagar o que a pessoa está digitando.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
import { AtualizacaoAutomatica } from "@/components/ui/AtualizacaoAutomatica";

beforeEach(() => {
  vi.useFakeTimers();
  refresh.mockReset();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("relê a página a cada intervalo e mostra a hora da última atualização", () => {
  render(<AtualizacaoAutomatica segundos={30} />);
  expect(screen.getByText(/Atualiza sozinho a cada 30 s/)).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(30_000));
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(screen.getByText(/Atualizado às \d{2}:\d{2}/)).toBeInTheDocument();
});

it("não relê enquanto um campo está em foco, para não atrapalhar quem digita", () => {
  render(
    <>
      <input aria-label="busca" />
      <AtualizacaoAutomatica segundos={30} />
    </>,
  );
  screen.getByLabelText("busca").focus();
  act(() => vi.advanceTimersByTime(30_000));
  expect(refresh).not.toHaveBeenCalled();
});

it("Atualizar agora relê na hora", () => {
  render(<AtualizacaoAutomatica segundos={30} />);
  fireEvent.click(screen.getByRole("button", { name: "Atualizar agora" }));
  expect(refresh).toHaveBeenCalledTimes(1);
});
