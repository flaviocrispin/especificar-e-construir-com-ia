"""Vitrine pública na API (T13): até 8 cards, sem login (INV-10)."""

from urllib.parse import quote

import pytest

from conftest import gravar, registro
from desapega.dados.repositorio_json import RepositorioJSON


@pytest.fixture
def cliente(subir_servidor, tmp_path):
    """10 produtos de "Casa" (dias 1 a 10 de dezembro) e 1 livro mais antigo."""
    caminho = tmp_path / "anuncios.json"
    casas = [
        registro(f"c{dia:02d}", publicado_em=f"2026-12-{dia:02d}T10:00:00+00:00")
        for dia in range(1, 11)
    ]
    livro = registro("livro", publicado_em="2026-11-20T10:00:00+00:00", categoria="Livros")
    gravar(caminho, casas + [livro])
    return subir_servidor(RepositorioJSON(caminho))


def test_inv10_vitrine_publica_sem_login(cliente):
    """Sem login: 200 com os 8 mais recentes, do dia 10 ao dia 3."""
    resposta = cliente("/api/vitrine")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "application/json; charset=utf-8"
    ids = [card["id"] for card in resposta.json()["produtos"]]
    assert ids == [f"c{dia:02d}" for dia in range(10, 2, -1)]


def test_cs04_vitrine_por_categoria(cliente):
    """CS04: o livro é o 11º em "Tudo", mas aparece ao escolher "Livros"."""
    resposta = cliente("/api/vitrine?categoria=Livros")

    assert resposta.status == 200
    assert [card["id"] for card in resposta.json()["produtos"]] == ["livro"]


def test_vitrine_aceita_categoria_com_acento(cliente):
    """ "Eletrônicos" chega codificada na URL e precisa ser reconhecida."""
    resposta = cliente("/api/vitrine?categoria=" + quote("Eletrônicos"))

    assert resposta.status == 200
    assert resposta.json()["produtos"] == []


def test_vitrine_categoria_invalida_400(cliente):
    resposta = cliente("/api/vitrine?categoria=Carros")

    assert resposta.status == 400
    assert resposta.json() == {"erro": "Categoria inválida."}
