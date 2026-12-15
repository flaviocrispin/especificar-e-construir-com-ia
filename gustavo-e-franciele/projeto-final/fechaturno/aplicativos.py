"""Ganho por aplicativo e comparação entre aplicativos (revisão D18).

Em vez de lançar cada corrida, a pessoa informa o total de cada aplicativo no
turno. Este módulo só faz contas: não lê formulário nem banco.
"""

from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal

# Sugestões na tela; qualquer outro nome entra pelo campo "Outro".
APLICATIVOS = ("iFood", "99Food", "Keeta", "Rappi", "Uber", "99", "inDrive",
               "Lalamove", "Loggi", "Mercado Livre", "Shopee", "Amazon")

TAMANHO_MAXIMO_NOME = 30


@dataclass(frozen=True)
class GanhoApp:
    """Quanto um aplicativo pagou num turno, e em quantas corridas (0 = não informado)."""

    app: str
    valor: Decimal
    corridas: int = 0


@dataclass(frozen=True)
class ResumoApp:
    app: str
    valor: Decimal
    corridas: int
    turnos: int
    por_corrida: Decimal | None  # None quando nenhuma corrida foi informada
    participacao: int  # % do ganho somado de todos os aplicativos


def _centavos(valor):
    return valor.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def resumir(ganhos_por_turno):
    """Soma por aplicativo a partir das listas de GanhoApp de cada turno.

    Ordena do aplicativo que mais rendeu para o que menos rendeu.
    """
    somas = {}
    for ganhos in ganhos_por_turno:
        for ganho in ganhos:
            valor, corridas, turnos = somas.get(ganho.app, (Decimal("0"), 0, 0))
            somas[ganho.app] = (valor + ganho.valor, corridas + ganho.corridas, turnos + 1)
    total = sum((valor for valor, _, _ in somas.values()), Decimal("0"))
    resumo = []
    for app, (valor, corridas, turnos) in somas.items():
        por_corrida = _centavos(valor / corridas) if corridas else None
        participacao = int((valor * 100 / total).quantize(Decimal("1"), rounding=ROUND_HALF_UP)) if total else 0
        resumo.append(ResumoApp(app, _centavos(valor), corridas, turnos, por_corrida, participacao))
    return sorted(resumo, key=lambda r: r.valor, reverse=True)
