import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarCotacoesComprador } from "@/lib/servidor/acoes/comprador";
import { mensagemGeral } from "@/lib/ui/acao";
import { CotacoesFiltradas } from "@/components/comprador/CotacoesFiltradas";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { AtualizacaoAutomatica } from "@/components/ui/AtualizacaoAutomatica";
import { ComoFunciona } from "@/components/ui/ComoFunciona";
import { ALCANCE_PAPEL } from "@/lib/ui/perfisDemo";
import { OrientacaoPapel } from "@/components/ui/OrientacaoPapel";

export const metadata: Metadata = { title: "Minhas cotações" };

/** A leitura encerra as cotações vencidas e pode esperar o motor: fica dentro de <Suspense>. */
async function Lista() {
  // A leitura pode encerrar cotações pelo relógio: ela acontece na hora do pedido, nunca no pré-render.
  await connection();
  const r = await listarCotacoesComprador();
  if (!r.ok) {
    return (
      <Aviso tipo="erro">
        <p>{mensagemGeral(r) ?? "Não foi possível carregar as cotações."}</p>
      </Aviso>
    );
  }
  // Só relê sozinha enquanto há cotação aberta: sem nada a mudar, a releitura a cada 30 s era custo à toa.
  const acompanhar = r.dados.some((c) => c.status === "aberta");
  return (
    <>
      {acompanhar && <AtualizacaoAutomatica />}
      <CotacoesFiltradas cotacoes={r.dados} />
    </>
  );
}

export default function CotacoesDoComprador() {
  return (
    <>
      <TopoPagina
        area="Área do comprador"
        titulo="Minhas cotações"
        alcance={ALCANCE_PAPEL.comprador}
        acao={
          <Link href="/comprador/nova" className="btn btn-p btn-g">
            + Nova cotação
          </Link>
        }
      >
        Horários de Brasília. As propostas ficam lacradas até o prazo.
      </TopoPagina>
      <OrientacaoPapel eyebrow="Seu próximo passo" titulo="Crie uma cotação quando já souber o que precisa comprar." acao={{ href: "/comprador/nova", rotulo: "Criar cotação" }}>
        Defina itens, prazo e fornecedores convidados. Até o encerramento, você verá apenas a quantidade de propostas recebidas.
      </OrientacaoPapel>
      <ComoFunciona />
      <Suspense fallback={<Esqueleto linhas={5} rotulo="Carregando as cotações…" />}>
        <Lista />
      </Suspense>
    </>
  );
}
