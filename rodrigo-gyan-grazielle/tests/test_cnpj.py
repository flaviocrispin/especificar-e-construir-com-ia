"""Testes do CNPJ (SPEC-002 T02 e T03)."""
import pytest

from validador.cnpj import eh_valido, formatar, normalizar


@pytest.mark.parametrize(
    ("texto", "esperado"),
    [
        ("12.345.678/0001-95", "12345678000195"),
        ("12345678000195", "12345678000195"),
        ("12.345.678/0001-95²", "12345678000195"),
    ],
)
def test_normalizar_mantem_so_os_digitos(texto, esperado):
    assert normalizar(texto) == esperado


@pytest.mark.parametrize("digitos", ["12345678000195", "11222333000181"])
def test_eh_valido_aceita_cnpj_com_digitos_verificadores_corretos(digitos):
    assert eh_valido(digitos) is True


@pytest.mark.parametrize(
    "digitos",
    [
        "12345678000100",  # dígitos verificadores errados
        "00000000000000",  # sequência repetida
        "1234567800019",  # 13 dígitos
        "123456780001950",  # 15 dígitos
        "",
    ],
)
def test_eh_valido_recusa_cnpj_invalido(digitos):
    assert eh_valido(digitos) is False


def test_eh_valido_recusa_digito_fora_de_0_a_9_sem_lancar_excecao():
    assert eh_valido("²2345678000195") is False


def test_formatar_cnpj_com_14_digitos():
    assert formatar("12345678000195") == "12.345.678/0001-95"
