from datetime import time, timedelta

import pytest

from fechaturno.calculos import duracao


# CA3.1: turno no mesmo dia
def test_turno_no_mesmo_dia():
    assert duracao(time(18, 0), time(23, 0)) == timedelta(hours=5)


# CA3.2: turno que passa da meia-noite
def test_turno_que_passa_da_meia_noite():
    assert duracao(time(19, 0), time(1, 30)) == timedelta(hours=6, minutes=30)


def test_turno_comecando_a_meia_noite():
    assert duracao(time(0, 0), time(8, 0)) == timedelta(hours=8)


def test_turno_terminando_a_meia_noite():
    assert duracao(time(23, 59), time(0, 0)) == timedelta(minutes=1)


def test_fim_um_minuto_antes_do_inicio_e_quase_24_horas():
    assert duracao(time(8, 0), time(7, 59)) == timedelta(hours=23, minutes=59)


# CA3.3: início e fim iguais
def test_inicio_igual_ao_fim_e_erro():
    with pytest.raises(ValueError) as erro:
        duracao(time(18, 0), time(18, 0))
    assert str(erro.value) == "O fim precisa ser diferente do início"
