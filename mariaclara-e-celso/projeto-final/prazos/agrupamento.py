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
    agora = _na_bahia(agora)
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


def tempo_relativo(entrega: Entrega, agora: datetime) -> str:
    """Texto curto do prazo em relação ao agora, conforme o grupo da entrega."""
    agora = _na_bahia(agora)
    prazo = entrega.dueAt.astimezone(FUSO)

    if prazo < agora:
        dias = (agora.date() - prazo.date()).days
        if dias >= 1:  # prazo num dia anterior: conta dias de calendário
            return f"venceu há {dias} {'dia' if dias == 1 else 'dias'}"
        decorrido = agora - prazo
        horas = decorrido // timedelta(hours=1)
        if horas >= 1:
            return f"venceu há {horas} {'hora' if horas == 1 else 'horas'}"
        minutos = decorrido // timedelta(minutes=1)
        if minutos == 0:
            return "venceu há menos de 1 minuto"
        return f"venceu há {minutos} {'minuto' if minutos == 1 else 'minutos'}"

    if prazo.date() == agora.date():  # Hoje: horário-limite
        return f"até {prazo:%H:%M}"

    dias = (prazo.date() - agora.date()).days  # Próximos: dias de calendário
    return f"em {dias} {'dia' if dias == 1 else 'dias'}"


def _na_bahia(agora: datetime) -> datetime:
    """Recusa um agora sem fuso (ambíguo) e o converte para o horário da Bahia."""
    if agora.tzinfo is None:
        raise ValueError("agora precisa ter fuso horário")
    return agora.astimezone(FUSO)  # "hoje" é o dia na Bahia, qualquer que seja o fuso


def _resumo(qtd_atrasadas: int, qtd_hoje: int) -> str:
    """Ex.: "2 atrasadas, 1 para hoje". Singular só para 1; "para hoje" não varia."""
    atrasadas = "atrasada" if qtd_atrasadas == 1 else "atrasadas"
    return f"{qtd_atrasadas} {atrasadas}, {qtd_hoje} para hoje"


def _ordenar(grupo: list[Entrega]) -> list[Entrega]:
    """Do prazo mais próximo para o mais distante; no empate, por matéria sem acento."""
    return sorted(grupo, key=lambda e: (e.dueAt, chave_texto(e.courseName)))
