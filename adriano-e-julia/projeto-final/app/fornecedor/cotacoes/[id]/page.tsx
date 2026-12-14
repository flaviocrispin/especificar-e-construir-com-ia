import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { obterCotacaoFornecedor } from "@/lib/servidor/acoes/fornecedor";
import { mensagemGeral } from "@/lib/ui/acao";
import { TelaCotacaoFornecedor } from "@/components/fornecedor/TelaCotacaoFornecedor";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";

export const metadata: Metadata = { title: "Cotação" };

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A leitura pode encerrar cotações pelo relógio: ela acontece na hora do pedido, nunca no pré-render.
  await connection();
  const r = await obterCotacaoFornecedor(id);
  if (!r.ok) {
    return (
      <Aviso tipo="erro">
        <p>{mensagemGeral(r) ?? "Não foi possível carregar a cotação."}</p>
      </Aviso>
    );
  }
  return <TelaCotacaoFornecedor cotacaoId={id} cotacao={r.dados} />;
}

export default function CotacaoDoFornecedor({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <Link href="/fornecedor" className="voltar">
        Voltar para meus convites
      </Link>
      <Suspense fallback={<Esqueleto linhas={6} rotulo="Abrindo a cotação…" />}>
        <Conteudo params={params} />
      </Suspense>
    </>
  );
}
