"""Testes da SPEC-001 (consulta à Receita Federal).

A chamada HTTP é sempre simulada: nenhum teste chama a BrasilAPI real.
"""
from datetime import date
from unittest.mock import MagicMock, patch

import pytest
import requests

from validador.brasilapi import CnpjNaoEncontrado, FalhaConsulta, buscar_empresa
from validador.modelos import Empresa


RESPOSTA_PAPELARIA = {
    "razao_social": "PAPELARIA HORIZONTE LTDA",
    "descricao_situacao_cadastral": "ATIVA",
    "data_inicio_atividade": "2020-07-14",
    "cnae_fiscal": 4789099,
    "cnaes_secundarios": [{"codigo": 4647801, "descricao": "Comércio atacadista de artigos de escritório e de papelaria"}],
}


REMOVER = object()


def resposta_brasilapi(**sobrescritas):
    """Resposta de sucesso da Papelaria Horizonte (CA-01.1), com campos trocados ou removidos.

    Passe um campo com o valor REMOVER para tirá-lo da resposta.
    """
    corpo = dict(RESPOSTA_PAPELARIA)
    for campo, valor in sobrescritas.items():
        if valor is REMOVER:
            corpo.pop(campo, None)
        else:
            corpo[campo] = valor
    return corpo


def resposta_http(status=200, corpo=None):
    resposta = MagicMock()
    resposta.status_code = status
    resposta.json.return_value = corpo
    return resposta


# T01: contrato da chamada
@patch("validador.brasilapi.requests.get")
def test_consulta_a_receita_uma_unica_vez_com_timeout_de_10_segundos(get):
    get.return_value = resposta_http(200, resposta_brasilapi())

    buscar_empresa("12345678000195")

    get.assert_called_once()
    args, kwargs = get.call_args
    assert args[0] == "https://brasilapi.com.br/api/cnpj/v1/12345678000195"
    assert kwargs["timeout"] == 10


# T04: só o 404 confirmado vira CNPJ não encontrado (CA-02.1, CA-02.2)
@patch("validador.brasilapi.requests.get")
def test_404_que_confirma_cnpj_inexistente_vira_cnpj_nao_encontrado(get):
    get.return_value = resposta_http(404, {"message": "CNPJ 99888777000100 não encontrado."})

    with pytest.raises(CnpjNaoEncontrado):
        buscar_empresa("99888777000100")


@pytest.mark.parametrize("corpo", [{}, {"message": "Not Found"}], ids=["json_vazio", "sem_confirmacao"])
@patch("validador.brasilapi.requests.get")
def test_404_sem_confirmacao_vira_falha_com_erro_404(get, corpo):
    get.return_value = resposta_http(404, corpo)

    with pytest.raises(FalhaConsulta) as erro:
        buscar_empresa("99888777000100")

    assert erro.value.causa == "A Receita Federal não respondeu corretamente (erro 404). Tente novamente."


@patch("validador.brasilapi.requests.get")
def test_404_com_corpo_que_nao_e_json_vira_falha_com_erro_404(get):
    resposta = resposta_http(404)
    resposta.json.side_effect = ValueError("não é JSON")
    get.return_value = resposta

    with pytest.raises(FalhaConsulta) as erro:
        buscar_empresa("99888777000100")

    assert erro.value.causa == "A Receita Federal não respondeu corretamente (erro 404). Tente novamente."


# T02: dados da empresa (CA-01.1)
@patch("validador.brasilapi.requests.get")
def test_entrega_os_dados_da_empresa(get):
    get.return_value = resposta_http(200, resposta_brasilapi())

    empresa = buscar_empresa("12345678000195")

    assert empresa == Empresa(
        razao_social="PAPELARIA HORIZONTE LTDA",
        situacao="ATIVA",
        data_abertura=date(2020, 7, 14),
        cnae_principal="4789099",
        cnaes_secundarios=("4647801",),
    )


# T03: CNAEs secundários em qualquer quantidade (CA-01.2, CA-01.3)
QUINZE_SECUNDARIOS = [
    4639702, 4641901, 4642701, 4643501, 4644301, 4645101, 4646001, 4649401,
    4649402, 4649404, 4649405, 4649406, 4649407, 4649409, 4647801,
]


