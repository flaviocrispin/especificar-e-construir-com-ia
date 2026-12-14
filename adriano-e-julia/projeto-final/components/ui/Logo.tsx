import Link from "next/link";

/** Marca do Bid Shield: um escudo laranja com a dobra de um envelope lacrado. */
export function MarcaEscudo({ tamanho = 30, clara = false }: { tamanho?: number; clara?: boolean }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2 28 6.5V15c0 7.2-5 12.4-12 15C9 27.4 4 22.2 4 15V6.5Z" fill={clara ? "#fff" : "#F26B1D"} />
      <path d="M9.5 12.5 16 17l6.5-4.5" fill="none" stroke={clara ? "#C2410C" : "#fff"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="17.4" r="2.6" fill={clara ? "#C2410C" : "#1B140F"} />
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
