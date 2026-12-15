import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarConvites, obterCotacaoFornecedor } from "@/lib/servidor/acoes/fornecedor";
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
  // O resultado (venceu ou não) só existe em obterCotacaoFornecedor, que devolve apenas a própria proposta.
  // Só é lido para cotações encerradas em que o fornecedor enviou proposta; uma falha deixa o resultado vazio.
  const comResultado = r.dados.filter((c) => c.status === "encerrada" && c.propostaEnviada);
  const lidos = await Promise.all(
    comResultado.map(async (c) => {
      const d = await obterCotacaoFornecedor(c.cotacaoId).catch(() => null);
      return [c.cotacaoId, d && d.ok ? d.dados.resultado : null] as const;
    }),
  );
  return <ConvitesFiltrados convites={r.dados} resultados={Object.fromEntries(lidos)} />;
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
