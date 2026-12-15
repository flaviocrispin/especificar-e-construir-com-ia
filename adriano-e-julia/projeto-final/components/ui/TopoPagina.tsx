import type { ReactNode } from "react";

/** Cabeçalho de página: sobretítulo da área, título forte, descrição e ação principal à direita. */
export function TopoPagina({
  area,
  titulo,
  children,
  acao,
  alcance,
}: {
  area: string;
  titulo: string;
  children?: ReactNode;
  acao?: ReactNode;
  /** O que o papel enxerga; só informação (o controle de acesso é do proxy.ts e da RLS). */
  alcance?: string;
}) {
  return (
    <div className="topo-pagina">
      <div className="topo-pagina-conteudo pilha" style={{ gap: 10, maxWidth: 760 }}>
        <p className="sobretitulo">{area}</p>
        <h1 className="titulo">{titulo}</h1>
        {children && <p className="meta">{children}</p>}
        {alcance && (
          <p className="alcance" style={{ margin: 0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            {alcance}
          </p>
        )}
      </div>
      {acao && <div className="topo-pagina-acao">{acao}</div>}
    </div>
  );
}
