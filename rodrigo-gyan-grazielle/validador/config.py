"""Lista de tipos de compra, lida do TOML mantido pela equipe de compras (SPEC-002)."""
import os
import tomllib
from pathlib import Path

from validador.modelos import TipoCompra

_DIGITOS = "0123456789"


def _so_digitos(texto: str) -> str:
    return "".join(c for c in texto if c in _DIGITOS)


def carregar_tipos(caminho: Path | None = None) -> dict[str, TipoCompra]:
    """Lê os tipos de compra; sem caminho, usa TIPOS_COMPRA_CONFIG ou tipos_compra.toml."""
    if caminho is None:
        caminho = Path(os.environ.get("TIPOS_COMPRA_CONFIG", "tipos_compra.toml"))
    with open(caminho, "rb") as arquivo:
        dados = tomllib.load(arquivo)
    return {
        chave: TipoCompra(chave, tipo["nome"], frozenset(_so_digitos(c) for c in tipo["cnaes"]))
        for chave, tipo in dados.items()
    }
