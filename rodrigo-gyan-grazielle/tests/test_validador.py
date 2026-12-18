from dataclasses import replace
from datetime import date

import pytest

from validador.brasilapi import CnpjNaoEncontrado, FalhaConsulta
from validador.modelos import Empresa, Resultado, Status, TipoCompra
from validador.validador import TipoCompraInvalido, validar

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
    "45987321000160": Empresa(
        razao_social="Comercial Vale Azul Ltda",
        situacao="BAIXADA",
        data_abertura=date(2026, 9, 11),
        cnae_principal="4711302",
        cnaes_secundarios=(),
    ),
    "77888999000181": Empresa(
        razao_social="Distribuidora Sul Ltda",
        situacao="SUSPENSA",
        data_abertura=date(2022, 11, 1),
        cnae_principal="4647801",
        cnaes_secundarios=(),
    ),
    "55666777000181": Empresa(
        razao_social="Nova Escrita Papelaria ME",
        situacao="ATIVA",
        data_abertura=date(2026, 6, 14),
        cnae_principal="4761003",
        cnaes_secundarios=(),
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


# T11 — Todos os motivos, na ordem (CA-02.1 a CA-02.4)


def test_comercial_vale_azul_inapta_com_os_tres_motivos_na_ordem():
    # CA-02.4
    resultado = _validar("45.987.321/0001-60", "informatica")

    assert resultado.status == Status.INAPTO
    assert resultado.motivos == (
        "Situação cadastral: BAIXADA (exigido: ATIVA)",
        "Empresa aberta há 90 dias (mínimo: 180 dias)",
        "Nenhum CNAE da empresa atende ao tipo de compra Informática",
    )


@pytest.mark.parametrize(
    "cnpj, chave_tipo, motivo",
    [
        pytest.param(
            "77.888.999/0001-81",
            "material_escritorio",
            "Situação cadastral: SUSPENSA (exigido: ATIVA)",
            id="CA-02.1-Distribuidora-Sul",
        ),
        pytest.param(
            "55.666.777/0001-81",
            "material_escritorio",
            "Empresa aberta há 179 dias (mínimo: 180 dias)",
            id="CA-02.2-Nova-Escrita",
        ),
        pytest.param(
            "12.345.678/0001-95",
            "informatica",
            "Nenhum CNAE da empresa atende ao tipo de compra Informática",
            id="CA-02.3-Papelaria-Horizonte",
        ),
    ],
)
def test_fornecedor_inapto_com_um_unico_motivo(cnpj, chave_tipo, motivo):
    resultado = _validar(cnpj, chave_tipo)

    assert resultado.status == Status.INAPTO
    assert resultado.motivos == (motivo,)


# T12 — CNPJ inválido não consulta a Receita (CA-03.1 a CA-03.4)


class ReceitaQueRegistra:
    """Dublê da SPEC-001 que anota cada CNPJ consultado."""

    def __init__(self):
        self.chamadas: list[str] = []

    def __call__(self, cnpj: str) -> Empresa:
        self.chamadas.append(cnpj)
        if cnpj not in EMPRESAS:
            raise AssertionError(f"A Receita foi consultada com o CNPJ {cnpj}")
        return EMPRESAS[cnpj]


@pytest.mark.parametrize(
    "cnpj",
    [
        pytest.param("12.345.678/0001-00", id="CA-03.2-digito-errado"),
        pytest.param("00000000000000", id="CA-03.3-sequencia-repetida"),
        pytest.param("1234567800019", id="CA-03.4-13-digitos"),
        pytest.param("123456780001950", id="CA-03.4-15-digitos"),
    ],
)
def test_cnpj_invalido_vira_inapto_sem_consultar_a_receita(cnpj):
    receita = ReceitaQueRegistra()

    resultado = validar(cnpj, "material_escritorio", TIPOS, buscar_empresa=receita, hoje=HOJE)

    assert resultado.status == Status.INAPTO
    assert resultado.motivos == ("CNPJ inválido",)
    assert resultado.razao_social is None
    assert receita.chamadas == []


def test_cnpj_invalido_devolve_o_cnpj_digitado_formatado():
    # CA-03.2
    receita = ReceitaQueRegistra()

    resultado = validar(
        "12.345.678/0001-00", "material_escritorio", TIPOS, buscar_empresa=receita, hoje=HOJE
    )

    assert resultado.cnpj == "12.345.678/0001-00"


def test_cnpj_com_e_sem_pontuacao_dao_o_mesmo_resultado():
    # CA-03.1
    assert _validar("12.345.678/0001-95", "material_escritorio") == _validar(
        "12345678000195", "material_escritorio"
    )


# T13 — Tipo de compra inexistente (CA-04.4)


def test_tipo_inexistente_lanca_erro_sem_consultar_a_receita():
    receita = ReceitaQueRegistra()

    with pytest.raises(TipoCompraInvalido) as erro:
        validar("11.222.333/0001-81", "moveis", TIPOS, buscar_empresa=receita, hoje=HOJE)

    assert str(erro.value) == "Tipo de compra inválido"
    assert receita.chamadas == []


# T14 — CNPJ não encontrado vira INAPTO (CA-05.1)


def receita_sem_o_cnpj(cnpj: str) -> Empresa:
    """Dublê da SPEC-001: a Receita confirma que o CNPJ não existe."""
    assert cnpj == "99888777000100"
    raise CnpjNaoEncontrado()


def test_cnpj_nao_encontrado_vira_inapto_sem_razao_social():
    resultado = validar(
        "99.888.777/0001-00", "informatica", TIPOS, buscar_empresa=receita_sem_o_cnpj, hoje=HOJE
    )

    assert resultado == Resultado(
        status=Status.INAPTO,
        cnpj="99.888.777/0001-00",
        tipo_nome="Informática",
        razao_social=None,
        motivos=("CNPJ não encontrado na Receita Federal",),
    )


# T15 — Falha na consulta vira NÃO VERIFICADO (CA-05.2, CA-05.3)


@pytest.mark.parametrize(
    "cnpj, chave_tipo, tipo_nome, causa",
    [
        pytest.param(
            "44.333.222/0001-00",
            "limpeza",
            "Limpeza",
            "Limite de consultas à Receita Federal atingido. Aguarde alguns minutos.",
            id="CA-05.2-limite-da-api",
        ),
        pytest.param(
            "22.111.000/0001-00",
            "material_escritorio",
            "Material de escritório",
            "A Receita Federal não respondeu corretamente (erro 503). Tente novamente.",
            id="CA-05.3-erro-503",
        ),
    ],
)
def test_falha_na_consulta_vira_nao_verificado_com_a_causa_intacta(
    cnpj, chave_tipo, tipo_nome, causa
):
    def receita_com_falha(_cnpj: str) -> Empresa:
        raise FalhaConsulta(causa)

    resultado = validar(cnpj, chave_tipo, TIPOS, buscar_empresa=receita_com_falha, hoje=HOJE)

    assert resultado == Resultado(
        status=Status.NAO_VERIFICADO,
        cnpj=cnpj,
        tipo_nome=tipo_nome,
        razao_social=None,
        motivos=(),
        causa=causa,
    )


# T16 — Data de abertura no futuro (CA-02.5)


def test_data_de_abertura_no_futuro_vira_nao_verificado_sem_aplicar_as_regras():
    # A Comercial Vale Azul do CA-02.4, mas aberta um dia depois da consulta.
    vale_azul_no_futuro = replace(EMPRESAS["45987321000160"], data_abertura=date(2026, 12, 11))

    def receita_com_data_futura(_cnpj: str) -> Empresa:
        return vale_azul_no_futuro

    resultado = validar(
        "45.987.321/0001-60",
        "informatica",
        TIPOS,
        buscar_empresa=receita_com_data_futura,
        hoje=HOJE,
    )

    assert resultado.status == Status.NAO_VERIFICADO
    assert resultado.motivos == ()
    assert resultado.razao_social is None
    assert resultado.causa == (
        "Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta."
    )


def test_abertura_no_dia_da_consulta_nao_e_inconsistente_e_segue_para_as_regras():
    # Limite do CA-02.5: só uma data posterior à consulta é inconsistente.
    vale_azul_aberta_hoje = replace(EMPRESAS["45987321000160"], data_abertura=HOJE)

    def receita_com_abertura_hoje(_cnpj: str) -> Empresa:
        return vale_azul_aberta_hoje

    resultado = validar(
        "45.987.321/0001-60",
        "informatica",
        TIPOS,
        buscar_empresa=receita_com_abertura_hoje,
        hoje=HOJE,
    )

    assert resultado.status == Status.INAPTO
    assert resultado.causa is None
    assert resultado.motivos == (
        "Situação cadastral: BAIXADA (exigido: ATIVA)",
        "Empresa aberta há 0 dias (mínimo: 180 dias)",
        "Nenhum CNAE da empresa atende ao tipo de compra Informática",
    )
