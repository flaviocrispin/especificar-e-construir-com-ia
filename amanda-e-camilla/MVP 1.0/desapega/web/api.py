"""Handlers da API JSON. Só leem a requisição, chamam o domínio e serializam."""

from dataclasses import asdict

from desapega.dominio.listagem import vitrine
from desapega.web.protocolo import Requisicao, Resposta, resposta_json


def _cards(cards) -> dict:
    return {"produtos": [asdict(card) for card in cards]}


def rota_vitrine(repositorio):
    """GET /api/vitrine?categoria=... — pública (INV-10)."""

    def handler(requisicao: Requisicao) -> Resposta:
        anuncios = repositorio.listar()
        try:
            cards = vitrine(anuncios, requisicao.parametro("categoria"))
        except ValueError:  # categoria fora do PRD (INV-05)
            return resposta_json(400, {"erro": "Categoria inválida."})
        return resposta_json(200, _cards(cards))

    return handler
