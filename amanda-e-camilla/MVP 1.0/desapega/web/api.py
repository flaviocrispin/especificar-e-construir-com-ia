"""Handlers da API JSON. Só leem a requisição, chamam o domínio e serializam."""

from dataclasses import asdict

from desapega.dominio.listagem import achados, vitrine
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


def rota_achados(repositorio, usuario_atual):
    """GET /api/achados — exige login (CS08). Sem usuário, 401."""

    def handler(requisicao: Requisicao) -> Resposta:
        if usuario_atual(requisicao) is None:
            return resposta_json(401, {"erro": "Não autorizado."})
        return resposta_json(200, _cards(achados(repositorio.listar())))

    return handler
