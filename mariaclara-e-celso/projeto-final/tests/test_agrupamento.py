import re
from datetime import date, datetime, time, timezone
from pathlib import Path

import pytest

from prazos.agrupamento import Visao, agrupar, tempo_relativo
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


@pytest.mark.parametrize(
    ("dia", "hora"),
    [
        pytest.param(date(2026, 12, 7), None, id="ca02_ontem_sem_horario"),
        pytest.param(date(2026, 12, 8), time(9, 0), id="ca04_hoje_09h00"),
        pytest.param(date(2026, 12, 8), time(9, 40), id="ca37_hoje_09h40"),
        pytest.param(date(2026, 12, 5), None, id="tres_dias_antes_sem_limite"),
        pytest.param(date(2026, 12, 8), time(9, 59), id="um_minuto_antes"),
    ],
)
def test_ca02_ca04_ca37_prazo_que_ja_passou_fica_em_atrasadas(dia, hora):
    e = entrega(1, "Cálculo II", "Lista 3", dia, hora)

    visao = agrupar([e], AGORA)

    assert visao.atrasadas == [e]
    assert visao.hoje == []
    assert visao.proximos == []


@pytest.mark.parametrize(
    ("dia", "hora"),
    [
        pytest.param(date(2026, 12, 8), None, id="ca03_hoje_sem_horario"),
        pytest.param(date(2026, 12, 8), time(18, 0), id="ca05_hoje_18h00"),
        pytest.param(date(2026, 12, 8), time(10, 0), id="prazo_igual_ao_agora"),
        pytest.param(date(2026, 12, 8), time(10, 1), id="um_minuto_depois"),
    ],
)
def test_ca03_ca05_prazo_de_hoje_que_nao_passou_fica_em_hoje(dia, hora):
    e = entrega(1, "Português", "Resumo", dia, hora)

    visao = agrupar([e], AGORA)

    assert visao.atrasadas == []
    assert visao.hoje == [e]
    assert visao.proximos == []


def test_agora_em_utc_da_a_mesma_visao_que_no_horario_da_bahia():
    atrasada = entrega(1, "Física I", "Relatório", date(2026, 12, 8), time(9, 0))
    de_hoje = entrega(2, "Português", "Resumo", date(2026, 12, 8), time(18, 0))
    agora_utc = datetime(2026, 12, 8, 13, 0, tzinfo=timezone.utc)

    visao = agrupar([atrasada, de_hoje], agora_utc)

    assert visao == agrupar([atrasada, de_hoje], AGORA)
    assert visao.atrasadas == [atrasada]
    assert visao.hoje == [de_hoje]


def test_agora_em_utc_ja_no_dia_seguinte_usa_o_dia_da_bahia():
    # 09/12 às 01:00 em UTC ainda é 08/12 às 22:00 na Bahia.
    de_hoje = entrega(1, "Português", "Resumo", date(2026, 12, 8), time(23, 0))
    agora_utc = datetime(2026, 12, 9, 1, 0, tzinfo=timezone.utc)

    visao = agrupar([de_hoje], agora_utc)

    assert visao.hoje == [de_hoje]


@pytest.mark.parametrize(
    "dia",
    [
        pytest.param(date(2026, 12, 9), id="ca06_amanha"),
        pytest.param(date(2026, 12, 15), id="ca06_setimo_dia_inclusivo"),
        pytest.param(date(2026, 12, 12), id="meio_da_janela"),
    ],
)
def test_ca06_prazo_de_amanha_ate_7_dias_fica_em_proximos(dia):
    e = entrega(1, "Algoritmos", "Seminário", dia)

    visao = agrupar([e], AGORA)

    assert visao.atrasadas == []
    assert visao.hoje == []
    assert visao.proximos == [e]


