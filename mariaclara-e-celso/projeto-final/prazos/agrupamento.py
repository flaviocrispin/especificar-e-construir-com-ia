from dataclasses import dataclass
from datetime import datetime, timedelta

from prazos.datas import FUSO
from prazos.modelo import Entrega, chave_texto


@dataclass(frozen=True)
class Visao:
    atrasadas: list[Entrega]
    hoje: list[Entrega]
    proximos: list[Entrega]
    resumo: str


def agrupar(entregas: list[Entrega], agora: datetime) -> Visao:
    """Separa as entregas pendentes em atrasadas, hoje e próximos 7 dias."""
    if agora.tzinfo is None:
        raise ValueError("agora precisa ter fuso horário")
    agora = agora.astimezone(FUSO)  # "hoje" é o dia na Bahia, qualquer que seja o fuso
    dia_de_hoje = agora.date()
    limite = dia_de_hoje + timedelta(days=7)

    atrasadas = []
    hoje = []
    proximos = []
    pendentes = [e for e in entregas if not e.done]
    for e in pendentes:
        if e.dueAt < agora:
            atrasadas.append(e)
        elif e.dueAt.date() == dia_de_hoje:
            hoje.append(e)
        elif e.dueAt.date() <= limite:
            proximos.append(e)
        # depois do limite: fora da visão

    return Visao(
        atrasadas=_ordenar(atrasadas),
        hoje=_ordenar(hoje),
        proximos=_ordenar(proximos),
        resumo=_resumo(len(atrasadas), len(hoje)),
    )


def _resumo(qtd_atrasadas: int, qtd_hoje: int) -> str:
    """Ex.: "2 atrasadas, 1 para hoje". Singular só para 1; "para hoje" não varia."""
    atrasadas = "atrasada" if qtd_atrasadas == 1 else "atrasadas"
    return f"{qtd_atrasadas} {atrasadas}, {qtd_hoje} para hoje"


def _ordenar(grupo: list[Entrega]) -> list[Entrega]:
    """Do prazo mais próximo para o mais distante; no empate, por matéria sem acento."""
    return sorted(grupo, key=lambda e: (e.dueAt, chave_texto(e.courseName)))