@pytest.mark.parametrize(
    "secundarios, esperado",
    [
        ([{"codigo": 0, "descricao": ""}], ()),
        ([], ()),
        ([{"codigo": c} for c in QUINZE_SECUNDARIOS], tuple(str(c) for c in QUINZE_SECUNDARIOS)),
    ],
    ids=["codigo_zero_sem_secundarios", "lista_vazia", "quinze_secundarios"],
)
@patch("validador.brasilapi.requests.get")
def test_entrega_os_cnaes_secundarios_em_qualquer_quantidade(get, secundarios, esperado):
    get.return_value = resposta_http(200, resposta_brasilapi(cnaes_secundarios=secundarios))

    empresa = buscar_empresa("13579246000101")

    assert empresa.cnaes_secundarios == esperado
    assert len(empresa.cnaes_secundarios) == len(esperado)


@patch("validador.brasilapi.requests.get")
def test_cnae_com_zero_a_esquerda_fica_com_7_digitos(get):
    get.return_value = resposta_http(200, resposta_brasilapi(cnae_fiscal=111301, cnaes_secundarios=[{"codigo": 113000}]))

    empresa = buscar_empresa("11222333000181")

    assert empresa.cnae_principal == "0111301"
    assert empresa.cnaes_secundarios == ("0113000",)


# T05: tempo limite e sem conexão (CA-03.1, CA-03.4)
@pytest.mark.parametrize(
    "erro, causa",
    [
        (requests.Timeout(), "Tempo limite atingido: a Receita Federal não respondeu em 10 segundos."),
        (requests.ConnectionError(), "Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente."),
        (requests.exceptions.SSLError(), "Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente."),
    ],
    ids=["tempo_limite", "sem_conexao", "certificado_invalido"],
)
@patch("validador.brasilapi.requests.get")
def test_falha_de_rede_vira_falha_com_causa(get, erro, causa):
    get.side_effect = erro

    with pytest.raises(FalhaConsulta) as falha:
        buscar_empresa("22111000000100")

    assert falha.value.causa == causa


@patch("validador.brasilapi.requests.get")
def test_tempo_limite_nao_tenta_de_novo(get):
    get.side_effect = requests.Timeout()

    with pytest.raises(FalhaConsulta):
        buscar_empresa("22111000000100")

    get.assert_called_once()


# T06: limite de consultas e erro da Receita (CA-03.2, CA-03.3)
@pytest.mark.parametrize(
    "status, causa",
    [
        (429, "Limite de consultas à Receita Federal atingido. Aguarde alguns minutos."),
        (503, "A Receita Federal não respondeu corretamente (erro 503). Tente novamente."),
        (500, "A Receita Federal não respondeu corretamente (erro 500). Tente novamente."),
        (400, "A Receita Federal não respondeu corretamente (erro 400). Tente novamente."),
    ],
    ids=["429_limite", "503_fora_do_ar", "500_erro_interno", "400_outro_erro"],
)
@patch("validador.brasilapi.requests.get")
def test_status_de_erro_vira_falha_com_causa(get, status, causa):
    get.return_value = resposta_http(status, {"message": "erro"})

    with pytest.raises(FalhaConsulta) as falha:
        buscar_empresa("44333222000100")

    assert falha.value.causa == causa


# T07: resposta que não pode ser lida (CA-03.5)
@patch("validador.brasilapi.requests.get")
def test_corpo_que_nao_e_json_vira_falha(get):
    resposta = resposta_http(200)
    resposta.json.side_effect = ValueError("não é JSON")
    get.return_value = resposta

    with pytest.raises(FalhaConsulta) as falha:
        buscar_empresa("12345678000195")

    assert falha.value.causa == "A resposta da Receita Federal não pôde ser lida."


@patch("validador.brasilapi.requests.get")
def test_json_que_nao_e_objeto_vira_falha(get):
    get.return_value = resposta_http(200, [])

    with pytest.raises(FalhaConsulta) as falha:
        buscar_empresa("12345678000195")

    assert falha.value.causa == "A resposta da Receita Federal não pôde ser lida."


