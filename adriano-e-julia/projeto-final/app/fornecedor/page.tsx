import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarConvites } from "@/lib/servidor/acoes/fornecedor";
import { mensagemGeral } from "@/lib/ui/acao";
import { ListaConvites } from "@/components/fornecedor/ListaConvites";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { Resumo } from "@/components/ui/Resumo";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { ALCANCE_PAPEL } from "@/lib/ui/perfisDemo";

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
  const abertos = r.dados.filter((c) => c.status === "aberta");
  return (
    <>
      {r.dados.length > 0 && (
        <Resumo
          itens={[
            { rotulo: "aguardando sua proposta", valor: abertos.filter((c) => !c.propostaEnviada).length },
            { rotulo: "propostas lacradas", valor: abertos.filter((c) => c.propostaEnviada).length },
            { rotulo: "encerradas", valor: r.dados.length - abertos.length },
          ]}
        />
      )}
      <ListaConvites convites={r.dados} />
    </>
  );
}

export default function Convites() {
  return (
    <>
      <TopoPagina area="Área do fornecedor" titulo="Convites recebidos" alcance={ALCANCE_PAPEL.fornecedor}>
        Sua proposta fica lacrada até o prazo. Ninguém vê os valores antes disso, nem os outros fornecedores.
      </TopoPagina>
      <Suspense fallback={<Esqueleto linhas={4} rotulo="Carregando os convites…" />}>
        <Lista />
      </Suspense>
    </>
  );
}
