import type { ReactNode } from "react";

/** Botão principal de formulário com estado de envio: fica desativado e mostra o texto de espera. */
export function BotaoEnviar({
  pendente,
  children,
  textoPendente = "Enviando…",
  disabled = false,
  variante = "p",
}: {
  pendente: boolean;
  children: ReactNode;
  textoPendente?: string;
  disabled?: boolean;
  variante?: "p" | "s";
}) {
  return (
    <button type="submit" className={`btn btn-${variante}`} disabled={pendente || disabled} aria-busy={pendente}>
      {pendente ? (
        <>
          <span className="girando" aria-hidden="true" />
          {textoPendente}
        </>
      ) : (
        children
      )}
    </button>
  );
}
