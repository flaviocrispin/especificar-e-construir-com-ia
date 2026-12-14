"use client";

import { useEffect, useRef } from "react";

/**
 * Depois de um erro, leva o foco ao primeiro campo inválido do formulário (ou ao aviso de erro),
 * para que quem navega pelo teclado ou por leitor de tela não precise procurar onde corrigir.
 */
export function useFocoNoErro(erros: Record<string, string>, geral?: string | null, ocupado = false) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Enquanto salva, os campos podem estar desabilitados e não recebem foco: espera terminar.
    if (ocupado || (Object.keys(erros).length === 0 && !geral)) return;
    const alvo = ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? ref.current?.querySelector<HTMLElement>('[role="alert"]');
    if (!alvo) return;
    if (!alvo.matches("input, select, textarea, button")) alvo.tabIndex = -1;
    alvo.focus();
  }, [erros, geral, ocupado]);
  return ref;
}
