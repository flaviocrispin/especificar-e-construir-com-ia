"""Regras puras de pontuação (docs/spec.md, seção 2)."""
from radar.modelos import Faixa


def faixa(score: int) -> Faixa:
    """2.5: 0-49 baixa, 50-70 média, 71-100 alta."""
    if score >= 71:
        return Faixa.ALTA
    if score >= 50:
        return Faixa.MEDIA
    return Faixa.BAIXA
