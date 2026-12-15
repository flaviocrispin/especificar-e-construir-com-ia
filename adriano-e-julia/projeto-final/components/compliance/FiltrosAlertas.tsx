import Link from "next/link";
import type { FiltroAlertas, Regra, StatusAlerta } from "@/lib/servidor/acoes/tipos";
import { ROTULO_ALERTA } from "@/components/ui/Selo";

const STATUS: (StatusAlerta | undefined)[] = [undefined, "novo", "em_analise", "procedente", "descartado"];
const REGRAS: (Regra | undefined)[] = [undefined, "R1", "R2", "R3"];

function url(filtro: FiltroAlertas): string {
  const q = new URLSearchParams();
  if (filtro.status) q.set("status", filtro.status);
  if (filtro.regra) q.set("regra", filtro.regra);
  const s = q.toString();
  return s ? `/compliance?${s}` : "/compliance";
}

const plural = (n: number) => (n === 1 ? "1 alerta" : `${n} alertas`);

/**
 * Filtros da fila pela URL: dá para compartilhar e voltar com o navegador. Com `contagens`
 * (alertas por status dentro da regra escolhida), cada aba de status mostra quantos há.
 */
export function FiltrosAlertas({ filtro, contagens }: { filtro: FiltroAlertas; contagens?: Record<StatusAlerta, number> }) {
  const total = contagens ? Object.values(contagens).reduce((a, b) => a + b, 0) : null;
  return (
    <div className="folha folha-pad" style={{ display: "flex", flexWrap: "wrap", gap: "16px 32px" }}>
      <div className="pilha" style={{ gap: 8 }}>
        <span className="rotulo" style={{ margin: 0 }} id="filtro-status">
          Status
        </span>
        <div className="chips" role="group" aria-labelledby="filtro-status">
          {STATUS.map((s) => (
            <Link
              key={s ?? "todos"}
              className={`chip${s ? ` chip-${s}` : ""}`}
              href={url({ ...filtro, status: s })}
              aria-current={filtro.status === s ? "true" : undefined}
              aria-label={contagens ? `${s ? ROTULO_ALERTA[s] : "Todos"}, ${plural(s ? contagens[s] : (total as number))}` : undefined}
            >
              {s ? ROTULO_ALERTA[s] : "Todos"}
              {contagens && <span className="chip-num">{s ? contagens[s] : total}</span>}
            </Link>
          ))}
        </div>
      </div>
      <div className="pilha" style={{ gap: 8 }}>
        <span className="rotulo" style={{ margin: 0 }} id="filtro-regra">
          Regra
        </span>
        <div className="chips" role="group" aria-labelledby="filtro-regra">
          {REGRAS.map((r) => (
            <Link key={r ?? "todas"} className="chip" href={url({ ...filtro, regra: r })} aria-current={filtro.regra === r ? "true" : undefined}>
              {r ?? "Todas"}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
