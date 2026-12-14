import { Cabecalho } from "@/components/cabecalho/Cabecalho";

/** Área do compliance. Quem bloqueia o acesso de outro papel é o proxy.ts; aqui é só a moldura da tela. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Cabecalho papel="compliance" />
      <main className="pagina">{children}</main>
    </>
  );
}
