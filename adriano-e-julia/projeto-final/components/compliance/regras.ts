import type { Regra } from "@/lib/servidor/acoes/tipos";

/** Nomes das regras em linguagem neutra (PRD): descrevem um padrão, nunca uma conclusão. */
export const NOME_REGRA: Record<Regra, string> = {
  R1: "Proposta de cobertura",
  R2: "Rodízio de vencedores",
  R3: "Preços próximos demais",
};
