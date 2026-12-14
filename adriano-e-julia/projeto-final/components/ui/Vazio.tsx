import type { ReactNode } from "react";

/** Estado vazio: ícone, título, explicação e, quando houver, o próximo passo. */
export function Vazio({ titulo, children, acao }: { titulo: string; children?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="folha vazio listras">
      <span className="vazio-icone" aria-hidden="true">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m3.5 6.5 8.5 6 8.5-6" />
        </svg>
      </span>
      <strong>{titulo}</strong>
      {children && <p className="meta" style={{ maxWidth: 440 }}>{children}</p>}
      {acao}
    </div>
  );
}
