import Link from "next/link";

/**
 * Marca do Bid Shield: um escudo com três propostas comparadas.
 * A barra mais curta (o menor total) recebe o lacre escuro, que marca o vencedor.
 */
export const ESCUDO = "M16 2.5 27 6c.6.2 1 .8 1 1.4V15c0 7-5 12-12 14.8C9 27 4 22 4 15V7.4c0-.6.4-1.2 1-1.4Z";

export function MarcaEscudo({ tamanho = 30, clara = false }: { tamanho?: number; clara?: boolean }) {
  const barra = clara ? "#C2410C" : "#fff";
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true" className="marca">
      <path d={ESCUDO} fill={clara ? "#fff" : "#F26B1D"} />
      <g stroke={barra} strokeWidth="2.6" strokeLinecap="round">
        <path d="M10.5 11.5h11" />
        <path d="M10.5 16h5.5" />
        <path d="M10.5 20.5h8.5" />
      </g>
      <circle cx="20.4" cy="16" r="2.4" fill="#1B140F" />
    </svg>
  );
}

/** Logotipo completo, com link. */
export function Logotipo({ href, clara = false, rotulo = "Bid Shield, página inicial" }: { href: string; clara?: boolean; rotulo?: string }) {
  return (
    <Link href={href} className="logo" aria-label={rotulo}>
      <MarcaEscudo clara={clara} />
      <span>
        Bid<em>Shield</em>
      </span>
    </Link>
  );
}
