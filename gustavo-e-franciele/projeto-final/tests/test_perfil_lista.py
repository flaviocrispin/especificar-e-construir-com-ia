"""Perfil em lista, com uma tela para cada parte (CA11.1 a CA11.3, revisão D25).

Pedido do Gustavo em 16/12, com o app do iFood como referência: Veículo,
Combustível, Seus aplicativos, Seus turnos e Suas metas, cada um na sua tela.
"""

import re
from decimal import Decimal

import pytest

from fechaturno import contas, repositorio, validacao
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil

SECOES = ("veiculo", "combustivel", "aplicativos", "turnos", "metas")


def html(resposta):
    return resposta.get_data(as_text=True)


@pytest.fixture
def ana(conn):
    return contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")


@pytest.fixture
def cliente(conn, ana):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    cliente = aplicacao.test_client()
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = ana
    return cliente


@pytest.fixture
def completo(conn, ana):
    """Perfil com tudo preenchido."""
    repositorio.salvar_perfil(
        conn, ana, Perfil(Decimal("40"), Decimal("6.00"), Decimal("1.30"), Decimal("25.00")),
        validacao.Veiculo("moto", "Crosser 150"),
    )
    repositorio.salvar_apps(conn, ana, ["iFood", "Keeta"])
    repositorio.salvar_meta_semana(conn, ana, Decimal("700"))
    return ana


# Lista (CA11.1)
def test_perfil_e_uma_lista_das_cinco_partes_na_ordem(cliente):
    pagina = html(cliente.get("/perfil"))

    posicoes = [pagina.index(f'href="/perfil/{secao}"') for secao in SECOES]
    assert posicoes == sorted(posicoes)
    for titulo in ("Veículo", "Combustível", "Seus aplicativos", "Seus turnos", "Suas metas"):
        assert f"<strong>{titulo}</strong>" in pagina
    assert 'name="consumo"' not in pagina  # nenhum campo na lista
    assert 'href="/como-usar"' in pagina and 'action="/sair"' in pagina


def test_lista_mostra_o_que_falta(cliente):
    pagina = html(cliente.get("/perfil"))

    assert '<small class="falta">Falta preencher</small>' in pagina
    assert "<small>Moto</small>" in pagina


def test_lista_resume_o_que_esta_salvo(cliente, completo):
    pagina = html(cliente.get("/perfil"))

    assert "<small>Moto · Crosser 150</small>" in pagina
    assert "<small>40 km/l · R$ 6,00 o litro</small>" in pagina
    assert "<small>iFood, Keeta</small>" in pagina
    assert "<small>Manhã, almoço, janta e madrugada</small>" in pagina
    assert "<small>R$ 1,30/km · R$ 25,00/h · R$ 700,00/semana</small>" in pagina
    assert "Falta preencher" not in pagina


# Telas de cada parte (CA11.2)
@pytest.mark.parametrize("secao, titulo", [
    ("veiculo", "Veículo"), ("combustivel", "Combustível"), ("aplicativos", "Seus aplicativos"),
    ("turnos", "Seus turnos"), ("metas", "Suas metas"),
])
def test_cada_parte_tem_tela_propria(cliente, completo, secao, titulo):
    pagina = html(cliente.get(f"/perfil/{secao}"))

    assert f"<h1>{titulo}</h1>" in pagina
    assert f'<form class="formulario" method="post" action="/perfil/{secao}">' in pagina
    assert '<a class="voltar" href="/perfil">' in pagina
    assert ">Salvar</button>" in pagina
    assert 'aria-current="page">Perfil' in pagina


def test_parte_que_nao_existe(cliente):
    assert cliente.get("/perfil/outra").status_code == 404


def test_salvar_volta_para_a_lista_com_salvo(cliente):
    resposta = cliente.post("/perfil/combustivel", data={"consumo": "40", "preco_combustivel": "6,00"})

    assert resposta.headers["Location"] == "/perfil"
    assert '<p class="aviso">Salvo</p>' in html(cliente.get("/perfil"))


def test_salvar_o_combustivel_mantem_as_metas(cliente, conn, completo):
    cliente.post("/perfil/combustivel", data={"consumo": "38", "preco_combustivel": "6,50"})

    assert repositorio.obter_perfil(conn, completo) == Perfil(
        Decimal("38"), Decimal("6.50"), Decimal("1.30"), Decimal("25.00"))
    assert repositorio.obter_veiculo(conn, completo) == validacao.Veiculo("moto", "Crosser 150")


def test_salvar_o_veiculo_nao_mexe_no_combustivel(cliente, conn, completo):
    cliente.post("/perfil/veiculo", data={"tipo_veiculo": "carro", "apelido": "Onix"})

    assert repositorio.obter_veiculo(conn, completo) == validacao.Veiculo("carro", "Onix")
    assert repositorio.obter_perfil(conn, completo).consumo == Decimal("40")


# Metas (CA11.3, CA12.1)
def test_metas_antes_do_combustivel_levam_ao_combustivel(cliente):
    resposta = cliente.get("/perfil/metas")

    assert resposta.headers["Location"] == "/perfil/combustivel"
    assert "Preencha o combustível antes das metas" in html(cliente.get("/perfil/combustivel"))


def test_salvar_as_metas_com_a_da_semana(cliente, conn, completo):
    cliente.post("/perfil/metas", data={"minimo_km": "1,40", "meta_hora": "", "meta_semana": "800"})

    perfil = repositorio.obter_perfil(conn, completo)
    assert (perfil.minimo_km, perfil.meta_hora) == (Decimal("1.40"), None)
    assert perfil.consumo == Decimal("40")
    assert repositorio.obter_meta_semana(conn, completo) == Decimal("800")
    assert 'name="meta_semana" inputmode="decimal" value="800"' in html(cliente.get("/perfil/metas"))


def test_meta_da_semana_invalida_nao_salva_nada(cliente, conn, completo):
    resposta = cliente.post("/perfil/metas", data={"minimo_km": "1,40", "meta_hora": "", "meta_semana": "-1"})

    pagina = html(resposta)
    assert "Meta da semana: precisa ser maior que zero" in pagina
    assert 'name="minimo_km" inputmode="decimal" value="1,40"' in pagina
    assert repositorio.obter_perfil(conn, completo).minimo_km == Decimal("1.30")
    assert repositorio.obter_meta_semana(conn, completo) == Decimal("700")


def test_apagar_as_metas(cliente, conn, completo):
    cliente.post("/perfil/metas", data={"minimo_km": "", "meta_hora": "", "meta_semana": ""})

    perfil = repositorio.obter_perfil(conn, completo)
    assert (perfil.minimo_km, perfil.meta_hora) == (None, None)
    assert repositorio.obter_meta_semana(conn, completo) is None


def test_validar_combustivel_e_metas():
    assert validacao.validar_combustivel("40", "6,00") == (Decimal("40"), Decimal("6.00"))
    assert validacao.validar_metas("1,30", "", "700") == (Decimal("1.30"), None, Decimal("700"))
    with pytest.raises(ValueError, match="Consumo \\(km/l\\): precisa ser maior que zero"):
        validacao.validar_combustivel("0", "6,00")


# Tutorial (D22, D25): a lista explica e manda para o combustível
def test_tutorial_na_lista_aponta_o_combustivel(cliente):
    pagina = html(cliente.get("/perfil"))

    assert [int(n) for n in re.findall(r'data-tour="(\d+)"', pagina)] == [1, 2]
    assert pagina.index('data-tour="2"') < pagina.index('href="/perfil/combustivel"') < pagina.index('href="/perfil/aplicativos"')
