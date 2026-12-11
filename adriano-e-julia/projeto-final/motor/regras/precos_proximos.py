"""R3: preços próximos demais (H10).

Numa cotação com pelo menos R3_MIN_PROPOSTAS propostas, gera alerta quando o
coeficiente de variação dos totais é estritamente menor que R3_CV_MAXIMO.
Usa o desvio padrão populacional: as propostas são todas as da cotação, não uma amostra (TD-07).
"""
from decimal import Decimal
import statistics

from .. import config
from ..modelos import Alerta, Cotacao

_SEIS_CASAS = Decimal("0.000001")


def _cv(totais: list[int]) -> Decimal:
    valores = [Decimal(t) for t in totais]
    return statistics.pstdev(valores) / statistics.mean(valores)


def detectar_precos_proximos(cotacoes: list[Cotacao]) -> list[Alerta]:
    alertas = []
    for c in cotacoes:
        if len(c.propostas) < config.R3_MIN_PROPOSTAS:
            continue
        cv = _cv([p.total_centavos for p in c.propostas])
        if cv < config.R3_CV_MAXIMO:
            alertas.append(Alerta(
                regra="R3",
                fornecedores=tuple(sorted(c.participantes)),
                cotacoes=(c.id,),
                evidencias={
                    "cv": str(cv.quantize(_SEIS_CASAS)),
                    "n_propostas": len(c.propostas),
                    "limite_cv": str(config.R3_CV_MAXIMO),
                    "min_propostas": config.R3_MIN_PROPOSTAS,
                },
            ))
    return alertas
