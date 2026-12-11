"""R2: rodízio de vencedores (H12).

Ordena as cotações por (encerrada_em, id) e corta em trechos consecutivos com o mesmo
grupo de participantes. Um trecho gera alerta quando tem pelo menos R2_MIN_COTACOES
cotações, o grupo tem pelo menos R2_MIN_FORNECEDORES fornecedores, nenhum vencedor se
repete em sequência e todos do grupo venceram ao menos uma vez.
"""
from itertools import groupby

from .. import config
from ..modelos import Alerta, Cotacao


def detectar_rodizio(cotacoes: list[Cotacao], vencedores: dict[str, str | None]) -> list[Alerta]:
    com_vencedor = [c for c in cotacoes if vencedores.get(c.id) is not None]
    ordenadas = sorted(com_vencedor, key=lambda c: (c.encerrada_em, c.id))

    alertas = []
    for grupo, trecho in groupby(ordenadas, key=lambda c: c.participantes):
        trecho = list(trecho)
        if len(trecho) < config.R2_MIN_COTACOES or len(grupo) < config.R2_MIN_FORNECEDORES:
            continue
        ordem = [vencedores[c.id] for c in trecho]
        sem_repeticao = all(a != b for a, b in zip(ordem, ordem[1:]))
        todos_venceram = set(ordem) == grupo
        if sem_repeticao and todos_venceram:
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
