"""Os limites precisam ser exatamente os do PRD (seção Premissas)."""
from decimal import Decimal

from motor import config


def test_limites_r1_cobertura():
    assert config.R1_MIN_PARTICIPACOES == 5
    assert config.R1_PROPORCAO_MINIMA == Decimal("0.80")
    assert config.R1_FAIXA_MIN == Decimal("0.05")
    assert config.R1_FAIXA_MAX == Decimal("0.20")


def test_limites_r2_rodizio():
    assert config.R2_MIN_COTACOES == 6
    assert config.R2_MIN_FORNECEDORES == 3


def test_limites_r3_precos_proximos():
    assert config.R3_MIN_PROPOSTAS == 3
    assert config.R3_CV_MAXIMO == Decimal("0.01")
