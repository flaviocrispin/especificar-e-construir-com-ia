"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { entrarComoDemo } from "@/lib/servidor/acoes/demo";
import { sair } from "@/lib/servidor/acoes/sessao";
import type { AcessoDemo, Papel } from "@/lib/servidor/acoes/tipos";
import { executar, mensagemGeral } from "@/lib/ui/acao";
import { ALCANCE_PAPEL, iniciais, nomeDoRotulo, perfisParaTroca, ROTULO_PAPEL } from "@/lib/ui/perfisDemo";

type Props = { nome: string | null; papel: Papel; acessos: AcessoDemo[] };

/**
 * Seletor de usuário do header. Trocar de perfil faz um novo login de demonstração pelo servidor
 * (entrarComoDemo grava o cookie), então as permissões vêm da sessão nova, nunca do botão clicado.
 */
export function SeletorUsuario({ nome, papel, acessos }: Props) {
  const router = useRouter();
  const idMenu = useId();
  const idAviso = useId();
  const botaoRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const [acao, setAcao] = useState<"trocar" | "sair" | null>(null);
  const [pedido, setPedido] = useState<AcessoDemo | null>(null);
  const perfis = perfisParaTroca(acessos);
  const exibido = nome ?? ROTULO_PAPEL[papel];
  const ehAtual = (a: AcessoDemo) => a.papel === papel && nomeDoRotulo(a.rotulo) === nome;
  // Conta real (fora da lista de demonstração, como um fornecedor que se cadastrou): a troca encerra a sessão dela.
  const contaReal = perfis.length > 0 && !acessos.some(ehAtual);

  useEffect(() => {
    if (!aberto) return;
    menuRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
    function fora(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node) && !botaoRef.current?.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  function fechar() {
    setAberto(false);
    setPedido(null);
    botaoRef.current?.focus();
  }

  function teclado(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      fechar();
      return;
    }
    if (e.key === "Tab") {
      setAberto(false);
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const itens = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
    const i = itens.indexOf(document.activeElement as HTMLElement);
    const proximo =
      e.key === "Home" ? 0 : e.key === "End" ? itens.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + itens.length) % itens.length;
    itens[proximo]?.focus();
  }

  function trocar(a: AcessoDemo) {
    if (ehAtual(a)) {
      fechar();
      return;
    }
    if (contaReal && pedido?.id !== a.id) {
      setPedido(a);
      return;
    }
    setPedido(null);
    setErro(null);
    setAcao("trocar");
    iniciar(async () => {
      const r = await executar(() => entrarComoDemo(a.id));
      if (!r.ok) {
        setErro(mensagemGeral(r) ?? "Acesso de demonstração indisponível");
        fechar();
        return;
      }
      setAberto(false);
      router.push(`/${r.dados.papel}`);
      router.refresh();
    });
  }

  function sairAgora() {
    setErro(null);
    setAcao("sair");
    iniciar(async () => {
      const r = await executar(() => sair());
      if (!r.ok) {
        setErro(mensagemGeral(r) ?? "Não foi possível sair.");
        fechar();
        return;
      }
      setAberto(false);
      router.push("/login");
      router.refresh();
    });
  }

  return (
    <div className="seletor">
      <button
        ref={botaoRef}
        type="button"
        className="seletor-botao"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? idMenu : undefined}
        onClick={() => {
          setErro(null);
          setPedido(null);
          setAberto((v) => !v);
        }}
      >
        <span className={`avatar av-${papel}`} aria-hidden="true">
          {iniciais(exibido)}
        </span>
        <span className="seletor-quem">
          <span className="seletor-nome">{exibido}</span>
          <span className="seletor-papel">{ROTULO_PAPEL[papel]}</span>
        </span>
        <span className="so-leitor">, trocar de usuário</span>
        <svg className="seletor-seta" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {aberto && (
        <div
          ref={menuRef}
          id={idMenu}
          role="menu"
          aria-label="Trocar de usuário"
          aria-describedby={contaReal ? idAviso : undefined}
          className="seletor-menu"
          onKeyDown={teclado}
          aria-busy={pendente}
        >
          {contaReal && (
            <p id={idAviso} className="seletor-alerta" aria-hidden="true">
              Você está na sua conta. Entrar como um perfil de demonstração encerra a sua sessão atual.
            </p>
          )}
          {perfis.length > 0 && (
            <>
              <p className="seletor-grupo" aria-hidden="true">
                Entrar como
              </p>
              {perfis.map((a) => {
                const nomePerfil = nomeDoRotulo(a.rotulo);
                const atual = ehAtual(a);
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={atual}
                    className="seletor-item"
                    tabIndex={-1}
                    disabled={pendente}
                    onClick={() => trocar(a)}
                  >
                    <span className={`avatar avatar-p av-${a.papel}`} aria-hidden="true">
                      {iniciais(nomePerfil)}
                    </span>
                    <span className="seletor-quem">
                      <span className="seletor-nome">{nomePerfil}</span>
                      <span className="seletor-papel">{ROTULO_PAPEL[a.papel]}</span>
                      <span className="seletor-alcance">{ALCANCE_PAPEL[a.papel]}</span>
                    </span>
                    {atual && (
                      <svg className="marcado" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                );
              })}
              {pedido && (
                <div className="seletor-confirma">
                  <p aria-live="polite">Entrar como {nomeDoRotulo(pedido.rotulo)} encerra a sua sessão atual.</p>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button type="button" role="menuitem" className="seletor-item seletor-item-p" tabIndex={-1} disabled={pendente} onClick={() => trocar(pedido)}>
                      {pendente && acao === "trocar" ? "Trocando…" : "Confirmar troca"}
                    </button>
                    <button type="button" role="menuitem" className="seletor-item" tabIndex={-1} disabled={pendente} onClick={() => setPedido(null)}>
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
              <p className="seletor-nota" aria-hidden="true">
                Perfis fictícios de demonstração.
              </p>
              <hr className="seletor-sep" />
            </>
          )}
          <button type="button" role="menuitem" className="seletor-item seletor-sair" tabIndex={-1} disabled={pendente} onClick={sairAgora}>
            {pendente && acao === "sair" ? "Saindo…" : "Sair"}
          </button>
        </div>
      )}
      {erro && (
        <p role="alert" className="aviso aviso-erro" style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", width: 300, margin: 0, zIndex: 31 }}>
          {erro}
        </p>
      )}
    </div>
  );
}
