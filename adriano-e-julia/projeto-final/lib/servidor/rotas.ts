/** Regra do proxy.ts (H2): quem pode abrir cada área do app. A decisão é pura, para ser testada sem servidor. */
import type { Papel } from "./acoes/tipos";

const AREAS: Papel[] = ["comprador", "fornecedor", "compliance"];

export type Decisao = { tipo: "seguir" } | { tipo: "redirecionar"; para: string };

/** Área protegida da rota (/comprador, /fornecedor ou /compliance e o que vem abaixo), ou null se for pública. */
export function areaDaRota(caminho: string): Papel | null {
  return AREAS.find((area) => caminho === `/${area}` || caminho.startsWith(`/${area}/`)) ?? null;
}

export function decidirAcesso(caminho: string, papel: Papel | null): Decisao {
  const area = areaDaRota(caminho);
  if (!area) return { tipo: "seguir" };
  if (!papel) return { tipo: "redirecionar", para: "/login" };
  if (papel !== area) return { tipo: "redirecionar", para: `/${papel}` };
  return { tipo: "seguir" };
}
