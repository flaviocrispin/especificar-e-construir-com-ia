"""Testes das regras puras. Valores esperados tirados de docs/spec.md, calculados à mão."""
from datetime import date
from decimal import Decimal

import pytest

from radar.modelos import AnaliseContextual, Faixa, Porte
from radar.regras import (
    analise_valida,
    anos_completos,
    faixa,
    pontos_capital,
    pontos_cnae,
    pontos_maturidade,
    pontos_porte,
    segmento_do_cnae,
)


# --- 2.5 Faixas de aderência (HS4) -------------------------------------------

@pytest.mark.parametrize(
    "score, esperada",
    [(0, Faixa.BAIXA), (49, Faixa.BAIXA), (50, Faixa.MEDIA),
     (70, Faixa.MEDIA), (71, Faixa.ALTA), (100, Faixa.ALTA)],
)
def test_faixa_por_score(score, esperada):
    assert faixa(score) is esperada


# --- R2 Capacidade financeira: porte e capital social ------------------------




@pytest.mark.parametrize(
    "porte, esperado", [(Porte.DEMAIS, 15), (Porte.EPP, 8), (Porte.ME, 3)]
)
def test_porte_pontos(porte, esperado):
    assert pontos_porte(porte) == esperado


@pytest.mark.parametrize(
    "capital, esperado",
    [("10000000.00", 10), ("12000000", 10), ("9999999.99", 7), ("1000000.00", 7),
     ("999999.99", 4), ("100000.00", 4), ("99999.99", 1), ("50000", 1)],
)
def test_capital_pontos_nas_fronteiras(capital, esperado):
    assert pontos_capital(Decimal(capital)) == esperado


# --- R3 Maturidade operacional -------------------------------------------------

REF = date(2026, 12, 16)


@pytest.mark.parametrize(
    "abertura, referencia, anos",
    [
        (date(2016, 12, 16), REF, 10),               # completa no dia do aniversário
        (date(2016, 12, 17), REF, 9),                # um dia antes do aniversário
        (date(2008, 3, 10), REF, 18),
        (date(2026, 12, 16), REF, 0),
        (date(2020, 2, 29), date(2021, 2, 28), 0),   # 29/02: ainda não completou
        (date(2020, 2, 29), date(2021, 3, 1), 1),    # 29/02: completa em 01/03
    ],
)
def test_anos_completos(abertura, referencia, anos):
    assert anos_completos(abertura, referencia) == anos


@pytest.mark.parametrize(
    "anos, esperado",
    [(25, 15), (10, 15), (9, 10), (5, 10), (4, 5), (2, 5), (1, 0), (0, 0)],
)
def test_maturidade_pontos(anos, esperado):
    assert pontos_maturidade(anos) == esperado


# --- R1 Aderência do CNAE ------------------------------------------------------

@pytest.mark.parametrize(
    "principal, secundarios, esperado",
    [
        ("2229-3/99", (), 30),                     # Manufatura (div. 22)
        ("4120-4/00", (), 22),                     # Construção (div. 41)
        ("5510-8/01", (), 15),                     # Hotelaria (div. 55)
        ("6911-7/01", (), 15),                     # Jurídico (grupo 691)
        ("6920-6/01", (), 0),                      # div. 69 fora de 691
        ("6911701", (), 15),                       # sem máscara
        ("9511-8/00", ("4744-0/01",), 15),         # fora + secundário Varejo 30 // 2
        ("9511-8/00", ("4120-4/00",), 11),         # secundário Construção 22 // 2
        ("9511-8/00", ("4930-2/02",), 7),          # secundário Logística 15 // 2
        ("4120-4/00", ("4744-0/01",), 22),         # usa o maior: 22 > 15
        ("9511-8/00", ("4930-2/02", "2610-8/00"), 15),  # maior entre secundários
        (None, (), 0),                             # sem CNAE
        ("", (), 0),
    ],
)
def test_cnae_pontos(principal, secundarios, esperado):
    assert pontos_cnae(principal, secundarios) == esperado


# --- R4 Validação da análise contextual registrada ----------------------------

T2 = ("tópico 1", "tópico 2")
T5 = tuple(f"tópico {i}" for i in range(1, 6))


@pytest.mark.parametrize(
    "analise",
    [
        AnaliseContextual(pontos=0, topicos=T2),
        AnaliseContextual(pontos=30, topicos=T5, alertas=("a1", "a2", "a3")),
        AnaliseContextual(pontos=24, topicos=T2, alertas=("a1",)),
    ],
)
def test_analise_aceita(analise):
    assert analise_valida(analise) is True


@pytest.mark.parametrize(
    "analise",
    [
        AnaliseContextual(pontos=-1, topicos=T2),
        AnaliseContextual(pontos=31, topicos=T2),
        AnaliseContextual(pontos=24.5, topicos=T2),            # não inteiro
        AnaliseContextual(pontos=True, topicos=T2),            # bool não é ponto
        AnaliseContextual(pontos=20, topicos=("só um",)),
        AnaliseContextual(pontos=20, topicos=T5 + ("sexto",)),
        AnaliseContextual(pontos=20, topicos=T2, alertas=("a1", "a2", "a3", "a4")),
    ],
)
def test_analise_recusada(analise):
    assert analise_valida(analise) is False


# --- Segmento de cada CNAE (base da busca por segmento, spec 2.8) -------------

@pytest.mark.parametrize(
    "cnae, segmento",
    [
        ("8610-1/01", "Saúde"),
        ("8720-4/99", "Saúde"),
        ("4639-7/01", "Distribuição (atacado)"),
        ("0115-6/00", "Agronegócio"),
        ("6911701", "Jurídico"),
        ("6920-6/01", None),      # divisão 69 fora do grupo 691
        ("6201501", None),        # divisão 62 fora da tabela
        (None, None),
        ("", None),
    ],
)
def test_segmento_do_cnae(cnae, segmento):
    assert segmento_do_cnae(cnae) == segmento
