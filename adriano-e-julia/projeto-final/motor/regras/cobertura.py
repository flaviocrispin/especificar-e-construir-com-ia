"""R1: proposta de cobertura (H11).

Gera alerta para o fornecedor que participou de pelo menos R1_MIN_PARTICIPACOES cotações,
nunca venceu e, em pelo menos R1_PROPORCAO_MINIMA delas, ficou entre R1_FAIXA_MIN e
R1_FAIXA_MAX acima do vencedor (extremos inclusos).
"""
from collections import defaultdict
from decimal import Decimal

from .. import config
from ..modelos import Alerta, Cotacao

_QUATRO_CASAS = Decimal("0.0001")


def detectar_cobertura(cotacoes: list[Cotacao], vencedores: dict[str, str | None]) -> list[Alerta]:
    participacoes = defaultdict(list)  # fornecedor -> [(cotacao, diferenca)]
    venceu = set()

    for c in sorted(cotacoes, key=lambda c: (c.encerrada_em, c.id)):
        vencedor = vencedores.get(c.id)
        total_vencedor = next((p.total_centavos for p in c.propostas if p.fornecedor_id == vencedor), None)
        if total_vencedor is None:
            continue  # sem vencedor (ou vencedor fora das propostas): fica fora da detecção
        venceu.add(vencedor)
        for p in c.propostas:
            diferenca = (Decimal(p.total_centavos) - total_vencedor) / total_vencedor
            participacoes[p.fornecedor_id].append((c.id, diferenca))

    alertas = []
    for fornecedor in sorted(participacoes):
        lista = participacoes[fornecedor]
        if fornecedor in venceu or len(lista) < config.R1_MIN_PARTICIPACOES:
            continue
        na_faixa = [d for _, d in lista if config.R1_FAIXA_MIN <= d <= config.R1_FAIXA_MAX]
        if len(na_faixa) < len(lista) * config.R1_PROPORCAO_MINIMA:
            continue
        media = sum(na_faixa) / len(na_faixa)
        alertas.append(Alerta(
            regra="R1",
            fornecedores=(fornecedor,),
            cotacoes=tuple(cid for cid, _ in lista),
            evidencias={
                "participacoes": len(lista),
                "na_faixa": len(na_faixa),
                "diferenca_media_na_faixa": str(media.quantize(_QUATRO_CASAS)),
                "min_participacoes": config.R1_MIN_PARTICIPACOES,
                "proporcao_minima": str(config.R1_PROPORCAO_MINIMA),
                "faixa_min": str(config.R1_FAIXA_MIN),
                "faixa_max": str(config.R1_FAIXA_MAX),
            },
        ))
    return alertas
