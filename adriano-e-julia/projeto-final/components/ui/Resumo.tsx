/** Números de apoio no topo das listas (contagens do que já veio da ação; não é dado oficial calculado na tela). */
export function Resumo({ itens }: { itens: { rotulo: string; valor: number }[] }) {
  return (
    <dl className="resumo" style={{ margin: 0 }}>
      {itens.map((i) => (
        <div key={i.rotulo} className="cartao-num">
          <dd style={{ margin: 0 }}>
            <strong>{i.valor}</strong>
          </dd>
          <dt style={{ order: 2 }}>
            <span>{i.rotulo}</span>
          </dt>
        </div>
      ))}
    </dl>
  );
}
