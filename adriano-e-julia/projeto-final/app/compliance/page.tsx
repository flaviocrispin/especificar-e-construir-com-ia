import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarAlertas } from "@/lib/servidor/acoes/compliance";
import type { FiltroAlertas, Regra, StatusAlerta } from "@/lib/servidor/acoes/tipos";
import { mensagemGeral } from "@/lib/ui/acao";
import { FiltrosAlertas } from "@/components/compliance/FiltrosAlertas";
import { LegendaStatus } from "@/components/compliance/LegendaStatus";
import { TabelaAlertas } from "@/components/compliance/TabelaAlertas";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { ComoFunciona } from "@/components/ui/ComoFunciona";
import { ALCANCE_PAPEL } from "@/lib/ui/perfisDemo";
import { OrientacaoPapel } from "@/components/ui/OrientacaoPapel";
import { PainelIndicadores } from "@/components/ui/PainelIndicadores";

export const metadata: Metadata = { title: "Alertas" };

type Busca = Promise<Record<string, string | string[] | undefined>>;
const STATUS: StatusAlerta[] = ["novo", "em_analise", "descartado", "procedente"];
const REGRAS: Regra[] = ["R1", "R2", "R3"];

/** Só valores do contrato entram no filtro; sem filtro, `{}` (nunca null). */
function lerFiltro(busca: Record<string, string | string[] | undefined>): FiltroAlertas {
  const filtro: FiltroAlertas = {};
  const s = busca.status;
  const r = busca.regra;
  if (typeof s === "string" && (STATUS as string[]).includes(s)) filtro.status = s as StatusAlerta;
  if (typeof r === "string" && (REGRAS as string[]).includes(r)) filtro.regra = r as Regra;
  return filtro;
}

/** A leitura pode encerrar cotações e esperar o motor: o fallback cobre essa espera. */
async function Fila({ searchParams }: { searchParams: Busca }) {
  const filtro = lerFiltro(await searchParams);
  // A leitura pode encerrar cotações pelo relógio: ela acontece na hora do pedido, nunca no pré-render.
  await connection();
  // Uma leitura só, sem o status, para contar os alertas de cada aba; o status é aplicado na tela.
  const r = await listarAlertas(filtro.regra ? { regra: filtro.regra } : {});
  const contagens = Object.fromEntries(STATUS.map((s) => [s, r.ok ? r.dados.filter((a) => a.status === s).length : 0])) as Record<StatusAlerta, number>;
  const alertas = r.ok ? r.dados.filter((a) => !filtro.status || a.status === filtro.status) : [];
  return (
    <>
      <PainelIndicadores
        titulo="Fila de análise"
        descricao="Use o status para organizar o trabalho. Cada número representa alertas retornados pelo servidor."
        indicadores={[
          { rotulo: "Novos", valor: contagens.novo, detalhe: "aguardando triagem", destaque: contagens.novo > 0 },
          { rotulo: "Em análise", valor: contagens.em_analise, detalhe: "investigação em andamento" },
          { rotulo: "Triados", valor: contagens.descartado + contagens.procedente, detalhe: "com decisão registrada" },
        ]}
      />
      <FiltrosAlertas filtro={filtro} contagens={r.ok ? contagens : undefined} />
      <LegendaStatus />
      {r.ok ? (
        <>
          <p className="meta" aria-live="polite" style={{ fontWeight: 600 }}>
            {alertas.length === 1 ? "1 alerta" : `${alertas.length} alertas`}
          </p>
          <TabelaAlertas alertas={alertas} />
        </>
      ) : (
        <Aviso tipo="erro">
          <p>{mensagemGeral(r) ?? "Não foi possível carregar os alertas."}</p>
        </Aviso>
      )}
    </>
  );
}

export default function Alertas({ searchParams }: { searchParams: Busca }) {
  return (
    <>
      <TopoPagina area="Área de compliance" titulo="Alertas de possível conluio" alcance={ALCANCE_PAPEL.compliance}>
        Cada alerta é gerado quando uma cotação encerra e o histórico da categoria se encaixa numa regra. É um indício para analisar, não uma conclusão.
      </TopoPagina>
      <OrientacaoPapel eyebrow="Seu próximo passo" titulo="Comece pelos alertas novos e examine as evidências." >
        Um alerta é um indício compatível com uma regra, não uma conclusão. Registre uma decisão e uma justificativa para manter a análise rastreável.
      </OrientacaoPapel>
      <ComoFunciona />
      <Suspense fallback={<Esqueleto linhas={6} rotulo="Carregando os alertas e a análise das cotações encerradas…" />}>
        <Fila searchParams={searchParams} />
      </Suspense>
    </>
  );
}
