from decimal import Decimal

import pytest

from fechaturno.calculos import Perfil
from fechaturno.validacao import validar_perfil


# CA2.1: valores válidos viram um Perfil com Decimal
def test_perfil_completo_vira_perfil_com_decimal():
    perfil = validar_perfil("40", "6,00", "1,30", "30")
    assert perfil == Perfil(
        consumo=Decimal("40"),
        preco_combustivel=Decimal("6.00"),
        minimo_km=Decimal("1.30"),
        meta_hora=Decimal("30"),
    )


# CA2.4: mínimo e meta em branco são opcionais
@pytest.mark.parametrize("vazio", ["", "   ", None])
def test_minimo_e_meta_em_branco_viram_none(vazio):
    perfil = validar_perfil("40", "6,00", vazio, vazio)
    assert perfil.minimo_km is None
    assert perfil.meta_hora is None


def test_pode_ter_so_o_minimo_ou_so_a_meta():
    assert validar_perfil("40", "6", "1,30", "").meta_hora is None
    assert validar_perfil("40", "6", "", "30").minimo_km is None


# CA2.2: consumo e preço zero, negativos ou que não são número
@pytest.mark.parametrize(
    "consumo, preco, campo",
    [
        ("0", "6,00", "Consumo"),
        ("-40", "6,00", "Consumo"),
        ("abc", "6,00", "Consumo"),
        ("", "6,00", "Consumo"),
        ("40", "0", "Preço do combustível"),
        ("40", "-6", "Preço do combustível"),
        ("40", "seis", "Preço do combustível"),
        ("40", "", "Preço do combustível"),
    ],
)
def test_consumo_e_preco_invalidos_citam_o_campo(consumo, preco, campo):
    with pytest.raises(ValueError) as erro:
        validar_perfil(consumo, preco, "", "")
    assert campo in str(erro.value)


@pytest.mark.parametrize(
    "minimo, meta, campo",
    [
        ("0", "", "Mínimo por km"),
        ("-1", "", "Mínimo por km"),
        ("x", "", "Mínimo por km"),
        ("", "0", "Meta por hora"),
        ("", "-30", "Meta por hora"),
        ("", "trinta", "Meta por hora"),
    ],
)
def test_minimo_e_meta_preenchidos_precisam_ser_maiores_que_zero(minimo, meta, campo):
    with pytest.raises(ValueError) as erro:
        validar_perfil("40", "6,00", minimo, meta)
    assert campo in str(erro.value)
