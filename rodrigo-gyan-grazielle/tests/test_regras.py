from datetime import date

import pytest

from validador.modelos import Empresa
from validador.regras import avaliar_situacao


def _empresa(situacao: str) -> Empresa:
    return Empresa(
        razao_social="Distribuidora Sul Ltda",
        situacao=situacao,
        data_abertura=date(2022, 11, 1),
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
