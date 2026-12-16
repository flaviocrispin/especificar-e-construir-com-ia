"""Testes das regras puras. Valores esperados tirados de docs/spec.md, calculados à mão."""
import pytest

from radar.modelos import Faixa
from radar.regras import faixa


# --- 2.5 Faixas de aderência (HS4) -------------------------------------------

@pytest.mark.parametrize(
    "score, esperada",
    [(0, Faixa.BAIXA), (49, Faixa.BAIXA), (50, Faixa.MEDIA),
     (70, Faixa.MEDIA), (71, Faixa.ALTA), (100, Faixa.ALTA)],
)
def test_faixa_por_score(score, esperada):
    assert faixa(score) is esperada
