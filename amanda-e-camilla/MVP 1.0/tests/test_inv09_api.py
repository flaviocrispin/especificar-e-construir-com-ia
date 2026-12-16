"""Nenhum dado privado nas respostas da API (T16, INV-09, CS15).

O arquivo de teste simula um vazamento: e-mail, WhatsApp e CEP estão DENTRO do
anúncio. A API não pode devolver essas chaves nem esses valores, em nenhuma rota.
"""

import pytest

from conftest import gravar, registro
from desapega.dados.repositorio_json import RepositorioJSON
from desapega.web.sessao import UsuarioAtual

CHAVES_PROIBIDAS = {"email", "whatsapp", "cep", "anunciante_id", "descricao"}
VALORES_PLANTADOS = {"vendedora@exemplo.com", "11999990000", "05422-000", "u-0042"}


def _percorrer(dado):
    """Todas as chaves e valores de um JSON, em qualquer profundidade."""
    if isinstance(dado, dict):
        for chave, valor in dado.items():
            yield chave
            yield from _percorrer(valor)
    elif isinstance(dado, list):
        for item in dado:
            yield from _percorrer(item)
    else:
        yield dado


@pytest.mark.parametrize("rota", ["/api/vitrine", "/api/achados"])
def test_inv09_cs15_respostas_sem_dados_privados(subir_servidor, tmp_path, rota):
    caminho = tmp_path / "anuncios.json"
    gravar(caminho, [registro(
        "a-0001",
        anunciante_id="u-0042",
        email="vendedora@exemplo.com",
        whatsapp="11999990000",
        cep="05422-000",
    )])
    cliente = subir_servidor(
        RepositorioJSON(caminho),
        usuario_atual=lambda requisicao: UsuarioAtual(id="u-0001"),
    )

    resposta = cliente(rota)

    assert resposta.status == 200
    assert len(resposta.json()["produtos"]) == 1
    encontrados = set(_percorrer(resposta.json()))
    assert encontrados.isdisjoint(CHAVES_PROIBIDAS)
    assert encontrados.isdisjoint(VALORES_PLANTADOS)
