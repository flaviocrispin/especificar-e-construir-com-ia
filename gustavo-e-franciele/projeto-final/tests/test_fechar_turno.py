from datetime import time, timedelta
from decimal import Decimal

import pytest

from fechaturno.calculos import Perfil, fechar_turno

# Perfil dos exemplos do PRD: 40 km/l e gasolina a R$ 6,00
PERFIL = Perfil(consumo=Decimal("40"), preco_combustivel=Decimal("6.00"))


def turno(ganho, km_inicial, km_final, inicio=time(18, 0), fim=time(23, 0), perfil=PERFIL):
    return fechar_turno(
        Decimal(ganho), Decimal(km_inicial), Decimal(km_final), inicio, fim, perfil
    )


# CA3.1: exemplo completo do PRD, valores calculados à mão
def test_exemplo_completo_do_prd():
    r = turno("180.00", "12000", "12120")
    assert r.km == Decimal("120")
    assert r.duracao == timedelta(hours=5)
    assert r.combustivel == Decimal("18.00")  # 120 / 40 = 3 l x 6,00
    assert r.liquido == Decimal("162.00")  # 180 - 18
    assert r.rs_km_bruto == Decimal("1.50")  # 180 / 120
    assert r.rs_km_liquido == Decimal("1.35")  # 162 / 120
    assert r.rs_hora_bruto == Decimal("36.00")  # 180 / 5
    assert r.rs_hora_liquido == Decimal("32.40")  # 162 / 5


def test_valores_em_dinheiro_tem_duas_casas():
    r = turno("180", "12000", "12120")
    for valor in (r.combustivel, r.liquido, r.rs_km_bruto, r.rs_km_liquido,
                  r.rs_hora_bruto, r.rs_hora_liquido):
        assert valor.as_tuple().exponent == -2


# Premissa 5: meio centavo arredonda para cima
def test_meio_centavo_de_combustivel_arredonda_para_cima():
    perfil = Perfil(consumo=Decimal("40"), preco_combustivel=Decimal("6.10"))
    r = turno("20.00", "0", "10", time(18, 0), time(19, 0), perfil)
    assert r.combustivel == Decimal("1.53")  # 10 / 40 = 0,25 l x 6,10 = 1,525
    assert r.liquido == Decimal("18.47")  # 20,00 - 1,53
    assert r.rs_km_liquido == Decimal("1.85")  # 18,47 / 10 = 1,847


def test_r_por_hora_com_dizima():
    r = turno("100.00", "0", "40", time(9, 0), time(12, 0))
    assert r.rs_hora_bruto == Decimal("33.33")  # 100 / 3


# CA3.2: turno que passa da meia-noite entra na conta por hora
def test_turno_que_passa_da_meia_noite_usa_6h30():
    r = turno("130.00", "0", "40", time(19, 0), time(1, 30))
    assert r.duracao == timedelta(hours=6, minutes=30)
    assert r.rs_hora_bruto == Decimal("20.00")  # 130 / 6,5


# CA3.3: início igual ao fim
def test_inicio_igual_ao_fim_e_erro():
    with pytest.raises(ValueError, match="O fim precisa ser diferente do início"):
        turno("180", "12000", "12120", time(18, 0), time(18, 0))


# CA3.4: km final menor que o inicial
def test_km_final_menor_que_inicial_e_erro():
    with pytest.raises(ValueError) as erro:
        turno("180", "12120", "12000")
    assert str(erro.value) == "O km final não pode ser menor que o inicial"


# CA3.5: zero km rodado
def test_zero_km_tem_combustivel_zero_e_sem_r_por_km():
    r = turno("50.00", "12000", "12000")
    assert r.km == Decimal("0")
    assert r.combustivel == Decimal("0.00")
    assert r.liquido == Decimal("50.00")
    assert r.rs_km_bruto is None
    assert r.rs_km_liquido is None
    assert r.rs_hora_liquido == Decimal("10.00")  # 50 / 5


# CA3.6: combustível maior que o ganho
def test_liquido_negativo_quando_combustivel_passa_do_ganho():
    r = turno("13.50", "12000", "12120")
    assert r.combustivel == Decimal("18.00")
    assert r.liquido == Decimal("-4.50")
    assert r.rs_km_liquido == Decimal("-0.04")  # -4,50 / 120 = -0,0375
    assert r.rs_hora_liquido == Decimal("-0.90")  # -4,50 / 5


# CA3.8: ganho negativo é erro; ganho zero é aceito
def test_ganho_negativo_e_erro_e_cita_o_campo():
    with pytest.raises(ValueError, match="Ganho"):
        turno("-1", "12000", "12120")


def test_ganho_zero_e_aceito():
    r = turno("0", "12000", "12120")
    assert r.liquido == Decimal("-18.00")
