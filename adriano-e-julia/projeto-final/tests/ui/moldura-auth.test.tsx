import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { MolduraAuth } from "@/components/auth/MolduraAuth";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: { children: ReactNode; href: string }) => <a href={href} {...props}>{children}</a>,
}));

vi.mock("@/components/ui/Logo", () => ({
  Logotipo: ({ href }: { href: string }) => <a href={href}>Bid Shield</a>,
}));

describe("MolduraAuth", () => {
  it("explica os princípios do produto junto ao acesso", () => {
    render(<MolduraAuth titulo="Entrar" descricao="Acesse sua área." ><button>Continuar</button></MolduraAuth>);

    expect(screen.getByText("Propostas lacradas")).toBeInTheDocument();
    expect(screen.getByText("Decisões rastreáveis")).toBeInTheDocument();
    expect(screen.getByText("Papéis bem separados")).toBeInTheDocument();
  });
});
