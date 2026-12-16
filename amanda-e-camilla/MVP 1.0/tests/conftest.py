"""Fixtures compartilhadas pelos testes de arquivo, API e tela."""

import json

import pytest


def registro(id, publicado_em="2026-12-13T14:05:00+00:00", **mudancas):
    """Um anúncio no formato do arquivo JSON (plano, seção 1.1)."""
    dados = {
        "id": id,
        "titulo": f"Produto {id}",
        "descricao": "Descrição de teste",
        "categoria": "Casa",
        "condicao": "Seminovo",
        "modalidade": "venda",
        "preco_centavos": 8900,
        "preco_anterior_centavos": None,
        "local": "Pinheiros, SP",
        "fotos": [f"fotos/{id}-1.svg"],
        "disponivel": True,
        "publicado_em": publicado_em,
        "anunciante_id": "u-0001",
    }
    dados.update(mudancas)
    return dados


def gravar(caminho, anuncios, versao=1):
    """Grava o arquivo inteiro, como faria a funcionalidade de edição."""
    conteudo = {"versao": versao, "anuncios": anuncios}
    caminho.write_text(json.dumps(conteudo, ensure_ascii=False), encoding="utf-8")


@pytest.fixture
def arquivo_anuncios(tmp_path):
    """Caminho de um anuncios.json temporário, já com dois anúncios."""
    caminho = tmp_path / "anuncios.json"
    gravar(
        caminho,
        [
            registro("a-0001", publicado_em="2026-12-13T14:05:00+00:00",
                     preco_anterior_centavos=12000),
            registro("a-0002", publicado_em="2026-12-14T09:00:00+00:00"),
        ],
    )
    return caminho
