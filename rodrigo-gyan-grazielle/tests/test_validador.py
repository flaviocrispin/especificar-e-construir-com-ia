from datetime import date

import pytest

from validador.modelos import Empresa, Resultado, Status, TipoCompra
from validador.validador import validar

HOJE = date(2026, 12, 10)

# Tipos do tipos_compra.toml (T01), com os CNAEs já normalizados.
TIPOS = {
    "material_escritorio": TipoCompra(
        "material_escritorio", "Material de escritório", frozenset({"4761003", "4647801"})
    ),
    "informatica": TipoCompra("informatica", "Informática", frozenset({"4751201", "4651601"})),
    "limpeza": TipoCompra("limpeza", "Limpeza", frozenset({"4649408", "8121400"})),
}

# Empresas da spec (seção 5), como a SPEC-001 as entrega, indexadas pelos 14 dígitos.
EMPRESAS = {
    "11222333000181": Empresa(
        razao_social="Tech Norte Informática Ltda",
        situacao="ATIVA",
        data_abertura=date(2024, 6, 13),
        cnae_principal="4751201",
        cnaes_secundarios=(),
    ),
    "12345678000195": Empresa(
        razao_social="Papelaria Horizonte Ltda",
        situacao="ATIVA",
        data_abertura=date(2020, 7, 14),
        cnae_principal="4789099",
        cnaes_secundarios=("4647801",),
    ),
    "33444555000181": Empresa(
        razao_social="Limpa Bem Serviços Ltda",
        situacao="ATIVA",
        data_abertura=date(2026, 6, 13),
        cnae_principal="8121400",
        cnaes_secundarios=(),
    ),
    "13579246000101": Empresa(
        razao_social="Atacadista Multisetor Exemplo Ltda",
        situacao="ATIVA",
        data_abertura=date(2023, 8, 28),
        cnae_principal="4639701",
        # Como no protótipo: só o último secundário é aceito.
        cnaes_secundarios=(
            "4693100", "4649499", "4689399", "4672900", "4679699",
            "4741500", "4744099", "4753900", "4755502", "4759899",
            "4763601", "4772500", "4789099", "5211799", "4647801",
        ),
    ),
}


def buscar_empresa_dubla(cnpj: str) -> Empresa:
    """Dublê da SPEC-001: recebe os 14 dígitos e devolve a empresa da spec."""
    return EMPRESAS[cnpj]


def _validar(cnpj: str, chave_tipo: str) -> Resultado:
    return validar(cnpj, chave_tipo, TIPOS, buscar_empresa=buscar_empresa_dubla, hoje=HOJE)


# T10 — Fornecedor APTO de ponta a ponta (CA-01.1 a CA-01.4)


def test_tech_norte_apta_pelo_cnae_principal_resultado_completo():
    # CA-01.1
    assert _validar("11.222.333/0001-81", "informatica") == Resultado(
        status=Status.APTO,
        cnpj="11.222.333/0001-81",
        tipo_nome="Informática",
        razao_social="Tech Norte Informática Ltda",
        motivos=(),
        cnae_ramo="4751201",
        ramo_principal=True,
        causa=None,
    )


@pytest.mark.parametrize(
    "cnpj, chave_tipo, cnae_ramo, ramo_principal",
    [
        pytest.param("12.345.678/0001-95", "material_escritorio", "4647801", False, id="CA-01.2"),
        pytest.param("33.444.555/0001-81", "limpeza", "8121400", True, id="CA-01.3"),
        pytest.param("13.579.246/0001-01", "material_escritorio", "4647801", False, id="CA-01.4"),
    ],
)
def test_fornecedor_apto_com_o_ramo_atendido(cnpj, chave_tipo, cnae_ramo, ramo_principal):
    resultado = _validar(cnpj, chave_tipo)

    assert resultado.status == Status.APTO
    assert resultado.cnae_ramo == cnae_ramo
    assert resultado.ramo_principal is ramo_principal
