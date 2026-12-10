"""Regras de cálculo do FechaTurno: funções puras, sem Flask nem banco."""

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from decimal import ROUND_HALF_UP, Decimal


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


_CENTAVO = Decimal("0.01")


def _reais(valor: Decimal) -> Decimal:
    """Arredonda para centavos; meio centavo sobe (premissa 5)."""
    return valor.quantize(_CENTAVO, rounding=ROUND_HALF_UP)


@dataclass(frozen=True)
class ResultadoTurno:
    """Números de um turno fechado. R$/km é None quando o km rodado é zero."""

    km: Decimal
    duracao: timedelta
    combustivel: Decimal
    liquido: Decimal
    rs_km_bruto: Decimal | None
    rs_km_liquido: Decimal | None
    rs_hora_bruto: Decimal
    rs_hora_liquido: Decimal


def fechar_turno(ganho, km_inicial, km_final, inicio, fim, perfil) -> ResultadoTurno:
    """Calcula o resultado real do turno (CA3.1 a CA3.6 e CA3.8)."""
    if ganho < 0:
        raise ValueError("Ganho: não pode ser negativo")
    if km_final < km_inicial:
        raise ValueError("O km final não pode ser menor que o inicial")

    tempo = duracao(inicio, fim)
    horas = Decimal(int(tempo.total_seconds())) / Decimal(3600)
    km = km_final - km_inicial

    litros = km / perfil.consumo
    combustivel = _reais(litros * perfil.preco_combustivel)
    # O líquido usa o combustível já arredondado: a conta mostrada na tela fecha.
    liquido = _reais(ganho - combustivel)

    return ResultadoTurno(
        km=km,
        duracao=tempo,
        combustivel=combustivel,
        liquido=liquido,
        rs_km_bruto=_reais(ganho / km) if km else None,
        rs_km_liquido=_reais(liquido / km) if km else None,
        rs_hora_bruto=_reais(ganho / horas),
        rs_hora_liquido=_reais(liquido / horas),
    )
