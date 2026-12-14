"use client";

import { useState, type ComponentProps } from "react";
import { Campo } from "@/components/ui/Campo";

type Props = Omit<ComponentProps<typeof Campo>, "type" | "acessorio"> & {
  /** Desliga o olho (por exemplo, quando o campo só mostra pontos de um perfil de demonstração). */
  semOlho?: boolean;
};

/** Campo de senha com o botão de olho para mostrar ou ocultar o que foi digitado. */
export function CampoSenha({ semOlho = false, ...props }: Props) {
  const [visivel, setVisivel] = useState(false);
  const mostrando = visivel && !semOlho;
  return (
    <Campo
      {...props}
      type={mostrando ? "text" : "password"}
      acessorio={
        <button
          type="button"
          className="senha-olho"
          aria-label={mostrando ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={mostrando}
          aria-controls={props.id}
          disabled={semOlho}
          onClick={() => setVisivel((v) => !v)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="3" />
            {!mostrando && <path d="m4 20 16-16" />}
          </svg>
        </button>
      }
    />
  );
}
