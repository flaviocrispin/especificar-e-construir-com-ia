"""Regras de homologação (SPEC-002, seção 4). Funções puras: sem rede, relógio ou arquivo."""
from validador.modelos import Empresa

SITUACAO_EXIGIDA = "ATIVA"
MOTIVO_SITUACAO = "Situação cadastral: {situacao} (exigido: ATIVA)"


def avaliar_situacao(empresa: Empresa) -> str | None:
    """Regra 1: devolve o motivo de reprovação, ou None se a situação é ATIVA."""
    if empresa.situacao == SITUACAO_EXIGIDA:
        return None
    return MOTIVO_SITUACAO.format(situacao=empresa.situacao)
