"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

/** Pausa enquanto a pessoa interage: campo em foco, menu aberto ou aba escondida. */
function ocupado(): boolean {
  if (document.visibilityState === "hidden") return true;
  const ativo = document.activeElement;
  if (ativo && ativo.matches("input, textarea, select, [contenteditable='true']")) return true;
  return document.querySelector("[aria-expanded='true']") !== null;
}

/**
 * Relê os dados da página de tempos em tempos com router.refresh(). O refresh preserva o estado dos
 * componentes de cliente, e a releitura é pulada enquanto alguém digita. Não há canal em tempo real
 * no contrato; cada releitura também pode disparar o encerramento de uma cotação vencida.
 */
export function AtualizacaoAutomatica({ segundos = 30 }: { segundos?: number }) {
  const router = useRouter();
  const [hora, setHora] = useState<string | null>(null);

  const atualizar = useCallback(() => {
    router.refresh();
    setHora(new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date()));
  }, [router]);

  useEffect(() => {
    const id = setInterval(() => {
      if (!ocupado()) atualizar();
    }, segundos * 1000);
    return () => clearInterval(id);
  }, [segundos, atualizar]);

  return (
    <p className="atualizacao meta" aria-live="polite">
      <span className="ponto-vivo" aria-hidden="true" />
      {hora ? `Atualizado às ${hora}.` : `Atualiza sozinho a cada ${segundos} s.`}
      <button type="button" className="btn-link" onClick={atualizar}>
        Atualizar agora
      </button>
    </p>
  );
}
