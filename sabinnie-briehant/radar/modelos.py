"""Modelos de entrada e saída do motor de score (docs/plan.md, seção 4)."""
from dataclasses import dataclass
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
