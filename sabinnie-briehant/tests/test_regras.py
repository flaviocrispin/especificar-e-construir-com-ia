"""Testes das regras puras. Valores esperados tirados de docs/spec.md, calculados à mão."""
from datetime import date
from decimal import Decimal

import pytest

from radar.modelos import Faixa, Porte
from radar.regras import (
    anos_completos,
    faixa,
    pontos_capital,
    pontos_maturidade,
    pontos_porte,
)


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


# --- R3 Maturidade operacional -------------------------------------------------

REF = date(2026, 12, 16)


@pytest.mark.parametrize(
    "abertura, referencia, anos",
    [
        (date(2016, 12, 16), REF, 10),               # completa no dia do aniversário
        (date(2016, 12, 17), REF, 9),                # um dia antes do aniversário
        (date(2008, 3, 10), REF, 18),
        (date(2026, 12, 16), REF, 0),
        (date(2020, 2, 29), date(2021, 2, 28), 0),   # 29/02: ainda não completou
        (date(2020, 2, 29), date(2021, 3, 1), 1),    # 29/02: completa em 01/03
    ],
)
def test_anos_completos(abertura, referencia, anos):
    assert anos_completos(abertura, referencia) == anos


@pytest.mark.parametrize(
    "anos, esperado",
    [(25, 15), (10, 15), (9, 10), (5, 10), (4, 5), (2, 5), (1, 0), (0, 0)],
)
def test_maturidade_pontos(anos, esperado):
    assert pontos_maturidade(anos) == esperado
