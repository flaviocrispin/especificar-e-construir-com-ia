"""Servidor HTTP mínimo (T12): só a biblioteca padrão."""

from desapega.dados.repositorio_json import RepositorioJSON


def test_health_responde_200(subir_servidor, arquivo_anuncios):
    cliente = subir_servidor(RepositorioJSON(arquivo_anuncios))
    resposta = cliente("/health")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "application/json; charset=utf-8"
    assert resposta.json() == {"ok": True}


def test_rota_desconhecida_404_em_json(subir_servidor, arquivo_anuncios):
    cliente = subir_servidor(RepositorioJSON(arquivo_anuncios))
    resposta = cliente("/nao-existe")

    assert resposta.status == 404
    assert resposta.json() == {"erro": "Não encontrado."}
