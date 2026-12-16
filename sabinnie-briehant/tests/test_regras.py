"""Testes das regras puras. Valores esperados tirados de docs/spec.md, calculados à mão."""
from decimal import Decimal

import pytest

from radar.modelos import Faixa, Porte
from radar.regras import faixa, pontos_capital, pontos_porte


# --- 2.5 Faixas de aderência (HS4) -------------------------------------------

@pytest.mark.parametrize(
    "score, esperada",
    [(0, Faixa.BAIXA), (49, Faixa.BAIXA), (50, Faixa.MEDIA),
     (70, Faixa.MEDIA), (71, Faixa.ALTA), (100, Faixa.ALTA)],
)
def test_faixa_por_score(score, esperada):
    assert faixa(score) is esperada


# --- R2 Capacidade financeira: porte e capital social ------------------------




@pytest.mark.parametrize(
    "porte, esperado", [(Porte.DEMAIS, 15), (Porte.EPP, 8), (Porte.ME, 3)]
)
def test_porte_pontos(porte, esperado):
    assert pontos_porte(porte) == esperado


@pytest.mark.parametrize(
    "capital, esperado",
    [("10000000.00", 10), ("12000000", 10), ("9999999.99", 7), ("1000000.00", 7),
     ("999999.99", 4), ("100000.00", 4), ("99999.99", 1), ("50000", 1)],
)
def test_capital_pontos_nas_fronteiras(capital, esperado):
    assert pontos_capital(Decimal(capital)) == esperado
