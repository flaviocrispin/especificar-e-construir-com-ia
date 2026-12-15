import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  eyebrow: string;
  titulo: string;
  children: ReactNode;
  acao?: { href: string; rotulo: string };
};

/** Orientação de entrada da área: explicita o próximo passo sem criar dados ou regras novas. */
export function OrientacaoPapel({ eyebrow, titulo, children, acao }: Props) {
  return (
    <section className="orientacao" aria-labelledby="orientacao-titulo">
      <div className="orientacao-sinal" aria-hidden="true">
        <span>→</span>
      </div>
      <div className="orientacao-corpo">
        <p className="sobretitulo">{eyebrow}</p>
        <h2 id="orientacao-titulo">{titulo}</h2>
        <p>{children}</p>
      </div>
      {acao && (
        <Link className="btn btn-s orientacao-acao" href={acao.href}>
          {acao.rotulo}
        </Link>
      )}
    </section>
  );
}
