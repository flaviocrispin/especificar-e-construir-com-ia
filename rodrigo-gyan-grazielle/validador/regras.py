"""Regras de homologação (SPEC-002, seção 4). Funções puras: sem rede, relógio ou arquivo."""
from dataclasses import dataclass
from datetime import date

from validador.modelos import Empresa, TipoCompra

SITUACAO_EXIGIDA = "ATIVA"
MOTIVO_SITUACAO = "Situação cadastral: {situacao} (exigido: ATIVA)"

DIAS_MINIMOS_ABERTURA = 180
MOTIVO_TEMPO_ABERTURA = "Empresa aberta há {dias} dias (mínimo: 180 dias)"

MOTIVO_RAMO = "Nenhum CNAE da empresa atende ao tipo de compra {tipo}"


@dataclass(frozen=True)
class AvaliacaoRamo:
    """Resultado da regra 3: o motivo, ou o CNAE que atendeu e se é o principal."""

    motivo: str | None  # None quando a regra passa
    cnae: str | None  # 7 dígitos, só quando passa
    principal: bool | None  # True se o CNAE é o principal, só quando passa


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


def avaliar_ramo(empresa: Empresa, tipo: TipoCompra) -> AvaliacaoRamo:
    """Regra 3: confere primeiro o CNAE principal e depois todos os secundários."""
    if empresa.cnae_principal in tipo.cnaes:
        return AvaliacaoRamo(motivo=None, cnae=empresa.cnae_principal, principal=True)
    for cnae in empresa.cnaes_secundarios:
        if cnae in tipo.cnaes:
            return AvaliacaoRamo(motivo=None, cnae=cnae, principal=False)
    return AvaliacaoRamo(motivo=MOTIVO_RAMO.format(tipo=tipo.nome), cnae=None, principal=None)
