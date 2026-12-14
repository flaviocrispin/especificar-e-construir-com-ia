from datetime import date

import pytest

from fechaturno.validacao import para_data


# Campo de data do navegador ("AAAA-MM-DD") e digitação brasileira ("DD/MM/AAAA")
@pytest.mark.parametrize(
    "texto, esperado",
    [
        ("2026-12-11", date(2026, 12, 11)),
        ("11/12/2026", date(2026, 12, 11)),
        ("1/2/2026", date(2026, 2, 1)),
        ("  2026-12-11 ", date(2026, 12, 11)),
        ("29/02/2028", date(2028, 2, 29)),
    ],
)
def test_converte_data_digitada(texto, esperado):
    assert para_data(texto, "Data") == esperado


@pytest.mark.parametrize(
    "texto",
    ["", "   ", None, "abc", "2026-02-30", "31/04/2026", "29/02/2027", "2026/12/11",
     "11-12-2026", "11/12/26", "13/13/2026", "00/12/2026"],
)
def test_data_invalida_cita_o_campo(texto):
    with pytest.raises(ValueError) as erro:
        para_data(texto, "Data")
    assert str(erro.value) == "Data: informe uma data, como 11/12/2026"
