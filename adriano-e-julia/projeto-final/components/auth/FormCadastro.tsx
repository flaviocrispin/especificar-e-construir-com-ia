"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { cadastrarFornecedor } from "@/lib/servidor/acoes/sessao";
import { executar, mensagemGeral } from "@/lib/ui/acao";
import { useFocoNoErro } from "@/lib/ui/foco";
import { Aviso } from "@/components/ui/Aviso";
import { BotaoEnviar } from "@/components/ui/BotaoEnviar";
import { Campo } from "@/components/ui/Campo";
import { CampoSenha } from "./CampoSenha";

const VAZIO = { email: "", senha: "", razaoSocial: "", cnpj: "" };

/** H1: cadastro público. Só cria conta de fornecedor; o papel é decidido no servidor. */
export function FormCadastro() {
  const router = useRouter();
  const [dados, setDados] = useState(VAZIO);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const formRef = useFocoNoErro(erros, geral, pendente);

  const mudar = (campo: keyof typeof VAZIO) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDados((d) => ({ ...d, [campo]: e.target.value }));

  function enviar(e: FormEvent) {
    e.preventDefault();
    iniciar(async () => {
      const r = await executar(() =>
        cadastrarFornecedor({ email: dados.email.trim(), senha: dados.senha, razaoSocial: dados.razaoSocial.trim(), cnpj: dados.cnpj.trim() }),
      );
      if (!r.ok) {
        setErros(r.erros);
        setGeral(mensagemGeral(r) ?? (Object.keys(r.erros).length ? "Corrija os campos indicados." : null));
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
          <p>
            <strong>A conta não foi criada.</strong> {geral}
          </p>
        </Aviso>
      )}
      <Campo id="cad-email" rotulo="E-mail" type="email" autoComplete="email" value={dados.email} onChange={mudar("email")} erro={erros.email} />
      <CampoSenha id="cad-senha" rotulo="Senha" autoComplete="new-password" value={dados.senha} onChange={mudar("senha")} erro={erros.senha} ajuda="Pelo menos 8 caracteres." />
      <Campo id="cad-razao" rotulo="Razão social" autoComplete="organization" value={dados.razaoSocial} onChange={mudar("razaoSocial")} erro={erros.razaoSocial} />
      <Campo id="cad-cnpj" rotulo="CNPJ" inputMode="numeric" className="num" value={dados.cnpj} onChange={mudar("cnpj")} erro={erros.cnpj} ajuda="Confira os dois últimos dígitos no cartão CNPJ." />
      <p className="demo-aviso" style={{ margin: 0, fontWeight: 500 }}>
        Contas de comprador e de compliance são criadas pela equipe responsável; aqui você cria apenas uma conta de fornecedor.
      </p>
      <BotaoEnviar pendente={pendente} textoPendente="Criando conta…">
        Criar conta
      </BotaoEnviar>
      <p className="meta" style={{ fontSize: 14, textAlign: "center" }}>
        Já tem conta? <Link href="/login">Entrar</Link>
      </p>
    </form>
  );
}
