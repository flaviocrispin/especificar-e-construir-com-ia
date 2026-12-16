from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from frete.relogio import FUSO, Relogio, RelogioFixo
from frete.unidades import ErroValidacao, ler_data_inicio

SAO_PAULO = ZoneInfo("America/Sao_Paulo")
AGORA = datetime(2026, 12, 10, 9, 0, tzinfo=SAO_PAULO)


def test_cs_3_3_data_no_passado():
    # CS-3.3: Dado que informo uma data de início no passado, quando salvo,
    # então vejo uma mensagem de erro.
    # "E a alteração não é salva" depende da edição e fica para a T15.
    relogio = RelogioFixo(AGORA)

    with pytest.raises(ErroValidacao) as erro:
        ler_data_inicio("2026-12-01", agora=relogio.agora(), campo="data_inicio")

    assert erro.value.campo == "data_inicio"
    assert erro.value.mensagem


def test_data_inicio():
    agora = RelogioFixo(AGORA).agora()

    # Sem data: vale a partir de agora.
    assert ler_data_inicio("", agora=agora, campo="data_inicio") == agora

    # Data futura: vale a partir das 00:00 desse dia, no fuso de São Paulo.
    inicio = ler_data_inicio("2027-01-01", agora=agora, campo="data_inicio")
    assert inicio == datetime(2027, 1, 1, 0, 0, tzinfo=SAO_PAULO)
    assert inicio.utcoffset() == timedelta(hours=-3)


def test_relogio_do_sistema_usa_fuso_de_sao_paulo():
    agora = Relogio().agora()

    assert FUSO == SAO_PAULO
    assert agora.tzinfo == SAO_PAULO
