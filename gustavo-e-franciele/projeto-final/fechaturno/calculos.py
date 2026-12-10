"""Regras de cálculo do FechaTurno: funções puras, sem Flask nem banco."""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from decimal import Decimal


@dataclass(frozen=True)
class Perfil:
    """Dados do veículo e metas do usuário, já validados."""

    consumo: Decimal  # km por litro
    preco_combustivel: Decimal  # reais por litro
    minimo_km: Decimal | None = None  # R$/km líquido mínimo; None = sem mínimo
    meta_hora: Decimal | None = None  # R$/hora líquido desejado; None = sem meta


def duracao(inicio: time, fim: time) -> timedelta:
    """Tempo entre início e fim do turno (CA3.2, CA3.3).

    Se o fim é antes do início, o turno passou da meia-noite (premissa 4).
    """
    if inicio == fim:
        raise ValueError("O fim precisa ser diferente do início")
    # time não aceita subtração; juntamos os dois horários a uma mesma data.
    diferenca = datetime.combine(date.min, fim) - datetime.combine(date.min, inicio)
    if diferenca < timedelta(0):
        diferenca += timedelta(days=1)
    return diferenca
