"""Regras de homologação (SPEC-002, seção 4). Funções puras: sem rede, relógio ou arquivo."""
from datetime import date

from validador.modelos import Empresa

SITUACAO_EXIGIDA = "ATIVA"
MOTIVO_SITUACAO = "Situação cadastral: {situacao} (exigido: ATIVA)"

DIAS_MINIMOS_ABERTURA = 180
MOTIVO_TEMPO_ABERTURA = "Empresa aberta há {dias} dias (mínimo: 180 dias)"


def avaliar_situacao(empresa: Empresa) -> str | None:
    """Regra 1: devolve o motivo de reprovação, ou None se a situação é ATIVA."""
    if empresa.situacao == SITUACAO_EXIGIDA:
        return None
    return MOTIVO_SITUACAO.format(situacao=empresa.situacao)


def avaliar_tempo_abertura(empresa: Empresa, hoje: date) -> str | None:
    """Regra 2: devolve o motivo de reprovação, ou None se a empresa tem 180 dias ou mais."""
    dias = (hoje - empresa.data_abertura).days
    if dias >= DIAS_MINIMOS_ABERTURA:
        return None
    return MOTIVO_TEMPO_ABERTURA.format(dias=dias)
