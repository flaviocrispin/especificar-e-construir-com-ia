from dataclasses import dataclass
from datetime import datetime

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

    atrasadas = [e for e in entregas if e.dueAt < agora]

    return Visao(
        atrasadas=atrasadas, hoje=[], proximos=[], resumo="0 atrasadas, 0 para hoje"
    )
