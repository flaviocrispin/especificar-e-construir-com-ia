"""Falhas de leitura do arquivo viram ErroDeArmazenamento (T10, CS21)."""

import pytest

from conftest import gravar, registro
from desapega.dados.repositorio_json import ErroDeArmazenamento, RepositorioJSON


def _ausente(caminho):
    pass  # não cria o arquivo


def _json_invalido(caminho):
    caminho.write_text('{"versao": 1, "anuncios": [', encoding="utf-8")


def _sem_titulo(caminho):
    sem_titulo = registro("a-0001")
    del sem_titulo["titulo"]
    gravar(caminho, [registro("a-0002"), sem_titulo])


def _versao_2(caminho):
    gravar(caminho, [registro("a-0001")], versao=2)


@pytest.mark.parametrize(
    "preparar",
    [_ausente, _json_invalido, _sem_titulo, _versao_2],
    ids=["arquivo-ausente", "json-invalido", "anuncio-sem-titulo", "versao-2"],
)
def test_cs21_erro_de_armazenamento(tmp_path, preparar):
    """Qualquer falha vira ErroDeArmazenamento, sem lista pela metade.

    A mensagem não pode mostrar o caminho do arquivo (vai parar na tela ou no
    log público). A causa original fica em __cause__ para o log interno.
    """
    caminho = tmp_path / "anuncios.json"
    preparar(caminho)

    with pytest.raises(ErroDeArmazenamento) as erro:
        RepositorioJSON(caminho).listar()

    assert str(tmp_path) not in str(erro.value)
    assert "anuncios.json" not in str(erro.value)
    assert erro.value.__cause__ is not None
