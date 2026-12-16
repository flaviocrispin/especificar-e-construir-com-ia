"""Lê os anúncios de dados/anuncios.json (plano, seções 1.1 e 2)."""

import json
from datetime import datetime
from pathlib import Path

from desapega.dominio.modelos import Anuncio

VERSAO_SUPORTADA = 1


class ErroDeArmazenamento(Exception):
    """O arquivo não pôde ser lido. A mensagem não traz caminho nem detalhe interno."""


class RepositorioJSON:
    """Lê o arquivo a cada chamada, sem cache (CS16 a CS18)."""

    def __init__(self, caminho: Path | str):
        self.caminho = Path(caminho)

    def listar(self) -> list[Anuncio]:
        """Todos os anúncios do arquivo, ou ErroDeArmazenamento. Nunca uma lista pela metade."""
        try:
            conteudo = json.loads(self.caminho.read_text(encoding="utf-8"))
            if conteudo["versao"] != VERSAO_SUPORTADA:
                raise ValueError(f"versão {conteudo['versao']} não suportada")
            return [_para_anuncio(r) for r in conteudo["anuncios"]]
        except (OSError, ValueError, KeyError, TypeError) as causa:
            raise ErroDeArmazenamento("Falha ao ler os anúncios.") from causa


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
