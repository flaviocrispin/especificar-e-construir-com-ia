import Link from "next/link";
import type { AlertaResumo } from "@/lib/servidor/acoes/tipos";
import { formatarDataHora } from "@/lib/ui/formatar";
import { SeloAlerta } from "@/components/ui/Selo";
import { Vazio } from "@/components/ui/Vazio";
import { NOME_REGRA } from "./regras";

/** H14: fila de alertas. Cada alerta é um indício para triagem, não uma conclusão. */
export function TabelaAlertas({ alertas }: { alertas: AlertaResumo[] }) {
  if (alertas.length === 0) {
    return <Vazio titulo="Nenhum alerta com esses filtros.">Troque o status ou a regra para ver outros alertas.</Vazio>;
  }
  return (
    <div className="folha rolagem">
      <table className="tbl">
        <caption className="so-leitor">Fila de alertas para análise de compliance</caption>
        <thead>
          <tr>
            <th scope="col">Regra</th>
            <th scope="col">Categoria</th>
            <th scope="col">Fornecedores</th>
            <th scope="col">Cotações</th>
            <th scope="col">Gerado em</th>
            <th scope="col">Status</th>
            <th scope="col">
              <span className="so-leitor">Ação</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {alertas.map((a) => (
            <tr key={a.id}>
              <td>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="regra">{a.regra}</span>
                  <span>{NOME_REGRA[a.regra]}</span>
                </div>
              </td>
              <td>{a.categoria}</td>
              <td>{a.fornecedores.map((f) => f.razaoSocial).join(", ")}</td>
              <td className="num">{a.cotacoes.length}</td>
              <td className="num">{formatarDataHora(a.criadoEm)}</td>
              <td>
                <SeloAlerta status={a.status} />
              </td>
              <td className="dir">
                <Link href={`/compliance/alertas/${a.id}`} className={a.status === "novo" ? "btn btn-p" : "btn btn-s"} aria-label={`Analisar ${NOME_REGRA[a.regra]} em ${a.categoria}`}>
                  Analisar
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
