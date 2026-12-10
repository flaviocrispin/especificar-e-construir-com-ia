from datetime import time
from decimal import Decimal

import pytest

from fechaturno.calculos import Perfil, conferir_corridas, fechar_turno, formatar_reais

PERFIL = Perfil(consumo=Decimal("40"), preco_combustivel=Decimal("6.00"))


def turno(ganho="180.00", km="120"):
    return fechar_turno(
        Decimal(ganho), Decimal("0"), Decimal(km), time(18, 0), time(23, 0), PERFIL
    )


def corridas(*pares):
    return [(Decimal(valor), Decimal(km)) for valor, km in pares]


def test_resultado_do_turno_guarda_o_ganho_bruto():
    assert turno().ganho == Decimal("180.00")


# CA5.6: sem corridas não há aviso
def test_turno_sem_corridas_nao_tem_aviso():
    assert conferir_corridas(turno(), []) == []


def test_corridas_que_batem_com_o_turno_nao_tem_aviso():
    assert conferir_corridas(turno(), corridas(("100.00", "70"), ("80.00", "50"))) == []


# CA5.3: soma dos valores diferente do ganho
def test_corridas_somam_menos_que_o_turno():
    avisos = conferir_corridas(turno(), corridas(("100.00", "60"), ("70.00", "40")))
    assert avisos == [
        "As corridas somam R$ 170,00; o turno tem R$ 180,00 (diferença R$ 10,00)"
    ]


def test_corridas_somam_mais_que_o_turno():
    avisos = conferir_corridas(turno(), corridas(("190.00", "100"),))
    assert avisos == [
        "As corridas somam R$ 190,00; o turno tem R$ 180,00 (diferença R$ 10,00)"
    ]


def test_aviso_de_valor_usa_separador_de_milhar():
    avisos = conferir_corridas(turno(ganho="1250.50"), corridas(("1000", "100"),))
    assert avisos == [
        "As corridas somam R$ 1.000,00; o turno tem R$ 1.250,50 (diferença R$ 250,50)"
    ]


# CA5.4: soma dos km maior que o km do turno
def test_corridas_com_mais_km_que_o_turno():
    avisos = conferir_corridas(turno(), corridas(("100.00", "80"), ("80.00", "50")))
    assert avisos == ["As corridas somam mais km do que o turno"]


def test_corridas_com_o_mesmo_km_do_turno_nao_tem_aviso():
    assert conferir_corridas(turno(), corridas(("180.00", "120"),)) == []


def test_os_dois_avisos_juntos_valor_primeiro():
    avisos = conferir_corridas(turno(), corridas(("170.00", "130"),))
    assert avisos == [
        "As corridas somam R$ 170,00; o turno tem R$ 180,00 (diferença R$ 10,00)",
        "As corridas somam mais km do que o turno",
    ]


# Formato brasileiro de dinheiro, usado nos avisos e nas telas
@pytest.mark.parametrize(
    "valor, texto",
    [
        ("0", "R$ 0,00"),
        ("18", "R$ 18,00"),
        ("1.35", "R$ 1,35"),
        ("1234.56", "R$ 1.234,56"),
        ("1000000", "R$ 1.000.000,00"),
        ("-4.50", "−R$ 4,50"),
    ],
)
def test_formatar_reais(valor, texto):
    assert formatar_reais(Decimal(valor)) == texto