@pytest.mark.parametrize(
    "dia",
    [
        pytest.param(date(2026, 12, 16), id="ca07_oitavo_dia"),
        pytest.param(date(2026, 12, 31), id="fim_do_mes"),
    ],
)
def test_ca07_prazo_depois_de_7_dias_fica_fora_da_visao(dia):
    e = entrega(1, "Algoritmos", "Seminário", dia)

    visao = agrupar([e], AGORA)

    assert visao.atrasadas == []
    assert visao.hoje == []
    assert visao.proximos == []


@pytest.mark.parametrize(
    ("agora", "dia"),
    [
        pytest.param(
            datetime(2026, 12, 30, 10, 0, tzinfo=FUSO),
            date(2027, 1, 3),
            id="ca09_virada_de_ano",
        ),
        pytest.param(
            datetime(2026, 2, 26, 10, 0, tzinfo=FUSO),
            date(2026, 3, 1),
            id="ca10_fevereiro_sem_dia_29",
        ),
    ],
)
def test_ca09_ca10_janela_atravessa_mes_e_ano(agora, dia):
    e = entrega(1, "Algoritmos", "Seminário", dia)

    visao = agrupar([e], agora)

    assert visao.proximos == [e]


@pytest.mark.parametrize(
    ("dia", "hora"),
    [
        pytest.param(date(2026, 12, 7), None, id="concluida_atrasada"),
        pytest.param(date(2026, 12, 8), time(18, 0), id="concluida_de_hoje"),
        pytest.param(date(2026, 12, 12), None, id="concluida_dos_proximos"),
    ],
)
def test_ca27_entrega_concluida_nao_aparece_em_grupo_nenhum(dia, hora):
    e = entrega(1, "Cálculo II", "Lista 3", dia, hora, done=True)

    visao = agrupar([e], AGORA)

    assert visao.atrasadas == []
    assert visao.hoje == []
    assert visao.proximos == []


def test_ca08_proximos_saem_do_prazo_mais_proximo_para_o_mais_distante():
    dia_12 = entrega(1, "Algoritmos", "Seminário", date(2026, 12, 12))
    dia_09 = entrega(2, "Algoritmos", "Lista 4", date(2026, 12, 9))
    dia_10 = entrega(3, "Algoritmos", "Lista 5", date(2026, 12, 10))

    visao = agrupar([dia_12, dia_09, dia_10], AGORA)

    assert visao.proximos == [dia_09, dia_10, dia_12]


def test_atrasadas_e_hoje_tambem_saem_ordenadas_por_prazo():
    ontem = entrega(1, "Física I", "Relatório", date(2026, 12, 7))
    tres_dias = entrega(2, "Física I", "Lista 2", date(2026, 12, 5))
    as_18h = entrega(3, "Português", "Resumo", date(2026, 12, 8), time(18, 0))
    as_12h = entrega(4, "Português", "Leitura", date(2026, 12, 8), time(12, 0))

    visao = agrupar([ontem, tres_dias, as_18h, as_12h], AGORA)

    assert visao.atrasadas == [tres_dias, ontem]
    assert visao.hoje == [as_12h, as_18h]


def test_ca28_mesmo_prazo_ordena_por_materia():
    fisica = entrega(1, "Física I", "Relatório", date(2026, 12, 12), time(23, 59))
    calculo = entrega(2, "Cálculo II", "Lista 3", date(2026, 12, 12), time(23, 59))

    visao = agrupar([fisica, calculo], AGORA)

    assert visao.proximos == [calculo, fisica]


def test_mesmo_prazo_ordena_materia_sem_acento_e_sem_caixa():
    calculo = entrega(1, "Cálculo II", "Lista 3", date(2026, 12, 12))
    algebra = entrega(2, "álgebra", "Lista 1", date(2026, 12, 12))

    visao = agrupar([calculo, algebra], AGORA)

    assert visao.proximos == [algebra, calculo]


