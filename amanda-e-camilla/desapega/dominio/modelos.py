"""Modelos da listagem: o anúncio completo e o card público."""

from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class Anuncio:
    """Um anúncio como está no arquivo JSON (plano, seção 1.1)."""

    id: str
    titulo: str
    descricao: str
    categoria: str
    condicao: str
    modalidade: str  # "venda" ou "doacao"
    preco_centavos: int | None
    preco_anterior_centavos: int | None
    local: str
    fotos: list[str]
    disponivel: bool
    publicado_em: datetime
    anunciante_id: str


@dataclass(frozen=True)
class Card:
    """O que aparece na lista. Só campos públicos (INV-09, CS16)."""

    id: str
    titulo: str
    foto: str
    preco: str
    preco_anterior: str | None
    condicao: str
    local: str
    categoria: str