# T08: dado obrigatório ausente ou inválido (CA-04.1 a CA-04.3)
@pytest.mark.parametrize(
    "sobrescritas, causa",
    [
        ({"data_inicio_atividade": REMOVER}, "A resposta da Receita Federal veio sem a data de abertura."),
        ({"data_inicio_atividade": None}, "A resposta da Receita Federal veio sem a data de abertura."),
        ({"data_inicio_atividade": "2020-13-45"}, "A resposta da Receita Federal veio sem a data de abertura."),
        ({"razao_social": ""}, "A resposta da Receita Federal veio sem a razão social."),
        ({"razao_social": "   "}, "A resposta da Receita Federal veio sem a razão social."),
        ({"razao_social": REMOVER}, "A resposta da Receita Federal veio sem a razão social."),
        ({"descricao_situacao_cadastral": ""}, "A resposta da Receita Federal veio sem a situação cadastral."),
        ({"cnae_fiscal": REMOVER}, "A resposta da Receita Federal veio sem os CNAEs."),
        ({"cnae_fiscal": 0}, "A resposta da Receita Federal veio sem os CNAEs."),
        ({"cnae_fiscal": None}, "A resposta da Receita Federal veio sem os CNAEs."),
        ({"cnae_fiscal": "47A9099"}, "A resposta da Receita Federal veio sem os CNAEs."),
    ],
    ids=[
        "sem_data", "data_nula", "data_invalida",
        "razao_social_vazia", "razao_social_em_branco", "sem_razao_social",
        "situacao_vazia",
        "sem_cnae_principal", "cnae_principal_zero", "cnae_principal_nulo", "cnae_principal_invalido",
    ],
)
@patch("validador.brasilapi.requests.get")
def test_dado_obrigatorio_ausente_vira_falha_com_a_informacao(get, sobrescritas, causa):
    get.return_value = resposta_http(200, resposta_brasilapi(**sobrescritas))

    with pytest.raises(FalhaConsulta) as falha:
        buscar_empresa("66555444000100")

    assert falha.value.causa == causa


@patch("validador.brasilapi.requests.get")
def test_com_dois_dados_faltando_informa_so_o_primeiro_na_ordem(get):
    get.return_value = resposta_http(200, resposta_brasilapi(data_inicio_atividade=REMOVER, razao_social=""))

    with pytest.raises(FalhaConsulta) as falha:
        buscar_empresa("66555444000100")

    assert falha.value.causa == "A resposta da Receita Federal veio sem a razão social."


@pytest.mark.parametrize(
    "secundarios",
    ["4647801", [4647801], [{"codigo": "46X7801"}]],
    ids=["texto", "lista_de_numeros", "codigo_invalido"],
)
@patch("validador.brasilapi.requests.get")
def test_cnaes_secundarios_em_formato_inesperado_vira_resposta_ilegivel(get, secundarios):
    get.return_value = resposta_http(200, resposta_brasilapi(cnaes_secundarios=secundarios))

    with pytest.raises(FalhaConsulta) as falha:
        buscar_empresa("12345678000195")

    assert falha.value.causa == "A resposta da Receita Federal não pôde ser lida."


# T09: log sem corpo e sem sócios (Invariante 6)
@patch("validador.brasilapi.requests.get")
def test_log_registra_url_e_status_mas_nunca_o_corpo_nem_os_socios(get, caplog):
    corpo = resposta_brasilapi(qsa=[{"nome_socio": "FULANO DE TAL", "qualificacao_socio": "Sócio-Administrador"}])
    get.return_value = resposta_http(200, corpo)

    with caplog.at_level("INFO", logger="validador.brasilapi"):
        empresa = buscar_empresa("12345678000195")

    log = caplog.text
    assert "https://brasilapi.com.br/api/cnpj/v1/12345678000195" in log
    assert "200" in log
    assert "FULANO DE TAL" not in log
    assert "PAPELARIA HORIZONTE LTDA" not in log
    assert not any("socio" in campo or "qsa" in campo for campo in vars(empresa))
