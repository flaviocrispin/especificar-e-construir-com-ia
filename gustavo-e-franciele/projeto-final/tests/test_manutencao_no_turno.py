from datetime import time
from decimal import Decimal

from fechaturno.calculos import Perfil, avaliar_corrida, fechar_turno


def perfil(manutencao_km="0", minimo=None):
    return Perfil(
        consumo=Decimal("40"),
        preco_combustivel=Decimal("6.00"),
        minimo_km=Decimal(minimo) if minimo else None,
        manutencao_km=Decimal(manutencao_km),
    )


def turno(p, ganho="180.00", km="120"):
    return fechar_turno(Decimal(ganho), Decimal("0"), Decimal(km), time(18, 0), time(23, 0), p)


def test_perfil_sem_manutencao_tem_custo_zero():
    p = Perfil(consumo=Decimal("40"), preco_combustivel=Decimal("6.00"))
    assert p.manutencao_km == Decimal("0")


# CA7.4: exemplo do PRD
def test_turno_desconta_combustivel_e_manutencao():
    r = turno(perfil("0.15"))
    assert r.combustivel == Decimal("18.00")
    assert r.manutencao == Decimal("18.00")  # 120 km x 0,15
    assert r.liquido == Decimal("144.00")  # 180 - 18 - 18
    assert r.rs_km_liquido == Decimal("1.20")  # 144 / 120
    assert r.rs_hora_liquido == Decimal("28.80")  # 144 / 5


# CA7.5: sem manutenção, resultado igual ao CA3.1
def test_sem_manutencao_o_resultado_e_o_de_antes():
    r = turno(perfil("0"))
    assert r.manutencao == Decimal("0.00")
    assert r.liquido == Decimal("162.00")


def test_manutencao_do_turno_arredonda_para_centavos():
    # 0,12 + 250/15000 = 0,136666... x 112 km = 15,3066...
    p = perfil(Decimal("0.12") + Decimal("250") / Decimal("15000"))
    r = turno(p, ganho="200.00", km="112")
    assert r.manutencao == Decimal("15.31")


def test_zero_km_nao_tem_manutencao():
    assert turno(perfil("0.15"), km="0").manutencao == Decimal("0.00")


def test_veredito_considera_a_manutencao():
    # sem manutenção seria 1,35/km (atingiu); com 0,15/km cai para 1,20
    assert turno(perfil("0.15", minimo="1.30")).veredito_km == "abaixo"


# CA7.7: corrida também desconta manutenção
def test_corrida_desconta_combustivel_e_manutencao():
    c = avaliar_corrida(Decimal("12.00"), Decimal("8"), perfil("0.15"))
    assert c.combustivel == Decimal("1.20")
    assert c.manutencao == Decimal("1.20")  # 8 km x 0,15
    assert c.liquido == Decimal("9.60")  # 12 - 1,20 - 1,20
    assert c.rs_km_liquido == Decimal("1.20")  # 9,60 / 8
