import { connection } from "next/server";
import { Suspense } from "react";
import { listarAcessosDemo } from "@/lib/servidor/acoes/demo";
import { obterSessao } from "@/lib/servidor/acoes/sessao";
import type { Papel } from "@/lib/servidor/acoes/tipos";
import { iniciais, ROTULO_PAPEL } from "@/lib/ui/perfisDemo";
import { Logotipo } from "@/components/ui/Logo";
import { ListaNav, NavPapel } from "./NavPapel";
import { SeletorUsuario } from "./SeletorUsuario";

/** Lê a sessão e os perfis de demonstração (cookies e configuração do servidor): fica dentro de <Suspense>. */
async function Usuario({ papel }: { papel: Papel }) {
  await connection();
  const [sessao, demo] = await Promise.all([obterSessao().catch(() => null), listarAcessosDemo().catch(() => null)]);
  const nome = sessao && sessao.ok && sessao.dados ? sessao.dados.nome : null;
  return <SeletorUsuario nome={nome} papel={papel} acessos={demo && demo.ok ? demo.dados : []} />;
}

function UsuarioCarregando({ papel }: { papel: Papel }) {
  return (
    <div className="seletor" aria-hidden="true">
      <span className="seletor-botao" style={{ cursor: "default" }}>
        <span className={`avatar av-${papel}`}>{iniciais(ROTULO_PAPEL[papel])}</span>
        <span className="seletor-quem">
          <span className="seletor-nome">…</span>
          <span className="seletor-papel">{ROTULO_PAPEL[papel]}</span>
        </span>
      </span>
    </div>
  );
}

export function Cabecalho({ papel }: { papel: Papel }) {
  return (
    <header className="cab">
      <div className="cab-faixa" />
      <div className="cab-in">
        <Logotipo href={`/${papel}`} rotulo="Bid Shield, minha área" />
        <span className="cab-divisor" aria-hidden="true" />
        <Suspense fallback={<ListaNav papel={papel} caminho={null} />}>
          <NavPapel papel={papel} />
        </Suspense>
        <div className="quem">
          <Suspense fallback={<UsuarioCarregando papel={papel} />}>
            <Usuario papel={papel} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
