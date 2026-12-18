from datetime import date

import pytest

from validador.modelos import Empresa, TipoCompra
from validador.regras import (
    AvaliacaoRamo,
    avaliar_ramo,
    avaliar_situacao,
    avaliar_tempo_abertura,
)

HOJE = date(2026, 12, 10)

# Tipos do tipos_compra.toml (T01), com os CNAEs já normalizados.
MATERIAL_ESCRITORIO = TipoCompra(
    "material_escritorio", "Material de escritório", frozenset({"4761003", "4647801"})
)
INFORMATICA = TipoCompra("informatica", "Informática", frozenset({"4751201", "4651601"}))

# Secundários da Atacadista Multisetor (CA-01.4), como no protótipo: só o último é aceito.
SECUNDARIOS_ATACADISTA = (
    "4693100", "4649499", "4689399", "4672900", "4679699",
    "4741500", "4744099", "4753900", "4755502", "4759899",
    "4763601", "4772500", "4789099", "5211799", "4647801",
)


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


# T09 — Regra de ramo (CA-01.1, CA-01.2, CA-01.4, CA-02.3)


def _empresa_cnaes(principal: str, secundarios: tuple[str, ...] = ()) -> Empresa:
    return Empresa(
        razao_social="Empresa de Teste Ltda",
        situacao="ATIVA",
        data_abertura=date(2022, 11, 1),
        cnae_principal=principal,
        cnaes_secundarios=secundarios,
    )


@pytest.mark.parametrize(
    "empresa, tipo, esperado",
    [
        pytest.param(
            _empresa_cnaes("4751201"),
            INFORMATICA,
            AvaliacaoRamo(motivo=None, cnae="4751201", principal=True),
            id="CA-01.1-principal",
        ),
        pytest.param(
            _empresa_cnaes("4789099", ("4647801",)),
            MATERIAL_ESCRITORIO,
            AvaliacaoRamo(motivo=None, cnae="4647801", principal=False),
            id="CA-01.2-secundario",
        ),
        pytest.param(
            _empresa_cnaes("4639701", SECUNDARIOS_ATACADISTA),
            MATERIAL_ESCRITORIO,
            AvaliacaoRamo(motivo=None, cnae="4647801", principal=False),
            id="CA-01.4-15-secundarios",
        ),
        pytest.param(
            _empresa_cnaes("4789099", ("4647801",)),
            INFORMATICA,
            AvaliacaoRamo(
                motivo="Nenhum CNAE da empresa atende ao tipo de compra Informática",
                cnae=None,
                principal=None,
            ),
            id="CA-02.3-nenhum-cnae",
        ),
    ],
)
def test_avaliar_ramo(empresa, tipo, esperado):
    assert avaliar_ramo(empresa, tipo) == esperado