def _lista(qtd_atrasadas, qtd_hoje, qtd_proximos):
    """Monta entregas pendentes: atrasadas em 07/12, de hoje às 18:00 e próximas em 12/12."""
    entregas = []
    for _ in range(qtd_atrasadas):
        entregas.append(entrega(len(entregas) + 1, "Física I", "Lista", date(2026, 12, 7)))
    for _ in range(qtd_hoje):
        entregas.append(
            entrega(len(entregas) + 1, "Português", "Resumo", date(2026, 12, 8), time(18, 0))
        )
    for _ in range(qtd_proximos):
        entregas.append(entrega(len(entregas) + 1, "Algoritmos", "Lista", date(2026, 12, 12)))
    return entregas


@pytest.mark.parametrize(
    ("qtd_atrasadas", "qtd_hoje", "qtd_proximos", "esperado"),
    [
        pytest.param(2, 1, 3, "2 atrasadas, 1 para hoje", id="ca11_proximos_nao_contam"),
        pytest.param(0, 0, 0, "0 atrasadas, 0 para hoje", id="nada_pendente"),
        pytest.param(0, 3, 0, "0 atrasadas, 3 para hoje", id="so_hoje"),
        pytest.param(1, 1, 0, "1 atrasada, 1 para hoje", id="singular_so_para_1"),
    ],
)
def test_ca11_resumo_conta_atrasadas_e_hoje(qtd_atrasadas, qtd_hoje, qtd_proximos, esperado):
    visao = agrupar(_lista(qtd_atrasadas, qtd_hoje, qtd_proximos), AGORA)

    assert visao.resumo == esperado


def test_ca27_concluida_nao_entra_no_resumo():
    concluida = entrega(1, "Cálculo II", "Lista 3", date(2026, 12, 7), done=True)
    pendente = entrega(2, "Física I", "Relatório", date(2026, 12, 7))

    visao = agrupar([concluida, pendente], AGORA)

    assert visao.atrasadas == [pendente]
    assert visao.resumo == "1 atrasada, 0 para hoje"


@pytest.mark.parametrize(
    ("dia", "hora", "esperado"),
    [
        pytest.param(date(2026, 12, 7), time(23, 59), "venceu há 1 dia", id="ca02_ontem_conta_dia_nao_horas"),
        pytest.param(date(2026, 12, 5), time(23, 59), "venceu há 3 dias", id="tres_dias"),
        pytest.param(date(2026, 12, 8), time(9, 0), "venceu há 1 hora", id="ca04_uma_hora"),
        pytest.param(date(2026, 12, 8), time(7, 30), "venceu há 2 horas", id="horas_completas"),
        pytest.param(date(2026, 12, 8), time(9, 40), "venceu há 20 minutos", id="ca37_vinte_minutos"),
        pytest.param(date(2026, 12, 8), time(9, 59), "venceu há 1 minuto", id="um_minuto"),
    ],
)
def test_ca02_ca04_ca37_tempo_relativo_de_atrasada(dia, hora, esperado):
    e = entrega(1, "Cálculo II", "Lista 3", dia, hora)

    assert tempo_relativo(e, AGORA) == esperado


@pytest.mark.parametrize(
    ("dia", "hora", "esperado"),
    [
        pytest.param(date(2026, 12, 8), time(18, 0), "até 18:00", id="ca05_hoje_18h00"),
        pytest.param(date(2026, 12, 8), None, "até 23:59", id="hoje_sem_horario"),
        pytest.param(date(2026, 12, 8), time(10, 0), "até 10:00", id="prazo_igual_ao_agora"),
        pytest.param(date(2026, 12, 9), None, "em 1 dia", id="ca06_amanha"),
        pytest.param(date(2026, 12, 12), None, "em 4 dias", id="quatro_dias"),
        pytest.param(date(2026, 12, 15), None, "em 7 dias", id="ca06_setimo_dia"),
    ],
)
def test_ca05_ca06_tempo_relativo_de_hoje_e_dos_proximos(dia, hora, esperado):
    e = entrega(1, "Português", "Resumo", dia, hora)

    assert tempo_relativo(e, AGORA) == esperado


