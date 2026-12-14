"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { avaliarFornecedor } from "@/lib/servidor/acoes/comprador";
import type { CotacaoDoComprador } from "@/lib/servidor/acoes/tipos";
import { executar, mensagemGeral } from "@/lib/ui/acao";
import { Aviso } from "@/components/ui/Aviso";
import { BotaoEnviar } from "@/components/ui/BotaoEnviar";

function Estrela({ cheia }: { cheia: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"
        fill={cheia ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NotaSoLeitura({ nota }: { nota: number }) {
  return (
    <div className="estrelas" role="img" aria-label={`Nota ${nota} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= nota ? "estrela estrela-on" : "estrela"}>
          <Estrela cheia={i <= nota} />
        </span>
      ))}
    </div>
  );
}

/**
 * H16: o comprador dá de 1 a 5 estrelas ao vencedor. Só aparece em cotação encerrada, com vencedor;
 * depois de avaliada, mostra a nota só para leitura. A média por categoria desempata cotações futuras.
 */
export function AvaliacaoFornecedor({ cotacao }: { cotacao: CotacaoDoComprador }) {
  const router = useRouter();
  const [escolhida, setEscolhida] = useState(0);
  const [salva, setSalva] = useState<number | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  if (cotacao.status !== "encerrada" || !cotacao.vencedorId) return null;
  const vencedor = cotacao.propostas.find((p) => p.fornecedor.id === cotacao.vencedorId)?.fornecedor.razaoSocial ?? "o fornecedor vencedor";
  const nota = salva ?? cotacao.avaliacao;

  function salvar() {
    setErros({});
    setGeral(null);
    iniciar(async () => {
      const r = await executar(() => avaliarFornecedor({ cotacaoId: cotacao.id, nota: escolhida }));
      if (!r.ok) {
        setErros(r.erros);
        setGeral(mensagemGeral(r));
        // Ex.: já avaliada em outra aba. Relê a página para mostrar o estado atual.
        if (r.erros.geral || r.mensagem) router.refresh();
        return;
      }
      setSalva(r.dados.nota);
      router.refresh();
    });
  }

  return (
    <section className="folha folha-pad pilha" style={{ gap: 12 }} aria-labelledby="av-titulo">
      <h2 id="av-titulo" className="sub">
        Avaliação do fornecedor vencedor
      </h2>
      {nota != null ? (
        <>
          <NotaSoLeitura nota={nota} />
          <p className="meta" style={{ fontSize: 14 }}>
            Você avaliou {vencedor} com {nota} de 5.
          </p>
        </>
      ) : (
        <form
          className="pilha"
          style={{ gap: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            salvar();
          }}
        >
          <p className="meta" style={{ fontSize: 14 }}>
            Como foi a entrega de {vencedor}? A média das notas na categoria desempata cotações futuras com o mesmo total. A nota não pode ser
            alterada depois.
          </p>
          {geral && (
            <Aviso tipo="erro">
              <p>{geral}</p>
            </Aviso>
          )}
          <div className="estrelas" role="group" aria-label="Nota de 1 a 5" aria-describedby={erros.nota ? "av-erro" : undefined}>
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                className={i <= escolhida ? "estrela estrela-on" : "estrela"}
                aria-label={i === 1 ? "1 estrela" : `${i} estrelas`}
                aria-pressed={i === escolhida}
                onClick={() => setEscolhida(i)}
              >
                <Estrela cheia={i <= escolhida} />
              </button>
            ))}
          </div>
          {erros.nota && (
            <p id="av-erro" className="erro-campo">
              {erros.nota}
            </p>
          )}
          <p className="meta" aria-live="polite" style={{ fontSize: 14 }}>
            {escolhida ? `Nota escolhida: ${escolhida} de 5.` : "Escolha de 1 a 5 estrelas."}
          </p>
          <div>
            <BotaoEnviar pendente={pendente} textoPendente="Salvando…" disabled={!escolhida}>
              Salvar avaliação
            </BotaoEnviar>
          </div>
        </form>
      )}
    </section>
  );
}
