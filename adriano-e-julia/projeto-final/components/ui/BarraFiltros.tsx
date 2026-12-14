"use client";

import { useId } from "react";

type Props = {
  filtros: { chave: string; rotulo: string; total: number }[];
  ativo: string;
  onFiltro: (chave: string) => void;
  busca: string;
  onBusca: (texto: string) => void;
  rotuloBusca: string;
  placeholder: string;
  onLimpar: () => void;
  /** Ex.: "2 de 5 cotações". */
  contador: string;
};

/** Cards de indicadores que filtram a lista, busca textual e "Limpar filtros". Só apresentação: não decide acesso. */
export function BarraFiltros({ filtros, ativo, onFiltro, busca, onBusca, rotuloBusca, placeholder, onLimpar, contador }: Props) {
  const idBusca = useId();
  const temFiltro = ativo !== filtros[0]?.chave || busca.trim() !== "";
  return (
    <div className="pilha" style={{ gap: 14 }}>
      <div className="filtros" role="group" aria-label="Filtrar por situação">
        {filtros.map((f) => (
          <button key={f.chave} type="button" className="cartao-num filtro" aria-pressed={f.chave === ativo} onClick={() => onFiltro(f.chave)}>
            <span className="filtro-rotulo">{f.rotulo}</span>
            <strong>{f.total}</strong>
          </button>
        ))}
      </div>
      <div className="barra-busca">
        <label htmlFor={idBusca} className="so-leitor">
          {rotuloBusca}
        </label>
        <input
          id={idBusca}
          type="search"
          className="inp"
          placeholder={placeholder}
          value={busca}
          onChange={(e) => onBusca(e.target.value)}
          autoComplete="off"
        />
        <button type="button" className="btn btn-s" onClick={onLimpar} disabled={!temFiltro}>
          Limpar filtros
        </button>
        <p className="meta" aria-live="polite" style={{ fontWeight: 600, marginLeft: "auto" }}>
          {contador}
        </p>
      </div>
    </div>
  );
}
