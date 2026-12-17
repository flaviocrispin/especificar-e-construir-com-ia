from dataclasses import dataclass
from datetime import datetime, timedelta

from prazos.datas import FUSO
from prazos.modelo import Entrega, chave_texto

JANELA_DIAS = 7  # Próximos 7 dias: de amanhã até hoje + 7, contando o 7º dia

ATRASADAS = "atrasadas"
HOJE = "hoje"
PROXIMOS = "proximos"


@dataclass(frozen=True)
class Visao:
    atrasadas: list[Entrega]
    hoje: list[Entrega]
    proximos: list[Entrega]
    resumo: str


def agrupar(entregas: list[Entrega], agora: datetime) -> Visao:
    """Separa as entregas pendentes em atrasadas, hoje e próximos 7 dias."""
    agora = _na_bahia(agora)

    grupos: dict[str, list[Entrega]] = {ATRASADAS: [], HOJE: [], PROXIMOS: []}
    for e in entregas:
        if e.done:
            continue
        grupo = _grupo_de(e, agora)
        if grupo is not None:  # None: depois da janela, fora da visão
            grupos[grupo].append(e)

    return Visao(
        atrasadas=_ordenar(grupos[ATRASADAS]),
        hoje=_ordenar(grupos[HOJE]),
        proximos=_ordenar(grupos[PROXIMOS]),
        resumo=_resumo(len(grupos[ATRASADAS]), len(grupos[HOJE])),
    )


def tempo_relativo(entrega: Entrega, agora: datetime) -> str:
    """Texto curto do prazo em relação ao agora, conforme o grupo da entrega."""
    agora = _na_bahia(agora)
    prazo = entrega.dueAt.astimezone(FUSO)
    grupo = _grupo_de(entrega, agora)

    if grupo == ATRASADAS:
        dias = (agora.date() - prazo.date()).days
        if dias >= 1:  # prazo num dia anterior: conta dias de calendário
            return f"venceu há {_contar(dias, 'dia', 'dias')}"
        decorrido = agora - prazo
        horas = decorrido // timedelta(hours=1)
        if horas >= 1:
            return f"venceu há {_contar(horas, 'hora', 'horas')}"
        minutos = decorrido // timedelta(minutes=1)
        if minutos == 0:
            return "venceu há menos de 1 minuto"
        return f"venceu há {_contar(minutos, 'minuto', 'minutos')}"

    if grupo == HOJE:
        return f"até {prazo:%H:%M}"

    # Próximos 7 dias (e, fora da visão, o que passa da janela): dias de calendário
    dias = (prazo.date() - agora.date()).days
    return f"em {_contar(dias, 'dia', 'dias')}"


def _grupo_de(entrega: Entrega, agora: datetime) -> str | None:
    """A regra de classificação, num lugar só. O agora já vem no horário da Bahia."""
    prazo = entrega.dueAt.astimezone(FUSO)
    if prazo < agora:  # prazo igual ao agora ainda não passou: cai em Hoje
        return ATRASADAS
    if prazo.date() == agora.date():
        return HOJE
    if prazo.date() <= agora.date() + timedelta(days=JANELA_DIAS):
        return PROXIMOS
    return None


def _na_bahia(agora: datetime) -> datetime:
    """Recusa um agora sem fuso (ambíguo) e o converte para o horário da Bahia."""
    if agora.tzinfo is None:
        raise ValueError("agora precisa ter fuso horário")
    return agora.astimezone(FUSO)  # "hoje" é o dia na Bahia, qualquer que seja o fuso


def _contar(n: int, singular: str, plural: str) -> str:
    """Ex.: "1 dia", "3 dias". Singular só para 1."""
    return f"{n} {singular if n == 1 else plural}"


def _resumo(qtd_atrasadas: int, qtd_hoje: int) -> str:
    """Ex.: "2 atrasadas, 1 para hoje". "para hoje" não varia."""
    return f"{_contar(qtd_atrasadas, 'atrasada', 'atrasadas')}, {qtd_hoje} para hoje"


def _ordenar(grupo: list[Entrega]) -> list[Entrega]:
    """Do prazo mais próximo para o mais distante; no empate, por matéria sem acento."""
    return sorted(grupo, key=lambda e: (e.dueAt, chave_texto(e.courseName)))
