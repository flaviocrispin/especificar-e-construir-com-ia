"use client";

import { useState } from "react";
import type { CotacaoResumoComprador } from "@/lib/servidor/acoes/tipos";
import { contarPorFiltro, filtrar, FILTROS_COTACAO } from "@/lib/ui/filtros";
import { BarraFiltros } from "@/components/ui/BarraFiltros";
import { Vazio } from "@/components/ui/Vazio";
import { TabelaCotacoes } from "./TabelaCotacoes";
import { PainelIndicadores } from "@/components/ui/PainelIndicadores";

/** H4: lista do comprador com filtros por status (dados de listarCotacoesComprador) e busca por título ou categoria. */
export function CotacoesFiltradas({ cotacoes }: { cotacoes: CotacaoResumoComprador[] }) {
  const [ativo, setAtivo] = useState(FILTROS_COTACAO[0].chave);
  const [busca, setBusca] = useState("");
  if (cotacoes.length === 0) return <TabelaCotacoes cotacoes={cotacoes} />;

  const totais = contarPorFiltro(FILTROS_COTACAO, cotacoes);
  const visiveis = filtrar(cotacoes, FILTROS_COTACAO.find((f) => f.chave === ativo), busca, (c) => [c.titulo, c.categoria]);
  const limpar = () => {
    setAtivo(FILTROS_COTACAO[0].chave);
    setBusca("");
  };

  return (
    <>
      <PainelIndicadores
        titulo="O que precisa da sua atenção"
        descricao="Acompanhe o ciclo das cotações sem perder de vista o que está aberto e o que já pode ser analisado."
        indicadores={[
          { rotulo: "Em andamento", valor: totais.abertas, detalhe: "aguardando o prazo", destaque: totais.abertas > 0 },
          { rotulo: "Encerradas", valor: totais.encerradas, detalhe: "com resultado disponível" },
          { rotulo: "Propostas recebidas", valor: cotacoes.reduce((soma, c) => soma + c.qtdPropostas, 0), detalhe: "somente a quantidade" },
        ]}
      />
      <BarraFiltros
        filtros={FILTROS_COTACAO.map((f) => ({ chave: f.chave, rotulo: f.rotulo, total: totais[f.chave] }))}
        ativo={ativo}
        onFiltro={setAtivo}
        busca={busca}
        onBusca={setBusca}
        rotuloBusca="Buscar cotação"
        placeholder="Buscar por título ou categoria"
        onLimpar={limpar}
        contador={`${visiveis.length} de ${cotacoes.length} ${cotacoes.length === 1 ? "cotação" : "cotações"}`}
      />
      {visiveis.length > 0 ? (
        <TabelaCotacoes cotacoes={visiveis} />
      ) : (
        <Vazio
          titulo="Nenhuma cotação com esses filtros"
          acao={
            <button type="button" className="btn btn-p" onClick={limpar}>
              Limpar filtros
            </button>
          }
        >
          Troque a situação ou o texto da busca.
        </Vazio>
      )}
    </>
  );
}
