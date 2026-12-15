import type { AcessoDemo, Papel } from "@/lib/servidor/acoes/tipos";

const ORDEM: Papel[] = ["comprador", "fornecedor", "compliance"];

/**
 * Atalhos de demonstração mostrados na tela: comprador, um único fornecedor (o primeiro da lista) e compliance.
 * Os demais fornecedores continuam no cenário e nas cotações; só não viram atalho. Isto não é controle de acesso.
 */
export function perfisParaTroca(acessos: AcessoDemo[]): AcessoDemo[] {
  const fornecedor = acessos.find((a) => a.papel === "fornecedor");
  return acessos
    .filter((a) => a.papel !== "fornecedor" || a === fornecedor)
    .sort((a, b) => ORDEM.indexOf(a.papel) - ORDEM.indexOf(b.papel));
}

/** "Compliance: Marina Souza" → "Marina Souza". */
export function nomeDoRotulo(rotulo: string): string {
  const i = rotulo.indexOf(": ");
  return i >= 0 ? rotulo.slice(i + 2) : rotulo;
}

/** E-mail fictício exibido apenas como identificação visual do perfil demonstrativo. */
export function emailVisualDemo(rotulo: string): string {
  const slug = nomeDoRotulo(rotulo)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "");
  return `${slug || "perfil.demo"}@example.com`;
}

/** "Rafael Lima" → "RL". */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return partes.length ? partes.map((p) => p[0].toUpperCase()).join("") : "?";
}

export const ROTULO_PAPEL: Record<Papel, string> = { comprador: "Comprador", fornecedor: "Fornecedor", compliance: "Compliance" };

/** O que cada papel enxerga (informativo; quem garante é a RLS do banco). */
export const ALCANCE_PAPEL: Record<Papel, string> = {
  comprador: "Vê só as cotações que criou",
  fornecedor: "Vê só os convites recebidos",
  compliance: "Vê todas as categorias",
};
