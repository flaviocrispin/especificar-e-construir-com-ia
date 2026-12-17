from datetime import date, datetime, time

import pytest

from prazos.agrupamento import Visao, agrupar
from prazos.datas import FUSO
from prazos.modelo import Entrega

AGORA = datetime(2026, 12, 8, 10, 0, tzinfo=FUSO)


def entrega(id, curso, titulo, dia, hora=None, done=False):
    """Monta uma Entrega com prazo no horário da Bahia; sem horário vale até 23:59."""
    horario = hora if hora is not None else time(23, 59)
    return Entrega(
        id=id,
        title=titulo,
        dueAt=datetime.combine(dia, horario, tzinfo=FUSO),
        courseName=curso,
        done=done,
    )


def test_entrega_auxiliar_sem_horario_vale_ate_23h59():
    e = entrega(1, "Cálculo II", "Lista 3", date(2026, 12, 7))

    assert e.dueAt == datetime(2026, 12, 7, 23, 59, tzinfo=FUSO)


def test_lista_vazia_devolve_grupos_vazios_e_resumo_zerado():
    visao = agrupar([], AGORA)

    assert visao == Visao(
        atrasadas=[], hoje=[], proximos=[], resumo="0 atrasadas, 0 para hoje"
    )


def test_agora_sem_fuso_levanta_value_error():
    with pytest.raises(ValueError, match="^agora precisa ter fuso horário$"):
        agrupar([], datetime(2026, 12, 8, 10, 0))
