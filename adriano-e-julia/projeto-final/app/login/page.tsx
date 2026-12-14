import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { listarAcessosDemo } from "@/lib/servidor/acoes/demo";
import { FormLogin } from "@/components/auth/FormLogin";
import { MolduraAuth } from "@/components/auth/MolduraAuth";
import { Esqueleto } from "@/components/ui/Esqueleto";

export const metadata: Metadata = { title: "Entrar" };

async function Formulario() {
  // Lida a cada pedido: ligar ou desligar o acesso de demonstração não exige novo deploy.
  await connection();
  const r = await listarAcessosDemo().catch(() => null);
  return <FormLogin acessos={r && r.ok ? r.dados : []} />;
}

export default function Login() {
  return (
    <MolduraAuth titulo="Entrar" descricao="Use seu e-mail e senha ou escolha um perfil de demonstração.">
      <Suspense fallback={<Esqueleto linhas={4} rotulo="Carregando o formulário de entrada…" />}>
        <Formulario />
      </Suspense>
    </MolduraAuth>
  );
}
