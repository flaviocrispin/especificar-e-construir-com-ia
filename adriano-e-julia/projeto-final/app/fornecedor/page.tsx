import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarConvites } from "@/lib/servidor/acoes/fornecedor";
import { mensagemGeral } from "@/lib/ui/acao";
import { ConvitesFiltrados } from "@/components/fornecedor/ConvitesFiltrados";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { ComoFunciona } from "@/components/ui/ComoFunciona";
import { ALCANCE_PAPEL } from "@/lib/ui/perfisDemo";
import { OrientacaoPapel } from "@/components/ui/OrientacaoPapel";

export const metadata: Metadata = { title: "Convites" };

async function Lista() {
  // A leitura pode encerrar cotações pelo relógio: ela acontece na hora do pedido, nunca no pré-render.
  await connection();
  const r = await listarConvites();
  if (!r.ok) {
    return (
      <Aviso tipo="erro">
        <p>{mensagemGeral(r) ?? "Não foi possível carregar os convites."}</p>
      </Aviso>
    );
  }
  return <ConvitesFiltrados convites={r.dados} />;
}

export default function Convites() {
  return (
    <>
      <TopoPagina area="Área do fornecedor" titulo="Convites recebidos" alcance={ALCANCE_PAPEL.fornecedor}>
        Sua proposta fica lacrada até o prazo. Ninguém vê os valores antes disso, nem os outros fornecedores.
      </TopoPagina>
      <OrientacaoPapel eyebrow="Seu próximo passo" titulo="Comece pelo convite com prazo mais próximo." >
        Abra o convite, confira os itens e envie sua proposta. Ela fica lacrada e pode ser editada até o prazo indicado.
      </OrientacaoPapel>
      <ComoFunciona />
      <Suspense fallback={<Esqueleto linhas={4} rotulo="Carregando os convites…" />}>
        <Lista />
      </Suspense>
    </>
  );
}
