/** Fallback de carregamento dos <Suspense>: também cobre a espera do motor no encerramento. */
export function Esqueleto({ linhas = 4, rotulo = "Carregando…" }: { linhas?: number; rotulo?: string }) {
  return (
    <div className="folha folha-pad esqueleto" role="status" aria-live="polite">
      <span className="so-leitor">{rotulo}</span>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="esqueleto-linha" style={{ width: `${92 - ((i * 17) % 40)}%` }} aria-hidden="true" />
      ))}
    </div>
  );
}
