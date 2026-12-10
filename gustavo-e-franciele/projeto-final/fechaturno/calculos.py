"""Regras de cálculo do FechaTurno: funções puras, sem Flask nem banco."""

from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class Perfil:
    """Dados do veículo e metas do usuário, já validados."""

    consumo: Decimal  # km por litro
    preco_combustivel: Decimal  # reais por litro
    minimo_km: Decimal | None = None  # R$/km líquido mínimo; None = sem mínimo
    meta_hora: Decimal | None = None  # R$/hora líquido desejado; None = sem meta
