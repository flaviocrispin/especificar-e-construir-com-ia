from datetime import datetime, timedelta

import pytest

from prazos.datas import FUSO, ler_agora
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
