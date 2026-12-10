from decimal import Decimal

import pytest

from fechaturno.validacao import para_decimal


# CA2.3: vírgula e ponto valem o mesmo número
@pytest.mark.parametrize("texto", ["5,89", "5.89"])
def test_aceita_virgula_ou_ponto_como_separador_decimal(texto):
    assert para_decimal(texto, "Preço do combustível") == Decimal("5.89")


def test_aceita_numero_inteiro():
    assert para_decimal("180", "Ganho") == Decimal("180")


def test_ignora_espacos_nas_pontas():
    assert para_decimal("  12,50 ", "Ganho") == Decimal("12.50")


def test_aceita_zero_e_negativo_porque_o_sinal_e_checado_por_quem_chama():
    assert para_decimal("0", "Ganho") == Decimal("0")
    assert para_decimal("-4,50", "Ganho") == Decimal("-4.50")


def test_devolve_decimal_exato_sem_erro_de_float():
    resultado = para_decimal("0,1", "Ganho") + para_decimal("0,2", "Ganho")
    assert resultado == Decimal("0.3")


# CA2.2, CA3.8, CA5.5: valor que não é número gera erro com o nome do campo
@pytest.mark.parametrize(
    "texto",
    ["", "   ", "abc", "12,5a", "1.234,56", "1,2,3", "NaN", "Infinity", "-inf"],
)
def test_rejeita_texto_que_nao_e_numero_e_cita_o_campo(texto):
    with pytest.raises(ValueError) as erro:
        para_decimal(texto, "Consumo")
    assert "Consumo" in str(erro.value)


def test_rejeita_none_e_cita_o_campo():
    with pytest.raises(ValueError) as erro:
        para_decimal(None, "Ganho")
    assert "Ganho" in str(erro.value)
