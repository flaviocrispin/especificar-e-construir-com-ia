from datetime import time
from decimal import Decimal

from fechaturno.calculos import Perfil, fechar_turno


def perfil(minimo=None, meta=None, preco="6.00"):
    return Perfil(
        consumo=Decimal("40"),
        preco_combustivel=Decimal(preco),
        minimo_km=Decimal(minimo) if minimo else None,
        meta_hora=Decimal(meta) if meta else None,
    )


def turno(ganho, km, p, inicio=time(18, 0), fim=time(23, 0)):
    return fechar_turno(Decimal(ganho), Decimal("0"), Decimal(km), inicio, fim, p)


# CA4.1: acima e abaixo do mínimo por km
def test_r_por_km_acima_do_minimo_atingiu():
    r = turno("180.00", "120", perfil(minimo="1.30"))  # 1,35/km líquido
    assert r.veredito_km == "atingiu"


def test_r_por_km_abaixo_do_minimo():
    # 144 - (100 / 40 x 6,00 = 15,00) = 129,00 / 100 km = 1,29
    r = turno("144.00", "100", perfil(minimo="1.30"))
    assert r.rs_km_liquido == Decimal("1.29")
    assert r.veredito_km == "abaixo"


# CA4.2: igual ao mínimo conta como atingiu
def test_r_por_km_igual_ao_minimo_atingiu():
    r = turno("180.00", "120", perfil(minimo="1.35"))
    assert r.veredito_km == "atingiu"


def test_compara_o_valor_arredondado_que_aparece_na_tela():
    # 20,00 - 1,53 = 18,47 / 10 km = 1,847, mostrado como 1,85
    r = turno("20.00", "10", perfil(minimo="1.85", preco="6.10"))
    assert r.rs_km_liquido == Decimal("1.85")
    assert r.veredito_km == "atingiu"


# CA4.3: meta por hora
def test_r_por_hora_acima_da_meta_atingiu():
    r = turno("180.00", "120", perfil(meta="30"))  # 32,40/h líquido
    assert r.veredito_hora == "atingiu"


def test_r_por_hora_abaixo_da_meta():
    # 167,95 - 18,00 = 149,95 / 5 h = 29,99
    r = turno("167.95", "120", perfil(meta="30"))
    assert r.rs_hora_liquido == Decimal("29.99")
    assert r.veredito_hora == "abaixo"


def test_r_por_hora_igual_a_meta_atingiu():
    r = turno("180.00", "120", perfil(meta="32.40"))
    assert r.veredito_hora == "atingiu"


# CA4.4: sem mínimo ou sem meta, aquele veredito não existe
def test_sem_minimo_e_sem_meta_nao_ha_veredito():
    r = turno("180.00", "120", perfil())
    assert r.veredito_km is None
    assert r.veredito_hora is None


def test_cada_veredito_e_independente():
    r = turno("180.00", "120", perfil(minimo="1.30"))
    assert r.veredito_km == "atingiu"
    assert r.veredito_hora is None


# CA3.5: zero km rodado não tem veredito de km
def test_zero_km_nao_tem_veredito_de_km_mas_tem_de_hora():
    r = turno("50.00", "0", perfil(minimo="1.30", meta="30"))
    assert r.veredito_km is None
    assert r.veredito_hora == "abaixo"  # 50 / 5 h = 10,00


# CA3.6: líquido negativo fica abaixo nos dois
def test_liquido_negativo_fica_abaixo_nos_dois():
    r = turno("13.50", "120", perfil(minimo="1.30", meta="30"))
    assert r.veredito_km == "abaixo"
    assert r.veredito_hora == "abaixo"
