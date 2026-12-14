import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarCotacoesComprador } from "@/lib/servidor/acoes/comprador";
import { mensagemGeral } from "@/lib/ui/acao";
import { TabelaCotacoes } from "@/components/comprador/TabelaCotacoes";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { Resumo } from "@/components/ui/Resumo";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { ALCANCE_PAPEL } from "@/lib/ui/perfisDemo";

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
  const abertas = r.dados.filter((c) => c.status === "aberta");
  return (
    <>
      {r.dados.length > 0 && (
        <Resumo
          itens={[
            { rotulo: "abertas", valor: abertas.length },
            { rotulo: "propostas lacradas nas abertas", valor: abertas.reduce((n, c) => n + c.qtdPropostas, 0) },
            { rotulo: "encerradas", valor: r.dados.length - abertas.length },
          ]}
        />
      )}
      <TabelaCotacoes cotacoes={r.dados} />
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
      <Suspense fallback={<Esqueleto linhas={5} rotulo="Carregando as cotações…" />}>
        <Lista />
      </Suspense>
    </>
  );
}
