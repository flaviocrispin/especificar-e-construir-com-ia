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
    manutencao_km: Decimal = Decimal("0")  # custo de manutenção por km (H7)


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

    ganho: Decimal
    km: Decimal
    duracao: timedelta
    combustivel: Decimal
    manutencao: Decimal
    liquido: Decimal
    rs_km_bruto: Decimal | None
    rs_km_liquido: Decimal | None
    rs_hora_bruto: Decimal
    rs_hora_liquido: Decimal
    veredito_km: str | None = None  # "atingiu", "abaixo" ou None (sem mínimo ou 0 km)
    veredito_hora: str | None = None  # "atingiu", "abaixo" ou None (sem meta)


def formatar_reais(valor: Decimal) -> str:
    """Escreve dinheiro no formato brasileiro: R$ 1.234,56 ou −R$ 4,50."""
    numero = f"{_reais(abs(valor)):,.2f}"  # "1,234.56" no formato do Python
    numero = numero.replace(",", "_").replace(".", ",").replace("_", ".")
    sinal = "−" if valor < 0 else ""
    return f"{sinal}R$ {numero}"


def _combustivel(km: Decimal, perfil: Perfil) -> Decimal:
    """Gasto com combustível: litros = km / consumo; custo = litros x preço (premissa 3)."""
    return _reais(km / perfil.consumo * perfil.preco_combustivel)


def _manutencao(km: Decimal, perfil: Perfil) -> Decimal:
    """Desgaste do veículo no trecho: km x custo de manutenção por km (CA7.4)."""
    return _reais(km * perfil.manutencao_km)


def _veredito(valor: Decimal | None, alvo: Decimal | None) -> str | None:
    """Compara o valor mostrado na tela com o alvo; igual conta como atingiu (CA4.2)."""
    if valor is None or alvo is None:
        return None
    return "atingiu" if valor >= alvo else "abaixo"


def fechar_turno(ganho, km_inicial, km_final, inicio, fim, perfil) -> ResultadoTurno:
    """Calcula o resultado real do turno (CA3.1 a CA3.6, CA3.8, CA4.1 a CA4.4, CA7.4 e CA7.5)."""
    if ganho < 0:
        raise ValueError("Ganho: não pode ser negativo")
    if km_final < km_inicial:
        raise ValueError("O km final não pode ser menor que o inicial")

    tempo = duracao(inicio, fim)
    horas = Decimal(int(tempo.total_seconds())) / Decimal(3600)
    km = km_final - km_inicial

    combustivel = _combustivel(km, perfil)
    manutencao = _manutencao(km, perfil)
    # O líquido usa os custos já arredondados: a conta mostrada na tela fecha.
    liquido = _reais(ganho - combustivel - manutencao)

    rs_km_liquido = _reais(liquido / km) if km else None
    rs_hora_liquido = _reais(liquido / horas)

    return ResultadoTurno(
        ganho=ganho,
        km=km,
        duracao=tempo,
        combustivel=combustivel,
        manutencao=manutencao,
        liquido=liquido,
        rs_km_bruto=_reais(ganho / km) if km else None,
        rs_km_liquido=rs_km_liquido,
        rs_hora_bruto=_reais(ganho / horas),
        rs_hora_liquido=rs_hora_liquido,
        # Os vereditos usam os valores já arredondados, iguais aos da tela.
        veredito_km=_veredito(rs_km_liquido, perfil.minimo_km),
        veredito_hora=_veredito(rs_hora_liquido, perfil.meta_hora),
    )


@dataclass(frozen=True)
class ResultadoCorrida:
    """Números de uma corrida lançada no turno."""

    combustivel: Decimal
    manutencao: Decimal
    liquido: Decimal
    rs_km_liquido: Decimal
    veredito_km: str | None  # "atingiu", "abaixo" ou None (sem mínimo no perfil)


def avaliar_corrida(valor, km, perfil) -> ResultadoCorrida:
    """Calcula o resultado de uma corrida (CA5.1, CA5.2, CA5.5 e CA7.7)."""
    if valor < 0:
        raise ValueError("Valor da corrida: não pode ser negativo")
    if km <= 0:
        raise ValueError("Km da corrida: precisa ser maior que zero")

    combustivel = _combustivel(km, perfil)
    manutencao = _manutencao(km, perfil)
    liquido = _reais(valor - combustivel - manutencao)
    rs_km_liquido = _reais(liquido / km)
    return ResultadoCorrida(
        combustivel=combustivel,
        manutencao=manutencao,
        liquido=liquido,
        rs_km_liquido=rs_km_liquido,
        veredito_km=_veredito(rs_km_liquido, perfil.minimo_km),
    )


def conferir_corridas(turno: ResultadoTurno, corridas) -> list[str]:
    """Avisos quando as corridas não batem com o turno (CA5.3, CA5.4 e CA5.6).

    corridas é uma lista de pares (valor, km). Os avisos não impedem nada.
    """
    if not corridas:
        return []
    avisos = []
    soma_valores = sum(valor for valor, _ in corridas)
    soma_km = sum(km for _, km in corridas)
    if soma_valores != turno.ganho:
        diferenca = abs(soma_valores - turno.ganho)
        avisos.append(
            f"As corridas somam {formatar_reais(soma_valores)}; "
            f"o turno tem {formatar_reais(turno.ganho)} "
            f"(diferença {formatar_reais(diferenca)})"
        )
    if soma_km > turno.km:
        avisos.append("As corridas somam mais km do que o turno")
    return avisos


@dataclass(frozen=True)
class Soma:
    """Vários turnos somados: o total do dia ou da semana (CA6.5 a CA6.7, revisão D23)."""

    turnos: int
    ganho: Decimal
    combustivel: Decimal
    manutencao: Decimal
    liquido: Decimal
    km: Decimal
    duracao: timedelta
    rs_km_bruto: Decimal | None  # None quando não houve km rodado
    rs_km_liquido: Decimal | None
    rs_hora_bruto: Decimal
    rs_hora_liquido: Decimal


def somar(resultados) -> Soma:
    """Soma os turnos com médias ponderadas: ganho ou líquido ÷ km somados e ÷ horas somadas.

    Média das linhas daria peso igual a um turno de 1h e a um de 8h; a ponderada mostra o dia
    como ele foi. Cada líquido já vem arredondado, então a soma bate com a lista da tela.
    """
    resultados = list(resultados)
    ganho = sum((r.ganho for r in resultados), Decimal("0"))
    liquido = sum((r.liquido for r in resultados), Decimal("0"))
    km = sum((r.km for r in resultados), Decimal("0"))
    tempo = sum((r.duracao for r in resultados), timedelta())
    horas = Decimal(int(tempo.total_seconds())) / Decimal(3600)
    return Soma(
        turnos=len(resultados),
        ganho=ganho,
        combustivel=sum((r.combustivel for r in resultados), Decimal("0")),
        manutencao=sum((r.manutencao for r in resultados), Decimal("0")),
        liquido=liquido,
        km=km,
        duracao=tempo,
        rs_km_bruto=_reais(ganho / km) if km else None,
        rs_km_liquido=_reais(liquido / km) if km else None,
        rs_hora_bruto=_reais(ganho / horas),
        rs_hora_liquido=_reais(liquido / horas),
    )


def semana_de(dia: date) -> tuple[date, date]:
    """Segunda e domingo da semana do dia (D23)."""
    segunda = dia - timedelta(days=dia.weekday())
    return segunda, segunda + timedelta(days=6)
