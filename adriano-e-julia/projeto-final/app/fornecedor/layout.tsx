import { Cabecalho } from "@/components/cabecalho/Cabecalho";

/** Área do fornecedor. Quem bloqueia o acesso de outro papel é o proxy.ts; aqui é só a moldura da tela. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Cabecalho papel="fornecedor" />
      <a href="#conteudo-area" className="pular">Pular para o conteúdo</a>
      <main id="conteudo-area" className="pagina">{children}</main>
    </>
  );
}
