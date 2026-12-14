import type { Item, MinhaProposta } from "@/lib/servidor/acoes/tipos";
import { formatarCentavos, formatarDataHora } from "@/lib/ui/formatar";

/** A própria proposta do fornecedor: linhas, frete e o total calculado pelo servidor. */
export function ResumoProposta({ itens, proposta }: { itens: Item[]; proposta: MinhaProposta }) {
  return (
    <section className="folha folha-pad pilha" style={{ gap: 12 }} aria-labelledby="minha-titulo">
      <h2 id="minha-titulo" className="sub">
        Sua proposta
      </h2>
      <dl className="pilha" style={{ margin: 0, gap: 8 }}>
        {itens.map((it) => {
          const preco = proposta.precos.find((p) => p.itemId === it.id)?.precoUnitarioCentavos ?? 0;
          return (
            <div key={it.id} style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
              <dt>
                {it.descricao}: {it.quantidade.toLocaleString("pt-BR")} un × {formatarCentavos(preco)}
              </dt>
              <dd className="num" style={{ margin: 0 }}>
                {formatarCentavos(it.quantidade * preco)}
              </dd>
            </div>
          );
        })}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
          <dt>Frete</dt>
          <dd className="num" style={{ margin: 0 }}>
            {formatarCentavos(proposta.freteCentavos)}
          </dd>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, borderTop: "1.5px solid var(--tinta)", paddingTop: 10, fontWeight: 700 }}>
          <dt>Total</dt>
          <dd className="num" style={{ margin: 0 }}>
            {formatarCentavos(proposta.totalCentavos)}
          </dd>
        </div>
      </dl>
      <p className="meta" style={{ fontSize: 14 }}>
        Última alteração: {formatarDataHora(proposta.atualizadaEm)}.
      </p>
    </section>
  );
}
