import { SIGNIFICADO_STATUS } from "@/components/compliance/LegendaStatus";
import { NOME_REGRA } from "@/components/compliance/regras";

const ETAPAS = [
  { titulo: "Convite", texto: "O comprador cria a cotação com itens e prazo e convida fornecedores da categoria." },
  { titulo: "Proposta lacrada", texto: "Cada fornecedor envia preços e frete. Ninguém vê os valores, e o fornecedor pode editar até o prazo." },
  { titulo: "Encerramento", texto: "No prazo, todas as propostas abrem de uma vez e o servidor escolhe o vencedor." },
  { titulo: "Análise", texto: "O motor compara a cotação com o histórico da categoria e, se um padrão aparecer, gera um alerta para o compliance." },
];

const REGRAS = [
  { r: "R1" as const, texto: "um fornecedor participa de 5 ou mais cotações, fica de 5% a 20% acima do vencedor em pelo menos 80% delas e nunca vence." },
  { r: "R2" as const, texto: "o mesmo grupo de 3 ou mais fornecedores disputa 6 ou mais cotações seguidas, e todos eles vencem ao menos uma vez nesse trecho, em revezamento." },
  { r: "R3" as const, texto: "numa cotação com 3 ou mais propostas, os totais ficam tão próximos que a variação entre eles é menor que 1%." },
];

/** Painel de explicação, igual nas três áreas: fluxo, critério do vencedor, regras e triagem. */
export function ComoFunciona() {
  return (
    <details className="como folha folha-pad">
      <summary>Como funciona a disputa</summary>
      <ol className="como-etapas">
        {ETAPAS.map((e, i) => (
          <li key={e.titulo}>
            <span className="como-num" aria-hidden="true">
              {i + 1}
            </span>
            <h3>{e.titulo}</h3>
            <p>{e.texto}</p>
          </li>
        ))}
      </ol>
      <div className="como-grade">
        <section>
          <h3>Como o vencedor é escolhido</h3>
          <p>
            Vence o <strong>menor total</strong> (itens × quantidade + frete), calculado no servidor. No empate: a maior avaliação do fornecedor na
            categoria, depois a última alteração mais antiga.
          </p>
        </section>
        <section>
          <h3>O que o motor procura</h3>
          <ul>
            {REGRAS.map(({ r, texto }) => (
              <li key={r}>
                <strong>
                  {r} · {NOME_REGRA[r]}
                </strong>
                : {texto}
              </li>
            ))}
          </ul>
          <p className="ajuda">Cada alerta é um indício, um padrão compatível com combinação de preços, e nunca uma conclusão.</p>
        </section>
        <section>
          <h3>Resultado da análise</h3>
          <ul>
            <li>
              <strong>Descartado</strong>: {SIGNIFICADO_STATUS.descartado}
            </li>
            <li>
              <strong>Procedente</strong>: {SIGNIFICADO_STATUS.procedente}
            </li>
          </ul>
        </section>
      </div>
    </details>
  );
}
