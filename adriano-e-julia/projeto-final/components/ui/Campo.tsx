import type { ComponentProps, ReactNode } from "react";

type Props = Omit<ComponentProps<"input">, "id"> & {
  id: string;
  rotulo: ReactNode;
  /** Mensagem de erros[campo] devolvida pela ação, exibida sob o campo. */
  erro?: string;
  ajuda?: ReactNode;
  /** Botão dentro do campo, à direita (por exemplo, o olho da senha). */
  acessorio?: ReactNode;
};

/** Campo com rótulo, ajuda e erro ligados por aria-describedby, para leitores de tela. */
export function Campo({ id, rotulo, erro, ajuda, acessorio, className, ...resto }: Props) {
  const ids = [ajuda ? `${id}-ajuda` : null, erro ? `${id}-erro` : null].filter(Boolean).join(" ") || undefined;
  const entrada = (
    <input
      id={id}
      className={`inp ${className ?? ""}`.trim()}
      aria-invalid={erro ? true : undefined}
      aria-describedby={ids}
      {...resto}
    />
  );
  return (
    <div>
      <label className="rotulo" htmlFor={id}>
        {rotulo}
      </label>
      {acessorio ? (
        <div className="senha">
          {entrada}
          {acessorio}
        </div>
      ) : (
        entrada
      )}
      {erro && (
        <p id={`${id}-erro`} className="erro-campo">
          {erro}
        </p>
      )}
      {ajuda && (
        <p id={`${id}-ajuda`} className="ajuda">
          {ajuda}
        </p>
      )}
    </div>
  );
}
