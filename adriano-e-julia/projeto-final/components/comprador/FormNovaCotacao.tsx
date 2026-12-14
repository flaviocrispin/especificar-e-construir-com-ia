"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { criarCotacao } from "@/lib/servidor/acoes/comprador";
import type { Categoria, FornecedorResumo } from "@/lib/servidor/acoes/tipos";
import { executar, mensagemGeral } from "@/lib/ui/acao";
import { useFocoNoErro } from "@/lib/ui/foco";
import { campoParaIso } from "@/lib/ui/formatar";
import { Aviso } from "@/components/ui/Aviso";
import { BotaoEnviar } from "@/components/ui/BotaoEnviar";
import { Campo } from "@/components/ui/Campo";

type LinhaItem = { chave: number; descricao: string; quantidade: string };

/** "40" → 40; qualquer outra coisa → 0, para o servidor devolver o erro do campo. */
function paraQuantidade(texto: string): number {
  const t = texto.trim();
  return /^\d+$/.test(t) ? Number(t) : 0;
}

/** H3: título, categoria, prazo, itens dinâmicos e pelo menos 2 convidados. Quem valida é o servidor. */
export function FormNovaCotacao({ categorias, fornecedores }: { categorias: Categoria[]; fornecedores: FornecedorResumo[] }) {
  const router = useRouter();
  const proxima = useRef(1);
  const [titulo, setTitulo] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [prazo, setPrazo] = useState("");
  const [itens, setItens] = useState<LinhaItem[]>([{ chave: 0, descricao: "", quantidade: "" }]);
  const [convidados, setConvidados] = useState<string[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const formRef = useFocoNoErro(erros, geral, pendente);

  function adicionar() {
    setItens((l) => [...l, { chave: proxima.current++, descricao: "", quantidade: "" }]);
  }
  function remover(chave: number) {
    setItens((l) => l.filter((i) => i.chave !== chave));
    // os erros dos itens são indexados pela posição, que mudou
    setErros((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith("itens."))));
  }
  function mudarItem(chave: number, campo: "descricao" | "quantidade", valor: string) {
    setItens((l) => l.map((i) => (i.chave === chave ? { ...i, [campo]: valor } : i)));
  }
  function alternar(id: string) {
    setConvidados((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    const entrada = {
      titulo: titulo.trim(),
      categoriaId,
      prazo: campoParaIso(prazo),
      itens: itens.map((i) => ({ descricao: i.descricao.trim(), quantidade: paraQuantidade(i.quantidade) })),
      fornecedorIds: fornecedores.map((f) => f.id).filter((id) => convidados.includes(id)),
    };
    iniciar(async () => {
      const r = await executar(() => criarCotacao(entrada));
      if (!r.ok) {
        setErros(r.erros);
        setGeral(mensagemGeral(r) ?? "Corrija os campos indicados.");
        return;
      }
      router.push(`/comprador/cotacoes/${r.dados.id}`);
      router.refresh();
    });
  }

  return (
    <form ref={formRef} className="pilha form-numerado" style={{ gap: 24 }} onSubmit={enviar} noValidate>
      {geral && (
        <Aviso tipo="erro">
          <p>
            <strong>A cotação não foi criada.</strong> {geral}
          </p>
        </Aviso>
      )}

      <section className="folha folha-pad pilha" aria-labelledby="dados-titulo">
        <h2 id="dados-titulo" className="sub">
          Dados gerais
        </h2>
        <Campo id="cot-titulo" rotulo="Título" value={titulo} onChange={(e) => setTitulo(e.target.value)} erro={erros.titulo} />
        <div className="grade-2">
          <div>
            <label className="rotulo" htmlFor="cot-categoria">
              Categoria
            </label>
            <select
              id="cot-categoria"
              className="inp"
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              aria-invalid={erros.categoriaId ? true : undefined}
              aria-describedby={erros.categoriaId ? "cot-categoria-erro cot-categoria-ajuda" : "cot-categoria-ajuda"}
            >
              <option value="">Escolha uma categoria</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
            {erros.categoriaId && (
              <p id="cot-categoria-erro" className="erro-campo">
                {erros.categoriaId}
              </p>
            )}
            <p id="cot-categoria-ajuda" className="ajuda">
              A análise de possível conluio compara cotações da mesma categoria.
            </p>
          </div>
          <Campo
            id="cot-prazo"
            rotulo="Prazo para propostas"
            type="datetime-local"
            value={prazo}
            onChange={(e) => setPrazo(e.target.value)}
            erro={erros.prazo}
            ajuda="Informe no horário do seu computador; o Bid Shield exibe o prazo no horário de Brasília. As propostas ficam lacradas até lá."
          />
        </div>
      </section>

      <section className="folha folha-pad pilha" aria-labelledby="itens-titulo">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h2 id="itens-titulo" className="sub">
            Itens
          </h2>
          <p className="meta" aria-live="polite">
            {itens.length === 1 ? "1 item" : `${itens.length} itens`}
          </p>
        </div>
        {erros.itens && (
          <p id="cot-itens-erro" className="erro-campo" role="alert">
            {erros.itens}
          </p>
        )}
        {itens.map((item, n) => {
          const erroDesc = erros[`itens.${n}.descricao`];
          const erroQtd = erros[`itens.${n}.quantidade`];
          return (
            <div
              key={item.chave}
              role="group"
              aria-label={`Item ${n + 1}`}
              style={{ display: "grid", gridTemplateColumns: "minmax(0, 4fr) minmax(0, 1.4fr) auto", gap: "10px 12px", alignItems: "start" }}
            >
              <Campo
                id={`item-${item.chave}-desc`}
                rotulo={<span className={n === 0 ? undefined : "so-leitor"}>Descrição</span>}
                aria-label={`Descrição do item ${n + 1}`}
                value={item.descricao}
                onChange={(e) => mudarItem(item.chave, "descricao", e.target.value)}
                erro={erroDesc}
              />
              <Campo
                id={`item-${item.chave}-qtd`}
                rotulo={<span className={n === 0 ? undefined : "so-leitor"}>Quantidade (un)</span>}
                aria-label={`Quantidade do item ${n + 1}`}
                inputMode="numeric"
                className="num"
                value={item.quantidade}
                onChange={(e) => mudarItem(item.chave, "quantidade", e.target.value)}
                erro={erroQtd}
              />
              <button
                type="button"
                className="btn-q"
                style={{ marginTop: n === 0 ? 27 : 0 }}
                onClick={() => remover(item.chave)}
                disabled={itens.length === 1}
                aria-label={`Remover item ${n + 1}`}
              >
                Remover
              </button>
            </div>
          );
        })}
        <div>
          <button type="button" className="btn btn-s" onClick={adicionar}>
            Adicionar item
          </button>
        </div>
      </section>

      <fieldset
        className="folha folha-pad pilha"
        style={{ margin: 0 }}
        aria-describedby={erros.fornecedorIds ? "cot-conv-erro cot-conv-ajuda" : "cot-conv-ajuda"}
      >
        <legend className="sub" style={{ float: "left", width: "100%", padding: 0 }}>
          Fornecedores convidados
        </legend>
        <p id="cot-conv-ajuda" className="meta">
          Só os convidados veem a cotação e podem enviar proposta. Mínimo de 2. {convidados.length} selecionado{convidados.length === 1 ? "" : "s"}.
        </p>
        <div className="grade-2" style={{ gap: 10 }}>
          {fornecedores.map((f) => (
            <label key={f.id} className="opcao">
              <input type="checkbox" checked={convidados.includes(f.id)} onChange={() => alternar(f.id)} />
              {f.razaoSocial}
            </label>
          ))}
        </div>
        {erros.fornecedorIds && (
          <p id="cot-conv-erro" className="erro-campo">
            {erros.fornecedorIds}
          </p>
        )}
        {convidados.length === 2 && <p className="ajuda">Com só 2 propostas possíveis, a regra de preços próximos (R3) não se aplica.</p>}
      </fieldset>

      <div className="acoes">
        <Link href="/comprador" className="btn btn-s">
          Cancelar
        </Link>
        <BotaoEnviar pendente={pendente} textoPendente="Criando cotação…">
          Criar cotação
        </BotaoEnviar>
      </div>
    </form>
  );
}
