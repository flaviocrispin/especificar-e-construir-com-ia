import type { StatusAlerta, StatusCotacao } from "@/lib/servidor/acoes/tipos";

const COTACAO: Record<StatusCotacao, { rotulo: string; classe: string }> = {
  aberta: { rotulo: "Aberta", classe: "st-aberta" },
  encerrada: { rotulo: "Encerrada", classe: "st-encerrada" },
};

export const ROTULO_ALERTA: Record<StatusAlerta, string> = {
  novo: "Novo",
  em_analise: "Em análise",
  descartado: "Descartado",
  procedente: "Procedente",
};
const CLASSE_ALERTA: Record<StatusAlerta, string> = {
  novo: "st-novo",
  em_analise: "st-analise",
  descartado: "st-descartado",
  procedente: "st-procedente",
};

export function SeloCotacao({ status, semPropostas = false }: { status: StatusCotacao; semPropostas?: boolean }) {
  if (status === "encerrada" && semPropostas) return <span className="status st-sem">Encerrada sem propostas</span>;
  const s = COTACAO[status];
  return <span className={`status ${s.classe}`}>{s.rotulo}</span>;
}

export function SeloAlerta({ status }: { status: StatusAlerta }) {
  return <span className={`status ${CLASSE_ALERTA[status]}`}>{ROTULO_ALERTA[status]}</span>;
}
