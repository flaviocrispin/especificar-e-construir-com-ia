"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { entrarComoDemo } from "@/lib/servidor/acoes/demo";
import { entrar } from "@/lib/servidor/acoes/sessao";
import type { AcessoDemo } from "@/lib/servidor/acoes/tipos";
import { executar, mensagemGeral } from "@/lib/ui/acao";
import { useFocoNoErro } from "@/lib/ui/foco";
import { emailVisualDemo, perfisParaTroca, ROTULO_PAPEL } from "@/lib/ui/perfisDemo";
import { Aviso } from "@/components/ui/Aviso";
import { BotaoEnviar } from "@/components/ui/BotaoEnviar";
import { Campo } from "@/components/ui/Campo";
import { ListaPerfisDemo } from "./AcessoDemo";
import { CampoSenha } from "./CampoSenha";

/** Mostrado no campo de senha de um perfil de demonstração: só pontos, nunca a senha real (ela fica no servidor). */
const PONTOS = "••••••••";

/**
 * Login por e-mail e senha (`entrar`) ou por perfil de demonstração (`entrarComoDemo`, H17).
 * Ao escolher um perfil, os campos são preenchidos só na aparência; a entrada acontece no servidor.
 * As duas ações gravam cookie, então rodam no envio do formulário, nunca na renderização.
 */
export function FormLogin({ acessos }: { acessos: AcessoDemo[] }) {
  const router = useRouter();
  const perfis = perfisParaTroca(acessos);
  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [perfil, setPerfil] = useState<AcessoDemo | null>(null);
  const [listaAberta, setListaAberta] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const formRef = useFocoNoErro(erros, geral, pendente);

  function escolher(a: AcessoDemo) {
    setPerfil(a);
    setListaAberta(false);
    setErros({});
    setGeral(null);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus());
  }

  function limparPerfil() {
    setPerfil(null);
    setEmail("");
    setSenha("");
    setGeral(null);
    requestAnimationFrame(() => emailRef.current?.focus());
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    iniciar(async () => {
      const r = perfil ? await executar(() => entrarComoDemo(perfil.id)) : await executar(() => entrar({ email: email.trim(), senha }));
      if (!r.ok) {
        setErros(r.erros);
        setGeral(mensagemGeral(r) ?? (perfil ? "Acesso de demonstração indisponível" : null));
        return;
      }
      router.push(`/${r.dados.papel}`);
      router.refresh();
    });
  }

  return (
    <form ref={formRef} className="pilha" style={{ gap: 18 }} onSubmit={enviar} noValidate>
      {geral && (
        <Aviso tipo="erro">
          <p>{geral}</p>
        </Aviso>
      )}
      {perfil && (
        <p className="demo-aviso" style={{ margin: 0 }}>
          <span aria-hidden="true">●</span>
          <span>
            Acesso de demonstração: {ROTULO_PAPEL[perfil.papel]}
          </span>
        </p>
      )}
      <Campo
        ref={emailRef}
        id="login-email"
        rotulo={perfil ? "E-mail demonstrativo" : "E-mail"}
        type="email"
        autoComplete={perfil ? "off" : "username"}
        value={perfil ? emailVisualDemo(perfil.rotulo) : email}
        readOnly={Boolean(perfil)}
        onChange={(e) => setEmail(e.target.value)}
        erro={erros.email}
      />
      <CampoSenha
        id="login-senha"
        rotulo="Senha"
        autoComplete={perfil ? "off" : "current-password"}
        value={perfil ? PONTOS : senha}
        readOnly={Boolean(perfil)}
        semOlho={Boolean(perfil)}
        ajuda={perfil ? "A senha de demonstração fica no servidor e não é exibida. O olho funciona com a senha que você digitar." : undefined}
        onChange={(e) => setSenha(e.target.value)}
        erro={erros.senha}
      />
      <BotaoEnviar pendente={pendente} textoPendente="Entrando…">
        Entrar
      </BotaoEnviar>
      {perfil && (
        <button type="button" className="btn-q" style={{ alignSelf: "center" }} onClick={limparPerfil}>
          Usar outro e-mail
        </button>
      )}

      {perfis.length > 0 && (
        <div className="pilha" style={{ gap: 12 }}>
          <span className="divisor-texto">ou</span>
          <button
            type="button"
            className="btn btn-s"
            aria-expanded={listaAberta}
            aria-controls={listaAberta ? "perfis-demo" : undefined}
            onClick={() => setListaAberta((v) => !v)}
          >
            Entrar com um perfil de demonstração
          </button>
          {listaAberta && <ListaPerfisDemo perfis={perfis} onEscolher={escolher} desativado={pendente} />}
        </div>
      )}

      <p className="meta" style={{ fontSize: 14, textAlign: "center" }}>
        Fornecedor ainda sem conta? <Link href="/cadastro">Cadastrar minha empresa</Link>
      </p>
    </form>
  );
}
