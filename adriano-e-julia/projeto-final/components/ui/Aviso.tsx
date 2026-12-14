import type { ReactNode } from "react";

type Tipo = "erro" | "ok" | "atencao";

function Icone({ tipo }: { tipo: Tipo }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      {tipo === "ok" ? (
        <path d="M5 12l5 5 9-10" />
      ) : (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v6M12 16.5v.5" />
        </>
      )}
    </svg>
  );
}

/** Aviso de página ou formulário. Erro usa role="alert"; os demais, role="status". */
export function Aviso({ tipo, children }: { tipo: Tipo; children: ReactNode }) {
  return (
    <div className={`aviso aviso-${tipo}`} role={tipo === "erro" ? "alert" : "status"}>
      <Icone tipo={tipo} />
      <div>{children}</div>
    </div>
  );
}
