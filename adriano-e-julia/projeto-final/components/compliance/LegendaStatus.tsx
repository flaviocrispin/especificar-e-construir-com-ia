import type { StatusAlerta } from "@/lib/servidor/acoes/tipos";
import { SeloAlerta } from "@/components/ui/Selo";

/** Significado de cada status da triagem. Linguagem neutra: o alerta é um indício, não uma conclusão. */
export const SIGNIFICADO_STATUS: Record<StatusAlerta, string> = {
  novo: "Indício gerado pelo motor e ainda não analisado por ninguém.",
  em_analise: "Alguém do compliance está conferindo as evidências e as cotações envolvidas.",
  descartado: "A análise concluiu que o padrão tem explicação e não pede providência.",
  procedente: "A análise concluiu que o indício merece apuração interna. Não é uma conclusão sobre os fornecedores.",
};

const ORDEM: StatusAlerta[] = ["novo", "em_analise", "descartado", "procedente"];

export function LegendaStatus() {
  return (
    <details className="legenda folha folha-pad">
      <summary>O que significa cada status</summary>
      <dl className="legenda-lista">
        {ORDEM.map((s) => (
          <div key={s}>
            <dt>
              <SeloAlerta status={s} />
            </dt>
            <dd>{SIGNIFICADO_STATUS[s]}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
