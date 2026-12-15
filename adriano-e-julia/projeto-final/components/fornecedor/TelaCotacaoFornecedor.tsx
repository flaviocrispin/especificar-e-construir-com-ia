import type { CotacaoDoFornecedor } from "@/lib/servidor/acoes/tipos";
import { formatarDataHora } from "@/lib/ui/formatar";
import { SeloCotacao } from "@/components/ui/Selo";
import { EtapasCotacao } from "@/components/ui/EtapasCotacao";
import { FormProposta } from "./FormProposta";
import { ResultadoFornecedor } from "./ResultadoFornecedor";

/** Aberta: formulário da proposta (F5). Encerrada: sem formulário, só o resultado (F6). */
export function TelaCotacaoFornecedor({ cotacaoId, cotacao: c }: { cotacaoId: string; cotacao: CotacaoDoFornecedor }) {
  return (
    <div className="pilha" style={{ gap: 24 }}>
      <div className="pilha" style={{ gap: 8 }}>
        <p className="sobretitulo">Convite para cotação</p>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
          <h1 className="titulo">{c.titulo}</h1>
          <SeloCotacao status={c.status} />
        </div>
        <p className="meta">
          Prazo: {formatarDataHora(c.prazo)} (Brasília).{" "}
          {c.status === "aberta" ? "Até lá, você pode alterar a proposta quantas vezes quiser." : "As propostas foram abertas."}
        </p>
      </div>
      <EtapasCotacao status={c.status} />
      {c.status === "aberta" ? <FormProposta cotacaoId={cotacaoId} cotacao={c} /> : <ResultadoFornecedor cotacao={c} />}
    </div>
  );
}
