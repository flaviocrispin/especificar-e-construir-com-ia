"use client";

import { useState } from "react";
import type { Convite } from "@/lib/servidor/acoes/tipos";
import { contarPorFiltro, filtrar, FILTROS_CONVITE } from "@/lib/ui/filtros";
import { BarraFiltros } from "@/components/ui/BarraFiltros";
import { Vazio } from "@/components/ui/Vazio";
import { ListaConvites } from "./ListaConvites";
import { PainelIndicadores } from "@/components/ui/PainelIndicadores";

type Props = {
  convites: Convite[];
  /** Resultado da própria proposta por cotação (obterCotacaoFornecedor). Nunca traz dados de concorrentes. */
  resultados: Record<string, "venceu" | "nao_venceu" | null | undefined>;
};

/** H5 e H8: convites do fornecedor com filtros pela situação da própria proposta e busca por título. */
export function ConvitesFiltrados({ convites, resultados }: Props) {
  const [ativo, setAtivo] = useState(FILTROS_CONVITE[0].chave);
  const [busca, setBusca] = useState("");
  if (convites.length === 0) return <ListaConvites convites={convites} />;

  const itens = convites.map((c) => ({ ...c, resultado: resultados[c.cotacaoId] ?? null }));
  const totais = contarPorFiltro(FILTROS_CONVITE, itens);
  const visiveis = filtrar(itens, FILTROS_CONVITE.find((f) => f.chave === ativo), busca, (c) => [c.titulo]);
  const limpar = () => {
    setAtivo(FILTROS_CONVITE[0].chave);
    setBusca("");
  };

  return (
    <>
      <PainelIndicadores
        titulo="Sua carteira de oportunidades"
        descricao="Priorize os convites pendentes e acompanhe o que já foi enviado ou encerrado."
        indicadores={[
          { rotulo: "Aguardando proposta", valor: totais.pendentes, detalhe: "prazo ainda aberto", destaque: totais.pendentes > 0 },
          { rotulo: "Lacradas", valor: totais.lacradas, detalhe: "enviadas e protegidas" },
          { rotulo: "Vitórias", valor: totais.vencedoras, detalhe: "resultado da sua proposta" },
        ]}
      />
      <BarraFiltros
        filtros={FILTROS_CONVITE.map((f) => ({ chave: f.chave, rotulo: f.rotulo, total: totais[f.chave] }))}
        ativo={ativo}
        onFiltro={setAtivo}
        busca={busca}
        onBusca={setBusca}
        rotuloBusca="Buscar convite"
        placeholder="Buscar pelo título da cotação"
        onLimpar={limpar}
        contador={`${visiveis.length} de ${convites.length} ${convites.length === 1 ? "convite" : "convites"}`}
      />
      {visiveis.length > 0 ? (
        <ListaConvites convites={visiveis} />
      ) : (
        <Vazio
          titulo="Nenhum convite com esses filtros"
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
