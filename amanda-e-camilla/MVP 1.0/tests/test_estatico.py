"""Páginas e arquivos estáticos (T17): acesso e caminhos seguros."""

import pytest

from desapega.dados.repositorio_json import RepositorioJSON
from desapega.web.sessao import UsuarioAtual


@pytest.fixture
def visitante(subir_servidor, arquivo_anuncios):
    return subir_servidor(RepositorioJSON(arquivo_anuncios))


@pytest.fixture
def logado(subir_servidor, arquivo_anuncios):
    return subir_servidor(
        RepositorioJSON(arquivo_anuncios),
        usuario_atual=lambda requisicao: UsuarioAtual(id="u-0001"),
    )


def test_inv10_pagina_inicial_publica(visitante):
    resposta = visitante("/")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "text/html; charset=utf-8"


def test_cs08_pagina_achados_redireciona_sem_login(visitante):
    resposta = visitante("/achados")

    assert resposta.status == 303
    assert resposta.cabecalhos["Location"] == "/entrar"


def test_cs07_pagina_achados_abre_com_login(logado):
    resposta = logado("/achados")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "text/html; charset=utf-8"


def test_foto_do_anuncio_servida(visitante):
    resposta = visitante("/fotos/a-0001-1.svg")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "image/svg+xml"


@pytest.mark.parametrize(
    "caminho",
    [
        "/estatico/../../dados/anuncios.json",
        "/estatico/..%2F..%2Fdados%2Fanuncios.json",
        "/estatico/%2e%2e/servidor.py",
        "/fotos/../anuncios.json",
        "/fotos/..%5Canuncios.json",
    ],
)
def test_estatico_bloqueia_caminho_com_ponto_ponto(visitante, caminho):
    """Nenhum arquivo fora de estatico/ e de dados/fotos/ pode ser lido."""
    resposta = visitante(caminho)

    assert resposta.status == 404
    assert "anuncios" not in resposta.corpo
    assert "import" not in resposta.corpo
