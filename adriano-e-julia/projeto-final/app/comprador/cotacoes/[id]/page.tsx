import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { obterCotacaoComprador } from "@/lib/servidor/acoes/comprador";
import { mensagemGeral } from "@/lib/ui/acao";
import { AvaliacaoFornecedor } from "@/components/comprador/AvaliacaoFornecedor";
import { DetalheCotacao } from "@/components/comprador/DetalheCotacao";
import { AtualizacaoAutomatica } from "@/components/ui/AtualizacaoAutomatica";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";

export const metadata: Metadata = { title: "Cotação" };

/** `params` chega como promessa e só é lido dentro do <Suspense>, junto com a ação. */
async function Detalhe({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A leitura pode encerrar cotações pelo relógio: ela acontece na hora do pedido, nunca no pré-render.
  await connection();
  const r = await obterCotacaoComprador(id);
  if (!r.ok) {
    return (
      <Aviso tipo="erro">
        <p>{mensagemGeral(r) ?? "Não foi possível carregar a cotação."}</p>
      </Aviso>
    );
  }
  // Aberta, ou encerrada com o vencedor ainda em análise: acompanha sozinha até o resultado.
  const acompanhar = r.dados.status === "aberta" || (r.dados.propostas.length > 0 && r.dados.vencedorId === null);
  return (
    <>
      {acompanhar && <AtualizacaoAutomatica />}
      <DetalheCotacao cotacao={r.dados} avaliacao={<AvaliacaoFornecedor cotacao={r.dados} />} />
    </>
  );
}

export default function CotacaoDoComprador({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <Link href="/comprador" className="voltar">
        Voltar para minhas cotações
      </Link>
      <Suspense fallback={<Esqueleto linhas={6} rotulo="Abrindo a cotação…" />}>
        <Detalhe params={params} />
      </Suspense>
    </>
  );
}
