"""Modelos compartilhados do ME.Valida.

Não altere os campos sem avisar o grupo: SPEC-001, SPEC-002 e SPEC-003 dependem deles.
"""
from dataclasses import dataclass
from datetime import date
from enum import Enum


@dataclass(frozen=True)
class Empresa:
    """Dados cadastrais obtidos da Receita Federal (SPEC-001)."""

    razao_social: str
    situacao: str  # como a Receita informa, ex.: "ATIVA"
    data_abertura: date
    cnae_principal: str  # 7 dígitos, ex.: "4789099"
    cnaes_secundarios: tuple[str, ...]  # 7 dígitos cada; vazia se não houver


@dataclass(frozen=True)
class TipoCompra:
    """Tipo de compra lido do tipos_compra.toml (SPEC-002)."""

    chave: str  # ex.: "informatica"
    nome: str  # nome de exibição, ex.: "Informática"
    cnaes: frozenset[str]  # 7 dígitos cada


class Status(Enum):
    APTO = "APTO"
    INAPTO = "INAPTO"
    NAO_VERIFICADO = "NÃO VERIFICADO"


@dataclass(frozen=True)
class Resultado:
    """Decisão sobre o fornecedor (SPEC-002)."""

    status: Status
    cnpj: str  # o CNPJ digitado, formatado quando tem 14 dígitos
    tipo_nome: str
    razao_social: str | None = None
    motivos: tuple[str, ...] = ()
    cnae_ramo: str | None = None  # só no APTO
    ramo_principal: bool | None = None  # só no APTO
    causa: str | None = None  # só no NÃO VERIFICADO
