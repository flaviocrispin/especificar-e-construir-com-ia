import Link from "next/link";
import type { ReactNode } from "react";
import { Logotipo } from "@/components/ui/Logo";

const PASSOS = [
  "O comprador convida os fornecedores de uma categoria.",
  "Cada fornecedor envia a proposta. Ninguém vê valores antes do prazo.",
  "No prazo, as propostas abrem e o histórico da categoria é analisado.",
];

/** Moldura do login e do cadastro: painel da marca à esquerda (some no celular) e o formulário à direita. */
export function MolduraAuth({ titulo, descricao, children }: { titulo: string; descricao: ReactNode; children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-marca" aria-label="Sobre o Bid Shield">
        <Logotipo href="/" clara />
        <div>
          <p className="auth-frase">
            Cotação fechada. Proposta lacrada até o prazo.
          </p>
          <ol>
            {PASSOS.map((p, i) => (
              <li key={p}>
                <span aria-hidden="true">{i + 1}</span>
                <span>{p}</span>
              </li>
            ))}
          </ol>
        </div>
        <Link href="/" className="auth-voltar">
          ← Conhecer o Bid Shield
        </Link>
      </aside>
      <main className="auth-corpo">
        <div className="auth-caixa">
          <Logotipo href="/" />
          <div className="pilha" style={{ gap: 8 }}>
            <h1 className="auth-titulo">{titulo}</h1>
            <p className="meta">{descricao}</p>
          </div>
          {children}
          <ul className="auth-principios" aria-label="Princípios do Bid Shield">
            <li><span aria-hidden="true">◈</span><span><strong>Propostas lacradas</strong><small>Valores protegidos até o prazo.</small></span></li>
            <li><span aria-hidden="true">✓</span><span><strong>Decisões rastreáveis</strong><small>Resultados e triagens ficam registrados.</small></span></li>
            <li><span aria-hidden="true">⌁</span><span><strong>Papéis bem separados</strong><small>Cada pessoa acessa apenas sua jornada.</small></span></li>
          </ul>
        </div>
      </main>
    </div>
  );
}
