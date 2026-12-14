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

/** Filtros da fila pela URL: dá para compartilhar e voltar com o navegador. */
export function FiltrosAlertas({ filtro }: { filtro: FiltroAlertas }) {
  return (
    <div className="folha folha-pad" style={{ display: "flex", flexWrap: "wrap", gap: "16px 32px" }}>
      <div className="pilha" style={{ gap: 8 }}>
        <span className="rotulo" style={{ margin: 0 }} id="filtro-status">
          Status
        </span>
        <div className="chips" role="group" aria-labelledby="filtro-status">
          {STATUS.map((s) => (
            <Link key={s ?? "todos"} className="chip" href={url({ ...filtro, status: s })} aria-current={filtro.status === s ? "true" : undefined}>
              {s ? ROTULO_ALERTA[s] : "Todos"}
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
