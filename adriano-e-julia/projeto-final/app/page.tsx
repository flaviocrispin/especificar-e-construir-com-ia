import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { obterSessao } from "@/lib/servidor/acoes/sessao";
import { ConteudoLanding } from "@/components/landing/ConteudoLanding";
import { Logotipo } from "@/components/ui/Logo";

/** Com sessão aberta, o botão do header leva à área do papel; sem sessão, ao login. Lê cookies: fica em <Suspense>. */
async function BotaoArea() {
  await connection();
  const r = await obterSessao().catch(() => null);
  const papel = r && r.ok && r.dados ? r.dados.papel : null;
  return papel ? (
    <Link href={`/${papel}`} className="btn btn-p">
      Ir para minha área
    </Link>
  ) : (
    <BotaoEntrar />
  );
}

function BotaoEntrar() {
  return (
    <Link href="/login" className="btn btn-p">
      Entrar
    </Link>
  );
}

export default function Inicio() {
  return (
    <>
      <a href="#conteudo" className="pular">
        Pular para o conteúdo
      </a>
      <header className="lp-cab">
        <div className="lp-cab-in">
          <Logotipo href="/" />
          <nav className="lp-nav" aria-label="Seções">
            <a href="#como-funciona">Como funciona</a>
            <a href="#perfis">Perfis</a>
            <a href="#analise">Análise</a>
            <a href="#sigilo">Sigilo</a>
          </nav>
          <Suspense fallback={<BotaoEntrar />}>
            <BotaoArea />
          </Suspense>
        </div>
      </header>
      <main id="conteudo">
        <ConteudoLanding />
      </main>
      <footer className="lp-rodape">
        <Logotipo href="/" />
        <p style={{ margin: 0 }}>Laboratório ADA e Mercado Eletrônico. Demonstração com dados fictícios.</p>
      </footer>
    </>
  );
}
