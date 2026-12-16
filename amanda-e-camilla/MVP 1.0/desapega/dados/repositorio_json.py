"""Lê os anúncios de dados/anuncios.json (plano, seções 1.1 e 2)."""

import json
from datetime import datetime
from pathlib import Path

from desapega.dominio.modelos import Anuncio


class RepositorioJSON:
    """Lê o arquivo a cada chamada, sem cache (CS16 a CS18)."""

    def __init__(self, caminho: Path | str):
        self.caminho = Path(caminho)

    def listar(self) -> list[Anuncio]:
        conteudo = json.loads(self.caminho.read_text(encoding="utf-8"))
        return [_para_anuncio(r) for r in conteudo["anuncios"]]


def _para_anuncio(registro: dict) -> Anuncio:
    return Anuncio(
        id=registro["id"],
        titulo=registro["titulo"],
        descricao=registro["descricao"],
        categoria=registro["categoria"],
        condicao=registro["condicao"],
        modalidade=registro["modalidade"],
        preco_centavos=registro["preco_centavos"],
        preco_anterior_centavos=registro["preco_anterior_centavos"],
        local=registro["local"],
        fotos=list(registro["fotos"]),
        disponivel=registro["disponivel"],
        publicado_em=datetime.fromisoformat(registro["publicado_em"]),
        anunciante_id=registro["anunciante_id"],
    )
