from decimal import Decimal

import pytest

from fechaturno.calculos import Perfil, avaliar_corrida


def perfil(minimo=None):
    return Perfil(
        consumo=Decimal("40"),
        preco_combustivel=Decimal("6.00"),
        minimo_km=Decimal(minimo) if minimo else None,
    )


def corrida(valor, km, p=None):
    return avaliar_corrida(Decimal(valor), Decimal(km), p or perfil())


# CA5.1: exemplo do PRD
def test_exemplo_do_prd():
    c = corrida("12.00", "8")
    assert c.combustivel == Decimal("1.20")  # 8 / 40 = 0,2 l x 6,00
    assert c.liquido == Decimal("10.80")  # 12,00 - 1,20
    assert c.rs_km_liquido == Decimal("1.35")  # 10,80 / 8


def test_arredonda_r_por_km_da_corrida():
    c = corrida("10.00", "7")
    assert c.combustivel == Decimal("1.05")  # 7 / 40 x 6,00
    assert c.rs_km_liquido == Decimal("1.28")  # 8,95 / 7 = 1,2786


# CA5.2: corrida abaixo do mínimo fica marcada
def test_corrida_abaixo_do_minimo():
    c = corrida("10.00", "8", perfil(minimo="1.30"))
    assert c.rs_km_liquido == Decimal("1.10")  # (10,00 - 1,20) / 8
    assert c.veredito_km == "abaixo"


def test_corrida_acima_do_minimo():
    assert corrida("12.00", "8", perfil(minimo="1.30")).veredito_km == "atingiu"


def test_corrida_igual_ao_minimo_atingiu():
    assert corrida("12.00", "8", perfil(minimo="1.35")).veredito_km == "atingiu"


def test_sem_minimo_corrida_nao_tem_veredito():
    assert corrida("12.00", "8").veredito_km is None


def test_corrida_com_valor_zero_e_aceita():
    c = corrida("0", "8")
    assert c.liquido == Decimal("-1.20")


# CA5.5: valor negativo e km zero ou negativo são erro com o nome do campo
def test_valor_negativo_e_erro():
    with pytest.raises(ValueError, match="Valor da corrida"):
        corrida("-1", "8")


@pytest.mark.parametrize("km", ["0", "-3"])
def test_km_zero_ou_negativo_e_erro(km):
    with pytest.raises(ValueError, match="Km da corrida"):
        corrida("12.00", km)
