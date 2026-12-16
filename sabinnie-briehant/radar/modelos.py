"""Modelos de entrada e saída do motor de score (docs/plan.md, seção 4)."""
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
