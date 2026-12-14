"use client";

import type { AcessoDemo } from "@/lib/servidor/acoes/tipos";
import { iniciais, nomeDoRotulo, ROTULO_PAPEL } from "@/lib/ui/perfisDemo";

/**
 * Lista de perfis de demonstração (H17) que abre a partir do botão do login. A tela só conhece id, rótulo e papel:
 * e-mail e senha ficam no servidor.
 */
export function ListaPerfisDemo({ perfis, onEscolher, desativado }: { perfis: AcessoDemo[]; onEscolher: (a: AcessoDemo) => void; desativado?: boolean }) {
  return (
    <ul className="demo-lista" aria-label="Perfis de demonstração" id="perfis-demo">
      {perfis.map((a) => {
        const nome = nomeDoRotulo(a.rotulo);
        return (
          <li key={a.id}>
            <button type="button" className="seletor-item" onClick={() => onEscolher(a)} disabled={desativado}>
              <span className={`avatar avatar-p av-${a.papel}`} aria-hidden="true">
                {iniciais(nome)}
              </span>
              <span className="seletor-quem">
                <span className="seletor-nome">{nome}</span>
                <span className="seletor-papel">{ROTULO_PAPEL[a.papel]}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
