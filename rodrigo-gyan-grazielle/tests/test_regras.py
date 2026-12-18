from datetime import date

import pytest

from validador.modelos import Empresa
from validador.regras import avaliar_situacao, avaliar_tempo_abertura

HOJE = date(2026, 12, 10)


def _empresa(situacao: str = "ATIVA", data_abertura: date = date(2022, 11, 1)) -> Empresa:
    return Empresa(
        razao_social="Distribuidora Sul Ltda",
        situacao=situacao,
        data_abertura=data_abertura,
        cnae_principal="4647801",
        cnaes_secundarios=(),
    )


# T07 — Regra de situação cadastral (CA-02.1)


def test_situacao_ativa_passa_sem_motivo():
    assert avaliar_situacao(_empresa("ATIVA")) is None


@pytest.mark.parametrize(
    "situacao, motivo",
    [
        ("SUSPENSA", "Situação cadastral: SUSPENSA (exigido: ATIVA)"),
        ("INAPTA", "Situação cadastral: INAPTA (exigido: ATIVA)"),
        ("BAIXADA", "Situação cadastral: BAIXADA (exigido: ATIVA)"),
        ("NULA", "Situação cadastral: NULA (exigido: ATIVA)"),
    ],
)
def test_situacao_diferente_de_ativa_gera_motivo(situacao, motivo):
    assert avaliar_situacao(_empresa(situacao)) == motivo


# T08 — Regra de tempo de abertura (CA-01.3, CA-02.2)


@pytest.mark.parametrize(
    "data_abertura",
    [
        date(2026, 6, 13),  # exatamente 180 dias (CA-01.3)
        date(2024, 6, 13),
    ],
)
def test_aberta_ha_180_dias_ou_mais_passa_sem_motivo(data_abertura):
    assert avaliar_tempo_abertura(_empresa(data_abertura=data_abertura), HOJE) is None


@pytest.mark.parametrize(
    "data_abertura, motivo",
    [
        (date(2026, 6, 14), "Empresa aberta há 179 dias (mínimo: 180 dias)"),  # CA-02.2
        (date(2026, 9, 11), "Empresa aberta há 90 dias (mínimo: 180 dias)"),  # CA-02.4
    ],
)
def test_aberta_ha_menos_de_180_dias_gera_motivo(data_abertura, motivo):
    assert avaliar_tempo_abertura(_empresa(data_abertura=data_abertura), HOJE) == motivo
