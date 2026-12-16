"""Avaliação de empresas (docs/spec.md, 2.1 a 2.4 e R8)."""
from datetime import date

from radar.modelos import Avaliacao, Empresa, ItemScore, Situacao
from radar.regras import (
    analise_valida,
    anos_completos,
    faixa,
    pontos_capital,
    pontos_cnae,
    pontos_maturidade,
    pontos_porte,
)

FONTE_RECEITA = "Receita Federal — cadastro CNPJ"
FONTE_IA = "Análise contextual (IA)"

RANKING = "ranking"
DESCARTADA_SITUACAO = "descartada_situacao"
DADOS_INCOMPLETOS = "dados_incompletos"


def _motivos_incompleta(e: Empresa, referencia: date) -> tuple[str, ...]:
    motivos = []
    if e.porte is None:
        motivos.append("porte não informado pela Receita")
    if e.capital_social is None or e.capital_social == 0:
        motivos.append("capital social não informado pela Receita")
    if e.data_abertura is None:
        motivos.append("data de abertura não informada pela Receita")
    elif e.data_abertura > referencia:
        motivos.append("data de abertura inválida")
    return tuple(motivos)


def _itens_objetivos(e: Empresa, referencia: date) -> tuple[ItemScore, ...]:
    """Itens R1-R3. Dado ausente ou inválido vale 0 (só ocorre em empresa incompleta)."""
    porte = pontos_porte(e.porte) if e.porte is not None else 0
    capital = pontos_capital(e.capital_social) if e.capital_social else 0
    if e.data_abertura is not None and e.data_abertura <= referencia:
        tempo = pontos_maturidade(anos_completos(e.data_abertura, referencia))
    else:
        tempo = 0
    return (
        ItemScore("CNAE", pontos_cnae(e.cnae_principal, e.cnaes_secundarios), 30, FONTE_RECEITA),
        ItemScore("Porte", porte, 15, FONTE_RECEITA),
        ItemScore("Capital social", capital, 10, FONTE_RECEITA),
        ItemScore("Tempo de abertura", tempo, 15, FONTE_RECEITA),
    )


def avaliar_empresa(empresa: Empresa, referencia: date) -> Avaliacao:
    """Ordem da spec 2.1: gatekeeper -> cadastro completo -> score."""
    if empresa.situacao is not Situacao.ATIVA:
        return Avaliacao(empresa=empresa, grupo=DESCARTADA_SITUACAO)

    itens = _itens_objetivos(empresa, referencia)
    motivos = _motivos_incompleta(empresa, referencia)
    if motivos:
        return Avaliacao(empresa=empresa, grupo=DADOS_INCOMPLETOS, itens=itens, motivos=motivos)

    objetivo = sum(i.pontos for i in itens)
    analise = empresa.analise
    if analise is not None and analise_valida(analise):
        contextual, pendente = analise.pontos, False
        topicos, alertas = analise.topicos, analise.alertas
    else:
        # R5 / alternativa A: sem análise aceita, vale só o score objetivo.
        contextual, pendente, topicos, alertas = 0, True, (), ()

    aderencia = objetivo + contextual
    return Avaliacao(
        empresa=empresa,
        grupo=RANKING,
        itens=itens + (ItemScore("Contextual", contextual, 30, FONTE_IA),),
        score_objetivo=objetivo,
        score_contextual=contextual,
        score_aderencia=aderencia,
        faixa=faixa(aderencia),
        ia_pendente=pendente,
        topicos=topicos,
        alertas=alertas,
    )
