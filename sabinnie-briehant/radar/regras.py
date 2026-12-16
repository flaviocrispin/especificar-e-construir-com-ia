"""Regras puras de pontuação (docs/spec.md, seção 2)."""
from decimal import Decimal

from radar.modelos import Faixa, Porte

_PONTOS_PORTE = {Porte.DEMAIS: 15, Porte.EPP: 8, Porte.ME: 3}


def faixa(score: int) -> Faixa:
    """2.5: 0-49 baixa, 50-70 média, 71-100 alta."""
    if score >= 71:
        return Faixa.ALTA
    if score >= 50:
        return Faixa.MEDIA
    return Faixa.BAIXA


def pontos_porte(porte: Porte) -> int:
    """R2: Demais 15, EPP 8, ME 3."""
    return _PONTOS_PORTE[porte]


def pontos_capital(capital: Decimal) -> int:
    """R2: >= 10 mi -> 10; >= 1 mi -> 7; >= 100 mil -> 4; abaixo -> 1."""
    if capital >= Decimal("10000000"):
        return 10
    if capital >= Decimal("1000000"):
        return 7
    if capital >= Decimal("100000"):
        return 4
    return 1
