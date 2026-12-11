"""R2: rodízio de vencedores (H12).

Ordena as cotações por (encerrada_em, id) e corta em trechos consecutivos com o mesmo
grupo de participantes. Dentro de cada trecho, um vencedor repetido em sequência também
começa um trecho novo. Um trecho gera alerta quando tem pelo menos R2_MIN_COTACOES
cotações, o grupo tem pelo menos R2_MIN_FORNECEDORES fornecedores e todos do grupo
venceram ao menos uma vez nele.
"""
from itertools import groupby

from .. import config
from ..modelos import Alerta, Cotacao


def _cortar_em_repeticoes(trecho: list[Cotacao], vencedores: dict) -> list[list[Cotacao]]:
    """Divide o trecho onde o vencedor de uma cotação é o mesmo da anterior."""
    partes = [[trecho[0]]]
    for anterior, atual in zip(trecho, trecho[1:]):
        if vencedores[atual.id] == vencedores[anterior.id]:
            partes.append([])
        partes[-1].append(atual)
    return partes


def detectar_rodizio(cotacoes: list[Cotacao], vencedores: dict[str, str | None]) -> list[Alerta]:
    com_vencedor = [c for c in cotacoes if vencedores.get(c.id) is not None]
    ordenadas = sorted(com_vencedor, key=lambda c: (c.encerrada_em, c.id))

    alertas = []
    for grupo, por_grupo in groupby(ordenadas, key=lambda c: c.participantes):
        if len(grupo) < config.R2_MIN_FORNECEDORES:
            continue
        for trecho in _cortar_em_repeticoes(list(por_grupo), vencedores):
            ordem = [vencedores[c.id] for c in trecho]
            if len(trecho) < config.R2_MIN_COTACOES or set(ordem) != grupo:
                continue
            alertas.append(Alerta(
                regra="R2",
                fornecedores=tuple(sorted(grupo)),
                cotacoes=tuple(c.id for c in trecho),
                evidencias={
                    "tamanho_sequencia": len(trecho),
                    "vencedores": ordem,
                    "min_cotacoes": config.R2_MIN_COTACOES,
                    "min_fornecedores": config.R2_MIN_FORNECEDORES,
                },
            ))
    return alertas
