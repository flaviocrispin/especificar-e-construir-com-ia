"use client";

import Link from "next/link";
import { Aviso } from "@/components/ui/Aviso";

/** Erro inesperado ao renderizar (por exemplo, a leitura foi rejeitada): oferece tentar de novo. */
export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="pagina estreita" style={{ minHeight: "70vh", justifyContent: "center" }}>
      <p className="sobretitulo">Algo saiu do previsto</p>
      <h1 className="titulo">Não foi possível carregar esta página.</h1>
      <Aviso tipo="erro">
        <p>Pode ser uma falha passageira de rede ou do servidor. Tente de novo em instantes.</p>
      </Aviso>
      <div className="linha-flex" style={{ gap: 12 }}>
        <button type="button" className="btn btn-p" onClick={() => retry()}>
          Tentar de novo
        </button>
        <Link href="/" className="btn btn-s">
          Ir para o início
        </Link>
      </div>
    </main>
  );
}
