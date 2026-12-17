"""Histórico: consulta direta sobre as versões, sem log separado.

O "antes" de cada versão é a versão anterior da mesma faixa_chave. Como nada
é editado no lugar, o histórico é completo por construção.
"""

from dataclasses import dataclass
from datetime import datetime

from frete.modelo import Operacao
from frete.sobreposicao import cep_cruza
from frete.unidades import fmt_faixa


@dataclass(frozen=True)
class EntradaFaixa:
    """Uma mudança numa faixa: criação, alteração ou substituição.

    antes e depois são pares (valor_centavos, prazo_dias); antes é None numa
    criação.
    """

    seq: int
    quando: datetime
    autor_id: str
    modalidade: str
    operacao: Operacao
    faixa_chave: str
    faixa_texto: str
    cep_ini: int
    cep_fim: int
    antes: tuple | None
    depois: tuple | None
    vigente_desde: datetime
    lote_id: str | None


@dataclass(frozen=True)
class EntradaLote:
    """Um reajuste em lote, como uma única entrada que se abre nas faixas alteradas."""

    seq: int
    quando: datetime
    autor_id: str
    modalidade: str
    lote_id: str
    regra: dict
    faixas_alteradas: int
    vigente_desde: datetime
    itens: tuple


def _entradas_de_faixa(estado):
    """Uma entrada por versão, com o antes vindo da versão anterior da faixa."""
    anteriores = {}
    entradas = []
    for v in sorted(estado.versoes, key=lambda v: v.seq):
        anterior = anteriores.get(v.faixa_chave)
        entradas.append(
            EntradaFaixa(
                seq=v.seq,
                quando=v.registrado_em,
                autor_id=v.autor_id,
                modalidade=v.modalidade,
                operacao=v.operacao,
                faixa_chave=v.faixa_chave,
                faixa_texto=fmt_faixa(v.cep_ini, v.cep_fim, v.peso_ini_g, v.peso_fim_g),
                cep_ini=v.cep_ini,
                cep_fim=v.cep_fim,
                antes=None
                if anterior is None or anterior.excluida
                else (anterior.valor_centavos, anterior.prazo_dias),
                depois=None if v.excluida else (v.valor_centavos, v.prazo_dias),
                vigente_desde=v.vigente_desde,
                lote_id=v.lote_id,
            )
        )
        anteriores[v.faixa_chave] = v
    return entradas


def _passa(entrada, modalidade, cep_ini, cep_fim, desde, ate):
    """A entrada atende a todos os filtros informados.

    CEP: a faixa cruza com o trecho; um lote entra se alguma faixa dele cruza.
    Período: limites inclusos.
    """
    if modalidade is not None and entrada.modalidade != modalidade:
        return False
    if desde is not None and entrada.quando < desde:
        return False
    if ate is not None and entrada.quando > ate:
        return False
    if cep_ini is not None:
        faixas = entrada.itens if isinstance(entrada, EntradaLote) else (entrada,)
        if not any(cep_cruza(f.cep_ini, f.cep_fim, cep_ini, cep_fim) for f in faixas):
            return False
    return True


def listar(repo, modalidade=None, cep_ini=None, cep_fim=None, desde=None, ate=None):
    """O histórico, da mudança mais recente para a mais antiga.

    As versões de um mesmo reajuste em lote viram uma única EntradaLote; as
    outras, uma EntradaFaixa cada. Filtros opcionais: modalidade, trecho de
    CEP (cep_ini a cep_fim) e período (desde até ate).
    """
    estado = repo.carregar()
    soltas, por_lote = [], {}
    for entrada in _entradas_de_faixa(estado):
        if entrada.lote_id is None:
            soltas.append(entrada)
        else:
            por_lote.setdefault(entrada.lote_id, []).append(entrada)

    lotes = [
        EntradaLote(
            seq=max(i.seq for i in por_lote[lote.id]),
            quando=lote.criado_em,
            autor_id=lote.autor_id,
            modalidade=lote.modalidade,
            lote_id=lote.id,
            regra=lote.regra,
            faixas_alteradas=lote.faixas_alteradas,
            vigente_desde=lote.vigente_desde,
            itens=tuple(por_lote[lote.id]),
        )
        for lote in estado.lotes
        if lote.id in por_lote
    ]
    entradas = [
        e
        for e in soltas + lotes
        if _passa(e, modalidade, cep_ini, cep_fim, desde, ate)
    ]
    return sorted(entradas, key=lambda e: e.seq, reverse=True)
