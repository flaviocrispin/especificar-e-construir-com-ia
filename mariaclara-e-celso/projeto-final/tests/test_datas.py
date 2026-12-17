from datetime import date, datetime, time, timedelta, timezone

import pytest

from prazos.datas import FUSO, ler_agora, ler_data, ler_horario
from prazos.modelo import EntradaInvalida


def test_ler_agora_le_data_e_hora_no_horario_da_bahia():
    agora = ler_agora("08/12/2026 10:00")

    assert agora == datetime(2026, 12, 8, 10, 0, tzinfo=FUSO)
    assert agora.utcoffset() == timedelta(hours=-3)


@pytest.mark.parametrize(
    "texto",
    [
        pytest.param("30/02/2026 10:00", id="ca41_dia_que_nao_existe"),
        pytest.param("8/12/2026 10:00", id="dia_com_um_digito"),
        pytest.param("08/12/2026", id="sem_horario"),
        pytest.param("08/12/2026 24:00", id="hora_24"),
        pytest.param("amanhã", id="texto_livre"),
    ],
)
def test_ca41_agora_invalido_levanta_entrada_invalida_com_a_mensagem(texto):
    with pytest.raises(EntradaInvalida) as erro:
        ler_agora(texto)

    assert erro.value.mensagem == (
        f'Opção --agora: data inválida "{texto}". '
        'Use "DD/MM/AAAA HH:MM", por exemplo "08/12/2026 10:00".'
    )


AGORA = datetime(2026, 12, 8, 10, 0, tzinfo=FUSO)


@pytest.mark.parametrize(
    ("texto", "agora", "esperado"),
    [
        pytest.param("12/12/2026", AGORA, date(2026, 12, 12), id="com_ano"),
        pytest.param("12/12", AGORA, date(2026, 12, 12), id="ca18_sem_ano_ainda_vem"),
        pytest.param("08/12", AGORA, date(2026, 12, 8), id="sem_ano_hoje_nao_passou"),
        pytest.param("01/12", AGORA, date(2027, 12, 1), id="ca20_sem_ano_ja_passou"),
        pytest.param(
            "03/01",
            datetime(2026, 12, 30, 10, 0, tzinfo=FUSO),
            date(2027, 1, 3),
            id="ca19_virada_de_ano",
        ),
        pytest.param("01/12/2026", AGORA, date(2026, 12, 1), id="com_ano_no_passado"),
    ],
)
def test_ca18_ca19_ca20_ler_data_escolhe_o_ano(texto, agora, esperado):
    assert ler_data(texto, agora) == esperado


def test_ler_data_usa_o_dia_da_bahia():
    # 09/12 às 01:00 em UTC ainda é 08/12 na Bahia: "08/12" ainda não passou.
    agora_utc = datetime(2026, 12, 9, 1, 0, tzinfo=timezone.utc)

    assert ler_data("08/12", agora_utc) == date(2026, 12, 8)


@pytest.mark.parametrize(
    "texto",
    [
        pytest.param("30/02/2026", id="ca12_dia_que_nao_existe"),
        pytest.param("amanhã", id="ca12_texto_livre"),
        pytest.param("8/12", id="dia_com_um_digito"),
        pytest.param("12/12/26", id="ano_com_dois_digitos"),
    ],
)
def test_ca12_data_invalida(texto):
    with pytest.raises(EntradaInvalida) as erro:
        ler_data(texto, AGORA)

    assert erro.value.mensagem == (
        f'Data inválida: "{texto}". Use DD/MM/AAAA ou DD/MM, por exemplo 12/12/2026.'
    )


def test_ca22_29_de_fevereiro_sem_ano_e_validado_no_ano_escolhido():
    with pytest.raises(EntradaInvalida) as erro:
        ler_data("29/02", AGORA)

    assert erro.value.mensagem == (
        'Data inválida: "29/02" seria 29/02/2027, que não existe. Use DD/MM/AAAA ou DD/MM.'
    )


@pytest.mark.parametrize(
    ("texto", "esperado"),
    [
        pytest.param(None, time(23, 59), id="sem_horario_vale_23h59"),
        pytest.param("09:00", time(9, 0), id="manha"),
        pytest.param("00:00", time(0, 0), id="meia_noite"),
        pytest.param("23:59", time(23, 59), id="ultimo_minuto"),
    ],
)
def test_ler_horario_le_hh_mm(texto, esperado):
    assert ler_horario(texto) == esperado


@pytest.mark.parametrize(
    "texto",
    [
        pytest.param("24:00", id="ca23_hora_24"),
        pytest.param("18h", id="ca23_18h"),
        pytest.param("9:00", id="hora_com_um_digito"),
        pytest.param("18:60", id="minuto_60"),
    ],
)
def test_ca23_horario_invalido(texto):
    with pytest.raises(EntradaInvalida) as erro:
        ler_horario(texto)

    assert erro.value.mensagem == (
        f'Horário inválido: "{texto}". Use HH:MM, de 00:00 a 23:59, por exemplo 18:00.'
    )
