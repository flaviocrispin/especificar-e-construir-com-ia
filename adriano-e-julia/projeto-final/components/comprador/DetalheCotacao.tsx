import type { ReactNode } from "react";
import type { CotacaoDoComprador, Item } from "@/lib/servidor/acoes/tipos";
import { formatarCentavos, formatarDataHora, formatarDiferenca } from "@/lib/ui/formatar";
import { Aviso } from "@/components/ui/Aviso";
import { SeloCotacao } from "@/components/ui/Selo";
import { EtapasCotacao } from "@/components/ui/EtapasCotacao";

function Envelope({ cheio }: { cheio: boolean }) {
  return (
    <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
      {cheio ? (
        <>
          <rect x="1.5" y="1.5" width="53" height="37" rx="3" fill="#fff" stroke="#C2410C" strokeWidth="2" />
          <path d="M2.5 3.5L28 22L53.5 3.5" fill="none" stroke="#C2410C" strokeWidth="2" />
          <circle cx="28" cy="22" r="7" fill="#F26B1D" />
        </>
      ) : (
        <rect x="1.5" y="1.5" width="53" height="37" rx="3" fill="none" stroke="#B5A69B" strokeWidth="2" strokeDasharray="5 4" />
      )}
    </svg>
  );
}

function TabelaItens({ itens }: { itens: Item[] }) {
  return (
    <table className="tbl">
      <thead>
        <tr>
          <th scope="col">Descrição</th>
          <th scope="col" className="dir">Quantidade</th>
        </tr>
      </thead>
      <tbody>
        {itens.map((it) => (
          <tr key={it.id}>
            <td>{it.descricao}</td>
            <td className="dir">{it.quantidade.toLocaleString("pt-BR")} un</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * H4 e H9. Aberta: só itens e a contagem (as propostas estão lacradas).
 * Encerrada: vencedor e propostas na ordem do servidor (do menor para o maior total).
 * `avaliacao` é o espaço da avaliação do fornecedor (F8).
 */
export function DetalheCotacao({ cotacao, avaliacao }: { cotacao: CotacaoDoComprador; avaliacao?: ReactNode }) {
  const c = cotacao;
  const semPropostas = c.status === "encerrada" && c.propostas.length === 0;
  return (
    <div className="pilha" style={{ gap: 24 }}>
      <div className="pilha" style={{ gap: 8 }}>
        <p className="sobretitulo">Cotação</p>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
          <h1 className="titulo">{c.titulo}</h1>
          <SeloCotacao status={c.status} semPropostas={semPropostas} />
        </div>
        <p className="meta">
          {c.categoria}. Prazo: {formatarDataHora(c.prazo)} (Brasília).
        </p>
      </div>
      <EtapasCotacao status={c.status} />

      {c.status === "aberta" ? (
        <div className="linha-flex">
          <section className="folha rolagem" style={{ flex: "3 1 520px", minWidth: 0 }} aria-labelledby="itens-titulo">
            <h2 id="itens-titulo" className="sub" style={{ padding: "20px 16px 4px" }}>
              Itens
            </h2>
            <TabelaItens itens={c.itens} />
          </section>
          <section className="folha folha-pad pilha" style={{ flex: "2 1 340px", minWidth: 0, gap: 18 }} aria-labelledby="props-titulo">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <h2 id="props-titulo" className="sub">
                Propostas
              </h2>
              <span className="lacre">Lacradas</span>
            </div>
            <div className="envelopes" aria-hidden="true">
              {Array.from({ length: Math.max(c.qtdPropostas, 1) }, (_, i) => (
                <Envelope key={i} cheio={i < c.qtdPropostas} />
              ))}
            </div>
            <p style={{ margin: 0, fontSize: 22, fontWeight: 700, fontStretch: "112%" }}>
              {c.qtdPropostas === 1 ? "1 proposta recebida" : `${c.qtdPropostas} propostas recebidas`}
            </p>
            <p className="meta">
              Quem enviou e os valores ficam lacrados até {formatarDataHora(c.prazo)}. Depois do prazo, todas as propostas são abertas de uma vez.
            </p>
          </section>
        </div>
      ) : (
        <Encerrada cotacao={c} avaliacao={avaliacao} />
      )}
    </div>
  );
}

function Encerrada({ cotacao: c, avaliacao }: { cotacao: Extract<CotacaoDoComprador, { status: "encerrada" }>; avaliacao?: ReactNode }) {
  if (c.propostas.length === 0) {
    return (
      <div className="pilha">
        <div className="folha vazio">Nenhum fornecedor enviou proposta até o prazo. A cotação ficou sem vencedor.</div>
        <section className="folha rolagem" aria-label="Itens">
          <TabelaItens itens={c.itens} />
        </section>
      </div>
    );
  }
  const vencedora = c.propostas.find((p) => p.fornecedor.id === c.vencedorId) ?? null;
  return (
    <>
      {vencedora ? (
        <section
          aria-label="Vencedor"
          className="folha folha-pad"
          style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center", border: "2px solid var(--ok)" }}
        >
          <span
            aria-hidden="true"
            style={{ width: 48, height: 48, borderRadius: 4, background: "var(--ok)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
          <div style={{ flex: "1 1 320px" }}>
            <p className="meta" style={{ fontSize: 14 }}>
              Vencedor
            </p>
            <p style={{ margin: 0, fontSize: 24, fontWeight: 700, fontStretch: "112%" }}>{vencedora.fornecedor.razaoSocial}</p>
          </div>
          <p className="num" style={{ margin: 0, fontSize: 32, fontWeight: 700, fontStretch: "112%" }}>
            {formatarCentavos(vencedora.totalCentavos)}
          </p>
        </section>
      ) : (
        <Aviso tipo="atencao">
          <p>
            <strong>Propostas abertas, vencedor em análise.</strong> O resultado aparece aqui assim que a análise do encerramento terminar.
          </p>
        </Aviso>
      )}
      {avaliacao}
      <section className="folha rolagem" aria-labelledby="abertas-titulo">
        <h2 id="abertas-titulo" className="sub" style={{ padding: "20px 16px 4px" }}>
          Propostas abertas
        </h2>
        <table className="tbl">
          <thead>
            <tr>
              <th scope="col">Posição</th>
              <th scope="col">Fornecedor</th>
              {c.itens.map((it) => (
                <th key={it.id} scope="col" className="dir">
                  {it.descricao}
                </th>
              ))}
              <th scope="col" className="dir">Frete</th>
              <th scope="col" className="dir">Total</th>
              <th scope="col" className="dir">Acima do vencedor</th>
            </tr>
          </thead>
          <tbody>
            {c.propostas.map((p, i) => {
              const venceu = p.fornecedor.id === c.vencedorId;
              return (
                <tr key={p.fornecedor.id} className={venceu ? "venc" : undefined}>
                  <td className="num" style={{ fontWeight: 700 }}>{i + 1}º</td>
                  <td>{p.fornecedor.razaoSocial}</td>
                  {c.itens.map((it) => {
                    const preco = p.precos.find((x) => x.itemId === it.id);
                    return (
                      <td key={it.id} className="dir">
                        {preco ? formatarCentavos(preco.precoUnitarioCentavos) : "—"}
                      </td>
                    );
                  })}
                  <td className="dir">{formatarCentavos(p.freteCentavos)}</td>
                  <td className="dir" style={{ fontWeight: 600 }}>
                    {formatarCentavos(p.totalCentavos)}
                  </td>
                  <td className="dir">{venceu ? "Vencedor" : vencedora ? formatarDiferenca(p.totalCentavos, vencedora.totalCentavos) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="meta" style={{ fontSize: 14, padding: "14px 16px 18px", borderTop: "1px solid var(--linha-2)" }}>
          Preços unitários em reais. Vence o menor total; no empate, a maior avaliação do fornecedor na categoria e, depois, a última alteração mais antiga.
        </p>
      </section>
    </>
  );
}
