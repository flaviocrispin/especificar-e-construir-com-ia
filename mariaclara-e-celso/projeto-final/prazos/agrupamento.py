from dataclasses import dataclass
from datetime import datetime, timedelta

from prazos.datas import FUSO
from prazos.modelo import Entrega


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
    for e in entregas:
        if e.dueAt < agora:
            atrasadas.append(e)
        elif e.dueAt.date() == dia_de_hoje:
            hoje.append(e)
        elif e.dueAt.date() <= limite:
            proximos.append(e)
        # depois do limite: fora da visão

    return Visao(
        atrasadas=atrasadas,
        hoje=hoje,
        proximos=proximos,
        resumo="0 atrasadas, 0 para hoje",
    )
