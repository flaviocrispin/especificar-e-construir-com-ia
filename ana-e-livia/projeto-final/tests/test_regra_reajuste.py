import pytest

from frete.reajuste import Regra, TipoRegra, aplicar_regra


@pytest.mark.parametrize(
    ("valor", "percentual", "esperado"),
    [
        (1590, 1000, 1749),  # R$ 15,90 + 10% = R$ 17,49
        (5, 1000, 6),  # R$ 0,05 + 10% = R$ 0,055: meio centavo arredonda para cima
        (1000, 1000, 1100),
        (1590, -1000, 1431),  # redução de 10%: R$ 14,31
        (5, -1000, 5),  # R$ 0,045: meio centavo arredonda para cima
    ],
)
def test_cs_2_1_percentual_arredonda_para_o_centavo(valor, percentual, esperado):
    # CS-2.1: ... o valor de cada faixa aumenta 10%, arredondado para o centavo.
    # O percentual vem em centésimos de ponto: 10% = 1000.
    regra = Regra(TipoRegra.PERCENTUAL, percentual)

    assert aplicar_regra(valor, 3, regra) == (esperado, 3)


@pytest.mark.parametrize(("quantidade", "esperado"), [(200, 1790), (-150, 1440)])
def test_cs_2_3_valor_em_reais(quantidade, esperado):
    # CS-2.3: ... um reajuste em reais (+ R$ 2,00 ou − R$ 1,50) é somado ao valor.
    regra = Regra(TipoRegra.VALOR, quantidade)

    assert aplicar_regra(1590, 3, regra) == (esperado, 3)


@pytest.mark.parametrize(("quantidade", "esperado"), [(2, 5), (-1, 2)])
def test_cs_2_4_dias_uteis(quantidade, esperado):
    # CS-2.4: ... o prazo de cada faixa muda nesse número de dias; o valor não muda.
    regra = Regra(TipoRegra.PRAZO, quantidade)

    assert aplicar_regra(1590, 3, regra) == (1590, esperado)


def test_regra_ida_e_volta_em_dict():
    regra = Regra(TipoRegra.PERCENTUAL, 1000)

    assert regra.para_dict() == {"tipo": "PERCENTUAL", "quantidade": 1000}
    assert Regra.de_dict(regra.para_dict()) == regra
