from datetime import date, datetime, time

from prazos.agrupamento import agrupar, formatar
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


def test_ca26_visao_com_os_tres_grupos_igual_ao_prototipo_secao_1():
    entregas = [
        entrega(3, "Cálculo II", "Lista 3", date(2026, 12, 12)),
        entrega(5, "Física I", "Relatório 2", date(2026, 12, 5)),
        entrega(7, "APA", "Trabalho 1", date(2026, 12, 8), time(18, 0)),
    ]

    texto = formatar(agrupar(entregas, AGORA), AGORA)

    assert texto == (
        "1 atrasada, 1 para hoje\n"
        "\n"
        "ATRASADAS\n"
        "  #5 [Física I] Relatório 2, 05/12 às 23:59, venceu há 3 dias\n"
        "\n"
        "HOJE\n"
        "  #7 [APA] Trabalho 1, até 18:00\n"
        "\n"
        "PRÓXIMOS 7 DIAS\n"
        "  #3 [Cálculo II] Lista 3, 12/12 às 23:59, em 4 dias"
    )


def test_ca14_sem_nada_pendente_na_janela_mostra_mensagem():
    entregas = [
        entrega(1, "Física I", "Lista 1", date(2026, 12, 7), done=True),
        entrega(2, "Física I", "Prova 2", date(2026, 12, 20)),
    ]

    assert formatar(agrupar(entregas, AGORA), AGORA) == (
        "Nenhuma entrega pendente nos próximos 7 dias."
    )


def test_ca14_sem_nenhuma_entrega_mostra_mensagem():
    assert formatar(agrupar([], AGORA), AGORA) == (
        "Nenhuma entrega pendente nos próximos 7 dias."
    )


def test_ca_a1_grupos_vazios_nao_aparecem_igual_ao_prototipo_secao_3():
    entregas = [
        entrega(1, "Química Geral", "Lista 4", date(2026, 12, 7)),
        entrega(2, "Cálculo II", "Quiz 5", date(2026, 12, 8), time(9, 0)),
        entrega(4, "Física I", "Pré-relatório 3", date(2026, 12, 8), time(9, 40)),
    ]

    texto = formatar(agrupar(entregas, AGORA), AGORA)

    assert texto == (
        "3 atrasadas, 0 para hoje\n"
        "\n"
        "ATRASADAS\n"
        "  #1 [Química Geral] Lista 4, 07/12 às 23:59, venceu há 1 dia\n"
        "  #2 [Cálculo II] Quiz 5, 08/12 às 09:00, venceu há 1 hora\n"
        "  #4 [Física I] Pré-relatório 3, 08/12 às 09:40, venceu há 20 minutos"
    )


def test_ca_a3_visao_mostra_data_sem_ano_mesmo_de_outro_ano():
    agora = datetime(2027, 1, 2, 10, 0, tzinfo=FUSO)
    entregas = [entrega(1, "Cálculo II", "Lista 9", date(2026, 12, 20))]

    texto = formatar(agrupar(entregas, agora), agora)

    assert texto == (
        "1 atrasada, 0 para hoje\n"
        "\n"
        "ATRASADAS\n"
        "  #1 [Cálculo II] Lista 9, 20/12 às 23:59, venceu há 13 dias"
    )
