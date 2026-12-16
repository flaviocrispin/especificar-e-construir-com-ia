"""Modelos de entrada e saída do motor de score (docs/plan.md, seção 4)."""
from enum import Enum


class Faixa(Enum):
    BAIXA = "baixa"
    MEDIA = "média"
    ALTA = "alta"