def test_texto_do_tempo_relativo_combina_com_o_grupo():
    entregas = [
        entrega(1, "Cálculo II", "Lista 3", date(2026, 12, 7)),
        entrega(2, "Física I", "Relatório", date(2026, 12, 8), time(9, 0)),
        entrega(3, "Química", "Exercícios", date(2026, 12, 8), time(9, 40)),
        entrega(4, "Português", "Resumo", date(2026, 12, 8), time(18, 0)),
        entrega(5, "Inglês", "Redação", date(2026, 12, 8), time(10, 0)),
        entrega(6, "Algoritmos", "Seminário", date(2026, 12, 12)),
        entrega(7, "Álgebra", "Lista 1", date(2026, 12, 15)),
    ]

    visao = agrupar(entregas, AGORA)

    assert len(visao.atrasadas) + len(visao.hoje) + len(visao.proximos) == 7
    for e in visao.atrasadas:
        assert tempo_relativo(e, AGORA).startswith("venceu há ")
    for e in visao.hoje:
        assert tempo_relativo(e, AGORA).startswith("até ")
    for e in visao.proximos:
        assert tempo_relativo(e, AGORA).startswith("em ")


def test_atrasada_ha_menos_de_1_minuto():
    # Decisão da dupla para a pergunta em aberto 1 da spec.
    e = entrega(1, "Cálculo II", "Lista 3", date(2026, 12, 8), time(9, 59, 30))

    assert tempo_relativo(e, AGORA) == "venceu há menos de 1 minuto"


def test_tempo_relativo_com_agora_sem_fuso_levanta_value_error():
    e = entrega(1, "Português", "Resumo", date(2026, 12, 8), time(18, 0))

    with pytest.raises(ValueError, match="^agora precisa ter fuso horário$"):
        tempo_relativo(e, datetime(2026, 12, 8, 10, 0))


def _conjunto_misto():
    """8 entregas: 6 pendentes na janela, 1 concluída e 1 fora da janela."""
    return [
        entrega(1, "Física I", "Relatório", date(2026, 12, 12)),
        entrega(2, "Cálculo II", "Lista 3", date(2026, 12, 7)),
        entrega(3, "Português", "Resumo", date(2026, 12, 8), time(18, 0)),
        entrega(4, "Química", "Exercícios", date(2026, 12, 8), time(9, 40)),
        entrega(5, "Inglês", "Redação", date(2026, 12, 8), time(10, 0)),
        entrega(6, "Algoritmos", "Seminário", date(2026, 12, 15)),
        entrega(7, "Álgebra", "Lista 1", date(2026, 12, 9), done=True),
        entrega(8, "História", "Fichamento", date(2026, 12, 16)),
    ]


def test_regra_3_agrupar_nao_altera_a_lista_recebida():
    entregas = _conjunto_misto()
    copia = list(entregas)

    agrupar(entregas, AGORA)

    assert entregas == copia
    assert all(depois is antes for depois, antes in zip(entregas, copia))


def test_regra_1_cada_entrega_pendente_da_janela_cai_em_um_unico_grupo():
    visao = agrupar(_conjunto_misto(), AGORA)

    ids = [e.id for grupo in (visao.atrasadas, visao.hoje, visao.proximos) for e in grupo]
    assert len(ids) == len(set(ids))  # nenhuma entrega em dois grupos
    assert sorted(ids) == [1, 2, 3, 4, 5, 6]  # sem a concluída (7) e a fora da janela (8)


def test_regra_4_mesmo_momento_da_a_mesma_visao():
    entregas = _conjunto_misto()

    assert agrupar(entregas, AGORA) == agrupar(entregas, AGORA)


def test_codigo_da_visao_nao_le_relogio_nem_imprime_nem_abre_arquivo():
    pasta = Path(__file__).resolve().parent.parent / "prazos"
    proibido = re.compile(r"now\(|print\(|open\(")

    for nome in ("agrupamento.py", "modelo.py", "datas.py"):
        codigo = (pasta / nome).read_text(encoding="utf-8")
        assert not proibido.search(codigo), f"{nome} usa relógio, print ou open"
