import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { obterAlerta } from "@/lib/servidor/acoes/compliance";
import { mensagemGeral } from "@/lib/ui/acao";
import { DetalheAlerta } from "@/components/compliance/DetalheAlerta";
import { FormTriagem } from "@/components/compliance/FormTriagem";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";

export const metadata: Metadata = { title: "Alerta" };

async function Detalhe({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // A leitura pode encerrar cotações pelo relógio: ela acontece na hora do pedido, nunca no pré-render.
  await connection();
  const r = await obterAlerta(id);
  if (!r.ok) {
    return (
      <Aviso tipo="erro">
        <p>{mensagemGeral(r) ?? "Não foi possível carregar o alerta."}</p>
      </Aviso>
    );
  }
  return (
    <DetalheAlerta
      detalhe={r.dados}
      triagem={<FormTriagem alertaId={r.dados.alerta.id} statusAtual={r.dados.alerta.status} />}
    />
  );
}

export default function Alerta({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <Link href="/compliance" className="voltar">
        Voltar para os alertas
      </Link>
      <Suspense fallback={<Esqueleto linhas={8} rotulo="Abrindo o alerta…" />}>
        <Detalhe params={params} />
      </Suspense>
    </>
  );
}
