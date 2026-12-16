"""Tutorial guiado dentro do app (pedido do Gustavo, revisão D22).

O tutorial passa pelas telas de verdade, destacando um campo por vez. Quem faz
o destaque é o static/tutorial.js; aqui conferimos o que o servidor entrega:
o jeito de começar, os pontos marcados em cada tela e a ordem deles.
"""

import re
from decimal import Decimal

import pytest

from fechaturno import contas, repositorio
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil


@pytest.fixture
def app_teste(conn):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    return aplicacao


@pytest.fixture
def ana(conn):
    return contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")


@pytest.fixture
def logado(app_teste, ana):
    cliente = app_teste.test_client()
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = ana
    return cliente


def html(resposta):
    return resposta.get_data(as_text=True)


def passos(pagina):
    """Números de data-tour na ordem em que aparecem na página."""
    return [int(n) for n in re.findall(r'data-tour="(\d+)"', pagina)]


def test_como_usar_tem_o_botao_de_comecar_o_tutorial(logado):
    pagina = html(logado.get("/como-usar"))

    assert 'href="/perfil?tutorial=1"' in pagina
    assert "Começar o tutorial" in pagina


def test_sem_login_o_tutorial_comeca_pelo_cadastro(app_teste):
    assert 'href="/criar-conta?tutorial=1"' in html(app_teste.test_client().get("/como-usar"))


def test_cadastro_vindo_do_tutorial_continua_nele(app_teste, conn):
    cliente = app_teste.test_client()
    assert 'name="tutorial" value="1"' in html(cliente.get("/criar-conta?tutorial=1"))

    resposta = cliente.post("/criar-conta", data={
        "nome": "Bia", "tipo_veiculo": "carro", "email": "bia@exemplo.com", "senha": "senha1234", "tutorial": "1",
    })

    assert resposta.headers["Location"] == "/perfil?tutorial=1"


def test_perfil_novo_convida_para_o_tutorial(logado):
    pagina = html(logado.get("/perfil"))

    assert '<section class="cartao convite-tutorial">' in pagina
    assert 'href="/perfil?tutorial=1"' in pagina


def test_convite_some_depois_que_o_perfil_e_salvo(logado, conn, ana):
    repositorio.salvar_perfil(conn, ana, Perfil(Decimal("40"), Decimal("6.00")))

    assert "convite-tutorial" not in html(logado.get("/perfil"))


def test_todas_as_telas_carregam_o_script_do_tutorial(logado):
    for caminho in ("/perfil", "/perfil/combustivel", "/manutencao", "/como-usar"):
        assert "tutorial.js" in html(logado.get(caminho)), caminho


@pytest.mark.parametrize(
    "caminho, quantidade, proxima",
    [
        ("/perfil/combustivel", 3, "/manutencao"),  # D25: o tutorial passa pela tela do combustível
        ("/manutencao", 3, "/turnos/novo"),
    ],
)
def test_cada_tela_marca_os_passos_em_ordem(logado, conn, ana, caminho, quantidade, proxima):
    pagina = html(logado.get(caminho))

    assert passos(pagina) == list(range(1, quantidade + 1))
    assert f'data-tour-proxima="{proxima}"' in pagina
    assert pagina.count("data-tour-texto=") == quantidade


def test_fechar_turno_e_resultado_tambem_tem_passos(logado, conn, ana):
    repositorio.salvar_perfil(conn, ana, Perfil(Decimal("40"), Decimal("6.00"), Decimal("1.30"), Decimal("25")))

    pagina = html(logado.get("/turnos/novo"))
    assert passos(pagina) == [1, 2, 3, 4]

    resposta = logado.post("/turnos/novo", data={
        "data": "2026-12-11", "inicio": "18:00", "fim": "23:00", "app": ["iFood"], "valor_app": ["180"],
        "corridas_app": ["20"], "km_inicial": "12000", "km_final": "12120",
    })
    resultado = html(logado.get(resposta.headers["Location"]))
    assert passos(resultado) == [1, 2, 3]
    assert "data-tour-fim" in resultado  # a última tela encerra o tutorial
