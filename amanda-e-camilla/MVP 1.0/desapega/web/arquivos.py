"""Serve arquivos de uma pasta sem deixar sair dela (T17)."""

from pathlib import Path
from urllib.parse import unquote

from desapega.web.protocolo import Resposta, resposta_json

TIPOS = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".ttf": "font/ttf",
    ".png": "image/png",
}


def nao_encontrado() -> Resposta:
    return resposta_json(404, {"erro": "Não encontrado."})


def servir_arquivo(pasta: Path, relativo: str) -> Resposta:
    """O arquivo `relativo` de `pasta`, ou 404 se ele não existir ou ficar fora dela."""
    relativo = unquote(relativo)
    if "\\" in relativo or "\x00" in relativo:
        return nao_encontrado()
    raiz = pasta.resolve()
    alvo = (raiz / relativo).resolve()
    if not alvo.is_relative_to(raiz) or not alvo.is_file() or alvo.suffix not in TIPOS:
        return nao_encontrado()
    return Resposta(200, alvo.read_bytes(), {"Content-Type": TIPOS[alvo.suffix]})
