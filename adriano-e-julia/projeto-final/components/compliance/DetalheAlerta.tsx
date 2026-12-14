import type { ReactNode } from "react";
import type { AlertaDetalhe } from "@/lib/servidor/acoes/tipos";
import { formatarCentavos, formatarDataHora } from "@/lib/ui/formatar";
import { ROTULO_ALERTA, SeloAlerta } from "@/components/ui/Selo";
import { Evidencias } from "./Evidencias";
import { NOME_REGRA } from "./regras";

/** H14 e H15: evidências, cotações envolvidas e histórico da triagem. `triagem` é o formulário (client). */
export function DetalheAlerta({ detalhe, triagem }: { detalhe: AlertaDetalhe; triagem?: ReactNode }) {
  const { alerta, evidencias, cotacoes, historico } = detalhe;
  return (
    <div className="pilha" style={{ gap: 24 }}>
      <div className="pilha" style={{ gap: 8 }}>
        <p className="sobretitulo">Alerta em {alerta.categoria}</p>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
          <span className="regra">{alerta.regra}</span>
          <h1 className="titulo">{NOME_REGRA[alerta.regra]}</h1>
          <SeloAlerta status={alerta.status} />
        </div>
        <p className="meta">
          {alerta.categoria}. Gerado em {formatarDataHora(alerta.criadoEm)}. Fornecedores: {alerta.fornecedores.map((f) => f.razaoSocial).join(", ")}.
        </p>
        <p className="meta" style={{ fontSize: 14 }}>
          Padrão compatível com a regra {alerta.regra}. É um indício para analisar, não uma conclusão.
        </p>
      </div>

      <div className="linha-flex" style={{ alignItems: "stretch" }}>
        <div className="pilha" style={{ flex: "3 1 540px", minWidth: 0, gap: 24 }}>
          <section className="folha folha-pad pilha" aria-labelledby="ev-titulo">
            <h2 id="ev-titulo" className="sub">
              Evidências
            </h2>
            <Evidencias alerta={alerta} evidencias={evidencias} />
          </section>

          <section className="folha rolagem" aria-labelledby="cot-titulo">
            <h2 id="cot-titulo" className="sub" style={{ padding: "20px 16px 4px" }}>
              Cotações envolvidas
            </h2>
            {cotacoes.map((c) => (
              <div key={c.id} style={{ borderTop: "1px solid var(--linha-2)" }}>
                <p style={{ margin: 0, padding: "12px 16px 0", fontWeight: 600 }}>{c.titulo}</p>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">Fornecedor</th>
                      <th scope="col" className="dir">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.propostas.map((p) => (
                      <tr key={p.fornecedor.id}>
                        <td>{p.fornecedor.razaoSocial}</td>
                        <td className="dir">{formatarCentavos(p.totalCentavos)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </section>
        </div>

        <div className="pilha" style={{ flex: "2 1 340px", minWidth: 0, gap: 24 }}>
          {triagem}
          <section className="folha folha-pad pilha" aria-label="Histórico" style={{ gap: 12 }}>
            <h2 className="sub">Histórico</h2>
            {historico.length === 0 ? (
              <p className="meta">Nenhuma mudança de status ainda. O alerta está como Novo desde que foi gerado.</p>
            ) : (
              <ol className="pilha" style={{ margin: 0, padding: 0, listStyle: "none", gap: 14 }}>
                {historico.map((h, i) => (
                  <li key={`${h.em}-${i}`} style={{ borderLeft: "3px solid var(--linha)", paddingLeft: 12 }}>
                    <p style={{ margin: 0, fontWeight: 600 }}>
                      {ROTULO_ALERTA[h.de]} → {ROTULO_ALERTA[h.para]}
                    </p>
                    <p className="meta" style={{ fontSize: 14 }}>
                      {h.autor}, {formatarDataHora(h.em)}
                    </p>
                    {h.justificativa && <p style={{ margin: "4px 0 0" }}>{h.justificativa}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
