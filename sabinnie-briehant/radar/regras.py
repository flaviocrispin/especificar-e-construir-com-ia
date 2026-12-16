"""Regras puras de pontuação (docs/spec.md, seção 2)."""
from datetime import date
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


def anos_completos(abertura: date, referencia: date) -> int:
    """R3: anos completos até a data de referência.

    O ano se completa no dia do aniversário da abertura. Quem abriu em 29/02
    completa o ano em 01/03 nos anos não bissextos (docs/plan.md, decisão 2).
    """
    anos = referencia.year - abertura.year
    if (referencia.month, referencia.day) < (abertura.month, abertura.day):
        anos -= 1
    return anos


def pontos_maturidade(anos: int) -> int:
    """R3: 10+ -> 15; 5 a 9 -> 10; 2 a 4 -> 5; 0 a 1 -> 0."""
    if anos >= 10:
        return 15
    if anos >= 5:
        return 10
    if anos >= 2:
        return 5
    return 0
