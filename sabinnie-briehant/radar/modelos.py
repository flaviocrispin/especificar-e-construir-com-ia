"""Modelos de entrada e saída do motor de score (docs/plano.md, seção 4)."""
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from enum import Enum


class Faixa(Enum):
    BAIXA = "baixa"
    MEDIA = "média"
    ALTA = "alta"


class Porte(Enum):
    """Classificação de porte da Receita Federal."""
    ME = "ME"
    EPP = "EPP"
    DEMAIS = "Demais"


@dataclass(frozen=True)
class AnaliseContextual:
    """Análise contextual (IA) já registrada na lista de demonstração."""
    pontos: int
    topicos: tuple[str, ...]
    alertas: tuple[str, ...] = ()


class Situacao(Enum):
    """Situação cadastral da Receita Federal."""
    ATIVA = "ATIVA"
    BAIXADA = "BAIXADA"
    SUSPENSA = "SUSPENSA"
    INAPTA = "INAPTA"
    NULA = "NULA"


@dataclass(frozen=True, kw_only=True)
class Empresa:
    """Empresa da lista de demonstração (CNPJ e nome fictícios)."""
    cnpj: str
    nome: str
    uf: str
    municipio: str
    situacao: Situacao | None
    porte: Porte | None
    capital_social: Decimal | None
    data_abertura: date | None
    cnae_principal: str | None
    cnaes_secundarios: tuple[str, ...] = ()
    analise: AnaliseContextual | None = None


@dataclass(frozen=True)
class ItemScore:
    """Um item da composição do score, com a fonte do dado (R8)."""
    criterio: str
    pontos: int
    maximo: int
    fonte: str


@dataclass(frozen=True)
class Avaliacao:
    """Resultado da avaliação de uma empresa."""
    empresa: Empresa
    grupo: str  # "ranking" | "descartada_situacao" | "dados_incompletos"
    itens: tuple[ItemScore, ...] = ()
    score_objetivo: int | None = None
    score_contextual: int | None = None
    score_aderencia: int | None = None
    faixa: Faixa | None = None
    ia_pendente: bool = False
    motivos: tuple[str, ...] = ()
    topicos: tuple[str, ...] = ()
    alertas: tuple[str, ...] = ()


@dataclass(frozen=True)
class Resultado:
    """Resultado de uma lista de empresas: ranking ordenado (R7) e grupos fora dele."""
    ranking: tuple[Avaliacao, ...]
    descartadas_situacao: tuple[Avaliacao, ...]
    dados_incompletos: tuple[Avaliacao, ...]
    mensagem: str | None = None
