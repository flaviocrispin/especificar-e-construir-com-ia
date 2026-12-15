import type { StatusCotacao } from "@/lib/servidor/acoes/tipos";

const ETAPAS = ["Convite", "Propostas lacradas", "Abertura", "Resultado"];

/** Explica o ciclo da cotação sem criar estados além dos retornados pelo servidor. */
export function EtapasCotacao({ status }: { status: StatusCotacao }) {
  const atual = status === "aberta" ? 1 : 3;
  return (
    <nav className="etapas-cotacao" aria-label="Etapas da cotação">
      <ol>
        {ETAPAS.map((etapa, indice) => {
          const concluida = indice < atual;
          const ativa = indice === atual;
          return (
            <li key={etapa} className={ativa ? "etapa-atual" : concluida ? "etapa-concluida" : undefined}>
              <span aria-hidden="true">{concluida ? "✓" : indice + 1}</span>
              <strong>{etapa}</strong>
            </li>
          );
        })}
      </ol>
      <p>{status === "aberta" ? "As propostas continuam protegidas até o prazo." : "A cotação foi encerrada e o resultado pode ser consultado."}</p>
    </nav>
  );
}
