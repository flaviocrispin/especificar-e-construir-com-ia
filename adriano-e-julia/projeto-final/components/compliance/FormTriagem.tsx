"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { mudarStatusAlerta } from "@/lib/servidor/acoes/compliance";
import type { StatusAlerta } from "@/lib/servidor/acoes/tipos";
import { executar, mensagemGeral } from "@/lib/ui/acao";
import { useFocoNoErro } from "@/lib/ui/foco";
import { Aviso } from "@/components/ui/Aviso";
import { BotaoEnviar } from "@/components/ui/BotaoEnviar";
import { ROTULO_ALERTA } from "@/components/ui/Selo";

const OPCOES: StatusAlerta[] = ["em_analise", "descartado", "procedente"];

/**
 * H15: só o compliance faz a triagem (a ação confere o papel no servidor).
 * Descartado e Procedente exigem justificativa; quem decide é o servidor, a tela só avisa e mostra o erro.
 */
export function FormTriagem({ alertaId, statusAtual }: { alertaId: string; statusAtual: StatusAlerta }) {
  const router = useRouter();
  // Alerta novo começa em "Em análise"; um já triado começa sem escolha, para não reenviar o status atual.
  const [para, setPara] = useState<StatusAlerta | null>(statusAtual === "novo" ? "em_analise" : null);
  const [justificativa, setJustificativa] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [salvo, setSalvo] = useState<{ status: StatusAlerta; em: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  const formRef = useFocoNoErro(erros, geral, pendente);
  const exige = para === "descartado" || para === "procedente";

  function enviar(e: FormEvent) {
    e.preventDefault();
    setSalvo(null);
    if (!para) {
      setErros({ para: "Escolha o novo status" });
      setGeral(null);
      return;
    }
    const texto = justificativa.trim();
    iniciar(async () => {
      const r = await executar(() => mudarStatusAlerta({ alertaId, para, justificativa: texto || undefined }));
      if (!r.ok) {
        setErros(r.erros);
        setGeral(mensagemGeral(r));
        return;
      }
      setErros({});
      setGeral(null);
      setJustificativa("");
      setPara(null);
      setSalvo({ status: r.dados.status, em: new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date()) });
      router.refresh();
    });
  }

  const idsDescricao = [erros.justificativa ? "just-erro" : null].filter(Boolean).join(" ") || undefined;

  return (
    <form ref={formRef} className="folha folha-pad pilha" onSubmit={enviar} noValidate aria-labelledby="tri-titulo">
      <h2 id="tri-titulo" className="sub">
        Registrar decisão
      </h2>
      {geral && (
        <Aviso tipo="erro">
          <p>{geral}</p>
        </Aviso>
      )}
      {salvo && (
        <Aviso tipo="ok">
          <p>
            <strong>Decisão salva: {ROTULO_ALERTA[salvo.status]}.</strong> Ela foi registrada no histórico às {salvo.em}.
          </p>
        </Aviso>
      )}
      <fieldset style={{ border: 0, margin: 0, padding: 0 }} className="pilha" aria-describedby={erros.para ? "para-erro" : undefined}>
        <legend className="rotulo">Novo status</legend>
        <div className="pilha" style={{ gap: 8 }}>
          {OPCOES.map((s) => (
            <label key={s} className="opcao">
              <input
                type="radio"
                name="para"
                value={s}
                checked={para === s}
                onChange={() => {
                  setPara(s);
                  setSalvo(false);
                }}
              />
              {ROTULO_ALERTA[s]}
            </label>
          ))}
        </div>
        {erros.para && (
          <p id="para-erro" className="erro-campo">
            {erros.para}
          </p>
        )}
      </fieldset>
      <div>
        <label className="rotulo" htmlFor="justificativa">
          Justificativa{" "}
          <span className="meta" style={{ fontWeight: 400, fontSize: 14 }}>
            ({exige && para ? `obrigatória para ${ROTULO_ALERTA[para]}` : "opcional para Em análise"})
          </span>
        </label>
        <textarea
          id="justificativa"
          className="inp"
          value={justificativa}
          onChange={(e) => setJustificativa(e.target.value)}
          aria-invalid={erros.justificativa ? true : undefined}
          aria-describedby={idsDescricao}
          placeholder={exige ? "Explique o que foi verificado." : undefined}
        />
        {erros.justificativa && (
          <p id="just-erro" className="erro-campo">
            {erros.justificativa}
          </p>
        )}
      </div>
      <div>
        <BotaoEnviar pendente={pendente} textoPendente="Salvando…">
          Salvar decisão
        </BotaoEnviar>
      </div>
    </form>
  );
}
