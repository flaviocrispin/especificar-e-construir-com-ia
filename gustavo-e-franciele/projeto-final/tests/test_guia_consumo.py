"""Guia "quanto meu veículo faz por litro" com desenhos, para moto e para carro (revisão D21).

Exemplos à mão: moto 312 km ÷ 7,8 l = 40 km/l; carro 420 km ÷ 35 l = 12 km/l.
"""

import pytest

from fechaturno import contas, repositorio, validacao
from fechaturno.app import criar_app


@pytest.fixture
def app_teste(conn):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    return aplicacao


def entrar(app_teste, conn, tipo):
    usuario_id = contas.criar_conta(conn, f"{tipo or 'sem'}@exemplo.com", "senha1234", "Ana", tipo_veiculo=tipo)
    cliente = app_teste.test_client()
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = usuario_id
    return cliente


def guia(pagina):
    inicio = pagina.index('id="guia-consumo"')
    return pagina[inicio:pagina.index("</details>", inicio)]


def test_moto_ve_o_guia_de_moto_com_seis_passos_desenhados(app_teste, conn):
    pagina = entrar(app_teste, conn, "moto").get("/perfil/combustivel").get_data(as_text=True)
    trecho = guia(pagina)

    assert '<ol class="passos-guia" data-veiculo="moto">' in pagina
    assert trecho.count("<figure") == 6
    assert trecho.count('role="img"') == 6
    assert "TRIP" in trecho
    assert "312 km ÷ 7,8 l = 40 km/l" in trecho


def test_carro_ve_o_guia_de_carro(app_teste, conn):
    pagina = entrar(app_teste, conn, "carro").get("/perfil/combustivel").get_data(as_text=True)
    trecho = guia(pagina)

    assert '<ol class="passos-guia" data-veiculo="carro">' in pagina
    assert "420 km ÷ 35 l = 12 km/l" in trecho
    assert "312 km" not in trecho


def test_conta_sem_veiculo_ve_o_guia_de_moto(app_teste, conn):
    pagina = entrar(app_teste, conn, None).get("/perfil/combustivel").get_data(as_text=True)

    assert '<ol class="passos-guia" data-veiculo="moto">' in pagina


def test_cada_desenho_tem_descricao_para_leitor_de_tela(app_teste, conn):
    trecho = guia(entrar(app_teste, conn, "moto").get("/perfil/combustivel").get_data(as_text=True))

    assert trecho.count('aria-label="') >= 6
    assert 'aria-label=""' not in trecho
