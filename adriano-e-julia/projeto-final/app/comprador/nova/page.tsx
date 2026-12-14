import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listarCategorias, listarFornecedores } from "@/lib/servidor/acoes/comprador";
import { mensagemGeral } from "@/lib/ui/acao";
import { FormNovaCotacao } from "@/components/comprador/FormNovaCotacao";
import { Aviso } from "@/components/ui/Aviso";
import { Esqueleto } from "@/components/ui/Esqueleto";

export const metadata: Metadata = { title: "Nova cotação" };

async function Formulario() {
  const [cat, forn] = await Promise.all([listarCategorias(), listarFornecedores()]);
  const falha = !cat.ok ? cat : !forn.ok ? forn : null;
  if (falha && !falha.ok) {
    return (
      <Aviso tipo="erro">
        <p>{mensagemGeral(falha) ?? "Não foi possível carregar o formulário."}</p>
      </Aviso>
    );
  }
  if (!cat.ok || !forn.ok) return null;
  return <FormNovaCotacao categorias={cat.dados} fornecedores={forn.dados} />;
}

export default function NovaCotacao() {
  return (
    <div className="pilha estreita" style={{ width: "100%", margin: "0 auto", gap: 24 }}>
      <div className="pilha" style={{ gap: 8 }}>
        <Link href="/comprador" className="voltar">
          Voltar para minhas cotações
        </Link>
        <p className="sobretitulo">Área do comprador</p>
        <h1 className="titulo">Nova cotação</h1>
        <p className="meta">Três passos: os dados da cotação, os itens e os fornecedores convidados.</p>
      </div>
      <Suspense fallback={<Esqueleto linhas={8} rotulo="Carregando categorias e fornecedores…" />}>
        <Formulario />
      </Suspense>
    </div>
  );
}
