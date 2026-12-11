"""Testes das rotas e telas (front-end).

Os valores esperados são escritos à mão a partir dos exemplos do PRD e
conferidos no HTML da resposta, nunca chamando as funções do back-end.
"""

import pytest

from fechaturno.app import criar_app


@pytest.fixture
def app(conn):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    return aplicacao


@pytest.fixture
def cliente(app):
    return app.test_client()


def html(resposta):
    return resposta.get_data(as_text=True)


# F1: app Flask com layout base para celular


def test_tela_usa_o_layout_base_para_celular(cliente):
    resposta = cliente.get("/entrar")

    assert resposta.status_code == 200
    pagina = html(resposta)
    assert '<html lang="pt-BR">' in pagina
    assert 'name="viewport" content="width=device-width, initial-scale=1"' in pagina
    assert 'href="/static/estilo.css"' in pagina
    assert 'class="topo"' in pagina
    assert "FechaTurno" in pagina.replace("<span>", "").replace("</span>", "")


def test_estilo_css_e_servido(cliente):
    resposta = cliente.get("/static/estilo.css")

    assert resposta.status_code == 200
    assert ".cartao" in html(resposta)
    resposta.close()


def test_pagina_nao_tem_javascript(cliente):
    assert "<script" not in html(cliente.get("/entrar"))
