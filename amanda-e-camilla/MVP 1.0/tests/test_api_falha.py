"""Falha de leitura na API (T15, CS21): 503 com a mensagem da spec, sem detalhe interno."""

import pytest

from desapega.dados.repositorio_json import RepositorioJSON
from desapega.dominio.mensagens import FALHA
from desapega.web.sessao import UsuarioAtual


@pytest.mark.parametrize("rota", ["/api/vitrine", "/api/achados"])
def test_cs21_falha_503_sem_detalhe_interno(subir_servidor, arquivo_anuncios, rota):
    """Com o arquivo apagado, as duas rotas respondem 503 e não mostram o motivo."""
    cliente = subir_servidor(
        RepositorioJSON(arquivo_anuncios),
        usuario_atual=lambda requisicao: UsuarioAtual(id="u-0001"),
    )
    arquivo_anuncios.unlink()

    resposta = cliente(rota)

    assert resposta.status == 503
    assert resposta.json() == {"erro": FALHA}
    assert FALHA == "Não foi possível carregar os produtos."
    for detalhe in ("Traceback", ".json", str(arquivo_anuncios.parent)):
        assert detalhe not in resposta.corpo
