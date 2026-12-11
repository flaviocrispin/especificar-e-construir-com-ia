from datetime import time

import pytest

from fechaturno.validacao import para_horario


# O campo de horário do navegador manda "HH:MM"
@pytest.mark.parametrize(
    "texto, esperado",
    [
        ("18:30", time(18, 30)),
        ("00:00", time(0, 0)),
        ("23:59", time(23, 59)),
        ("8:05", time(8, 5)),
        ("  19:00 ", time(19, 0)),
    ],
)
def test_converte_horario_digitado(texto, esperado):
    assert para_horario(texto, "Início") == esperado


@pytest.mark.parametrize(
    "texto",
    ["", "   ", None, "abc", "1830", "18:3", "24:00", "25:00", "18:60", "-1:00", "18:30:00", "18h30"],
)
def test_horario_invalido_cita_o_campo(texto):
    with pytest.raises(ValueError) as erro:
        para_horario(texto, "Fim")
    assert str(erro.value) == "Fim: informe o horário como 18:30"
