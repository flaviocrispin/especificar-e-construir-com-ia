type Indicador = {
  rotulo: string;
  valor: number | string;
  detalhe: string;
  destaque?: boolean;
};

type Props = {
  titulo: string;
  descricao: string;
  indicadores: Indicador[];
};

/** Visão rápida da área usando somente números já entregues pela respectiva ação. */
export function PainelIndicadores({ titulo, descricao, indicadores }: Props) {
  return (
    <section className="painel-indicadores" aria-labelledby="painel-indicadores-titulo">
      <div className="painel-indicadores-cabecalho">
        <div>
          <p className="sobretitulo">Visão geral</p>
          <h2 id="painel-indicadores-titulo">{titulo}</h2>
          <p>{descricao}</p>
        </div>
        <span className="painel-indicadores-marca" aria-hidden="true">BS</span>
      </div>
      <div className="painel-indicadores-grade">
        {indicadores.map((item) => (
          <div className={`indicador${item.destaque ? " indicador-destaque" : ""}`} key={item.rotulo}>
            <span>{item.rotulo}</span>
            <strong>{item.valor}</strong>
            <small>{item.detalhe}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
