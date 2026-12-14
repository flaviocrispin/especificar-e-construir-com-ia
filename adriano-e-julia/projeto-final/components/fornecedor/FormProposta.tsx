"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { salvarProposta } from "@/lib/servidor/acoes/fornecedor";
import type { CotacaoDoFornecedor } from "@/lib/servidor/acoes/tipos";
import { executar, mensagemGeral } from "@/lib/ui/acao";
import { useFocoNoErro } from "@/lib/ui/foco";
import { centavosParaCampo, formatarCentavos, formatarDataHora, reaisParaCentavos } from "@/lib/ui/formatar";
import { Aviso } from "@/components/ui/Aviso";
import { BotaoEnviar } from "@/components/ui/BotaoEnviar";
import { Campo } from "@/components/ui/Campo";

const FORMATO = "Use o formato 1.234,56";

/**
 * H6 e H7: preço unitário de cada item mais o frete, editável até o prazo. A prévia do total é só
 * uma prévia; o total oficial é o que a ação devolve (calculado no servidor).
 */
export function FormProposta({ cotacaoId, cotacao }: { cotacaoId: string; cotacao: CotacaoDoFornecedor }) {
  const router = useRouter();
  const existente = cotacao.minhaProposta;
  const [precos, setPrecos] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      cotacao.itens.map((it) => {
        const p = existente?.precos.find((x) => x.itemId === it.id);
        return [it.id, p ? centavosParaCampo(p.precoUnitarioCentavos) : ""];
      }),
    ),
  );
  const [frete, setFrete] = useState(existente ? centavosParaCampo(existente.freteCentavos) : "");
  const [registrada, setRegistrada] = useState(existente ? { total: existente.totalCentavos, em: existente.atualizadaEm } : null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const formRef = useFocoNoErro(erros, geral, pendente);
  const encerrada = cotacao.status === "encerrada";

  const centavosItens = cotacao.itens.map((it) => ({ it, c: reaisParaCentavos(precos[it.id] ?? "") }));
  const centavosFrete = reaisParaCentavos(frete);
  const previa =
    centavosItens.every((x) => x.c !== null) && centavosFrete !== null
      ? centavosItens.reduce((soma, x) => soma + x.it.quantidade * (x.c as number), 0) + centavosFrete
      : null;

  function enviar(e: FormEvent) {
    e.preventDefault();
    setAviso(null);
    const locais: Record<string, string> = {};
    for (const { it, c } of centavosItens) if (c === null) locais[`precos.${it.id}`] = FORMATO;
    if (centavosFrete === null) locais.freteCentavos = FORMATO;
    if (Object.keys(locais).length > 0) {
      setErros(locais);
      setGeral("Confira os valores indicados.");
      return;
    }
    const entrada = {
      cotacaoId,
      precos: centavosItens.map(({ it, c }) => ({ itemId: it.id, precoUnitarioCentavos: c as number })),
      freteCentavos: centavosFrete as number,
    };
    iniciar(async () => {
      const r = await executar(() => salvarProposta(entrada));
      if (!r.ok) {
        setErros(r.erros);
        setGeral(mensagemGeral(r) ?? "Confira os valores indicados.");
        // Erro geral (ex.: o prazo passou com a tela aberta): relê a página, que passa a mostrar o resultado.
        if (r.erros.geral || r.mensagem) router.refresh();
        return;
      }
      setErros({});
      setGeral(null);
      setAviso(registrada ? "Alteração salva. A proposta continua lacrada até o prazo." : "Proposta enviada. Ela fica lacrada até o prazo.");
      setRegistrada({ total: r.dados.totalCentavos, em: r.dados.atualizadaEm });
      router.refresh();
    });
  }

  return (
    <form ref={formRef} className="pilha" style={{ gap: 20 }} onSubmit={enviar} noValidate>
      {encerrada && (
        <Aviso tipo="atencao">
          <p>Prazo encerrado. A proposta não pode mais ser enviada nem alterada.</p>
        </Aviso>
      )}
      {geral && (
        <Aviso tipo="erro">
          <p>{geral}</p>
        </Aviso>
      )}
      {aviso && (
        <Aviso tipo="ok">
          <p>{aviso}</p>
        </Aviso>
      )}
      <fieldset disabled={encerrada || pendente} className="folha rolagem" style={{ margin: 0, padding: 0 }}>
        <legend className="so-leitor">Preços da proposta</legend>
        <table className="tbl">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col" className="dir">Quantidade</th>
              <th scope="col" className="dir" style={{ width: 180 }}>
                Preço unitário (R$)
              </th>
              <th scope="col" className="dir">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {centavosItens.map(({ it, c }) => (
              <tr key={it.id}>
                <td>{it.descricao}</td>
                <td className="dir">{it.quantidade.toLocaleString("pt-BR")} un</td>
                <td className="dir">
                  <Campo
                    id={`preco-${it.id}`}
                    rotulo={<span className="so-leitor">Preço unitário de {it.descricao}</span>}
                    inputMode="decimal"
                    placeholder="0,00"
                    className="inp-dinheiro"
                    value={precos[it.id] ?? ""}
                    onChange={(e) => setPrecos((p) => ({ ...p, [it.id]: e.target.value }))}
                    erro={erros[`precos.${it.id}`]}
                  />
                </td>
                <td className="dir">{c !== null ? formatarCentavos(it.quantidade * c) : "—"}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={2}>
                <label htmlFor="frete" style={{ fontWeight: 600 }}>
                  Frete
                </label>
              </td>
              <td className="dir">
                <input
                  id="frete"
                  className="inp inp-dinheiro"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={frete}
                  onChange={(e) => setFrete(e.target.value)}
                  aria-invalid={erros.freteCentavos ? true : undefined}
                  aria-describedby={erros.freteCentavos ? "frete-erro" : undefined}
                />
                {erros.freteCentavos && (
                  <p id="frete-erro" className="erro-campo">
                    {erros.freteCentavos}
                  </p>
                )}
              </td>
              <td className="dir">{centavosFrete !== null ? formatarCentavos(centavosFrete) : "—"}</td>
            </tr>
          </tbody>
        </table>
      </fieldset>

      <div className="linha-flex" style={{ justifyContent: "space-between", alignItems: "stretch" }}>
        {!encerrada && (
          <div className="folha folha-pad" style={{ flex: "1 1 260px" }}>
            <p className="meta" style={{ fontSize: 14 }}>
              Prévia do total
            </p>
            <p className="num" style={{ margin: 0, fontSize: 24, fontWeight: 700 }} aria-live="polite">
              {previa !== null ? formatarCentavos(previa) : "—"}
            </p>
            <p className="ajuda">Calculada na tela, só para conferência. O total oficial é calculado no servidor ao salvar.</p>
          </div>
        )}
        {registrada && (
          <section className="folha folha-pad" style={{ flex: "1 1 260px", borderColor: "var(--carimbo)" }} aria-label="Proposta registrada">
            <p className="meta" style={{ fontSize: 14 }}>
              Total registrado
            </p>
            <p className="num" style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>
              {formatarCentavos(registrada.total)}
            </p>
            <p className="ajuda">Última alteração: {formatarDataHora(registrada.em)}. Lacrada até o prazo.</p>
          </section>
        )}
      </div>

      {!encerrada && (
        <div className="acoes">
          <BotaoEnviar pendente={pendente} textoPendente={registrada ? "Salvando…" : "Enviando proposta…"}>
            {registrada ? "Salvar alteração" : "Enviar proposta"}
          </BotaoEnviar>
        </div>
      )}
    </form>
  );
}
