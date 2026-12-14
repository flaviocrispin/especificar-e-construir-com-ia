import type { AlertaResumo, Evidencias as Ev } from "@/lib/servidor/acoes/tipos";
import { fracaoParaPercentual } from "@/lib/ui/formatar";

const texto = (v: Ev[string] | undefined) => (v === undefined ? "" : String(v));

function Destaque({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="folha folha-pad" style={{ flex: "1 1 180px" }}>
      <p className="meta" style={{ fontSize: 14 }}>
        {rotulo}
      </p>
      <p className="num" style={{ margin: 0, fontSize: 26, fontWeight: 700, fontStretch: "112%" }}>
        {valor}
      </p>
    </div>
  );
}

/**
 * Evidências numéricas de cada regra, com as chaves que o motor devolve (docs/contrato-motor.md).
 * Frações chegam como texto (Decimal) e viram percentual sem float. Linguagem neutra.
 */
export function Evidencias({ alerta, evidencias: e }: { alerta: AlertaResumo; evidencias: Ev }) {
  if (alerta.regra === "R1") {
    const faixa = `entre ${fracaoParaPercentual(texto(e.faixa_min), 0)} e ${fracaoParaPercentual(texto(e.faixa_max), 0)} acima`;
    return (
      <div className="pilha">
        <p style={{ margin: 0 }}>
          O fornecedor participou de {texto(e.participacoes)} cotações da categoria sem vencer nenhuma. Em <span className="grifo">{texto(e.na_faixa)} delas</span>, a
          proposta ficou {faixa} da vencedora.
        </p>
        <div className="linha-flex">
          <Destaque rotulo="Participações na faixa" valor={`${texto(e.na_faixa)} de ${texto(e.participacoes)}`} />
          <Destaque rotulo="Diferença média na faixa" valor={`+${fracaoParaPercentual(texto(e.diferenca_media_na_faixa))}`} />
        </div>
        <p className="ajuda">
          A regra aponta o padrão com pelo menos {texto(e.min_participacoes)} participações, {fracaoParaPercentual(texto(e.proporcao_minima), 0)} ou mais delas
          na faixa e nenhuma vitória.
        </p>
      </div>
    );
  }
  if (alerta.regra === "R2") {
    const nome = new Map(alerta.fornecedores.map((f) => [f.id, f.razaoSocial]));
    const vencedores = Array.isArray(e.vencedores) ? e.vencedores.map((id) => nome.get(id) ?? id) : [];
    return (
      <div className="pilha">
        <p style={{ margin: 0 }}>
          O mesmo grupo de {alerta.fornecedores.length} fornecedores participou de <span className="grifo">{texto(e.tamanho_sequencia)} cotações seguidas</span>,
          e a vitória se alternou entre todos, sem o mesmo vencedor duas vezes em sequência.
        </p>
        <div className="folha folha-pad">
          <p className="meta" style={{ fontSize: 14 }}>
            Ordem dos vencedores
          </p>
          <p style={{ margin: 0, fontWeight: 600 }}>{vencedores.join(" → ")}</p>
        </div>
        <p className="ajuda">
          A regra aponta o padrão com pelo menos {texto(e.min_cotacoes)} cotações seguidas e um grupo de {texto(e.min_fornecedores)} ou mais fornecedores.
        </p>
      </div>
    );
  }
  return (
    <div className="pilha">
      <p style={{ margin: 0 }}>
        Os totais das {texto(e.n_propostas)} propostas ficaram muito próximos entre si.
      </p>
      <div className="linha-flex">
        <Destaque rotulo="Coeficiente de variação" valor={fracaoParaPercentual(texto(e.cv))} />
        <Destaque rotulo="Propostas" valor={texto(e.n_propostas)} />
      </div>
      <p className="ajuda">
        A regra aponta o padrão abaixo de {fracaoParaPercentual(texto(e.limite_cv))}, com pelo menos {texto(e.min_propostas)} propostas.
      </p>
    </div>
  );
}
