"""Achados na API (T14): todos os disponíveis, só para quem fez login (CS07, CS08)."""

import pytest

from conftest import gravar, registro
from desapega.dados.repositorio_json import RepositorioJSON
from desapega.web.sessao import UsuarioAtual


@pytest.fixture
def repositorio(tmp_path):
    """30 disponíveis (1 a 30 de novembro) e 1 indisponível mais recente."""
    caminho = tmp_path / "anuncios.json"
    anuncios = [
        registro(f"n{dia:02d}", publicado_em=f"2026-11-{dia:02d}T10:00:00+00:00")
        for dia in range(1, 31)
    ]
    anuncios.append(registro("oculto", publicado_em="2026-12-01T10:00:00+00:00",
                             disponivel=False))
    gravar(caminho, anuncios)
    return RepositorioJSON(caminho)


def test_cs08_achados_sem_login_401(subir_servidor, repositorio):
    """Sem login, a lista completa não sai da API. O padrão do servidor é negar."""
    cliente = subir_servidor(repositorio)  # sem usuario_atual: ninguém está logado
    resposta = cliente("/api/achados")

    assert resposta.status == 401
    assert resposta.json() == {"erro": "Não autorizado."}
    assert "n01" not in resposta.corpo


def test_cs07_achados_com_login_200(subir_servidor, repositorio):
    """Com login, os 30 disponíveis, do mais novo ao mais antigo, sem o indisponível."""
    def logado(requisicao):
        return UsuarioAtual(id="u-0001")

    cliente = subir_servidor(repositorio, usuario_atual=logado)
    resposta = cliente("/api/achados")

    assert resposta.status == 200
    ids = [card["id"] for card in resposta.json()["produtos"]]
    assert ids == [f"n{dia:02d}" for dia in range(30, 0, -1)]
