import dataclasses
from datetime import datetime, timedelta

import pytest

from prazos.datas import FUSO
from prazos.modelo import Entrega, chave_texto, de_dict, para_dict


def test_fuso_e_utc_menos_3():
    assert FUSO.utcoffset(None) == timedelta(hours=-3)


def test_entrega_aceita_campos_obrigatorios_e_usa_padroes():
    prazo = datetime(2026, 12, 12, 23, 59, tzinfo=FUSO)

    e = Entrega(id=1, title="Lista 3", dueAt=prazo, courseName="Cálculo II")

    assert e.id == 1
    assert e.title == "Lista 3"
    assert e.dueAt == prazo
    assert e.courseName == "Cálculo II"
    assert e.type is None
    assert e.url is None
    assert e.done is False


def test_entrega_e_imutavel():
    e = Entrega(
        id=1,
        title="Lista 3",
        dueAt=datetime(2026, 12, 12, 23, 59, tzinfo=FUSO),
        courseName="Cálculo II",
    )

    with pytest.raises(dataclasses.FrozenInstanceError):
        e.done = True


@pytest.mark.parametrize(
    ("texto", "esperado"),
    [
        ("Cálculo II", "calculo ii"),
        ("  Física I ", "fisica i"),
        ("CÁLCULO II", "calculo ii"),
        ("Análise e Projeto de Algoritmos", "analise e projeto de algoritmos"),
        ("", ""),
    ],
)
def test_chave_texto_ignora_acento_caixa_e_espacos_nas_pontas(texto, esperado):
    assert chave_texto(texto) == esperado


def _entrega_exemplo(**mudancas):
    campos = dict(
        id=3,
        title="Lista 3",
        dueAt=datetime(2026, 12, 12, 23, 59, tzinfo=FUSO),
        courseName="Cálculo II",
    )
    campos.update(mudancas)
    return Entrega(**campos)


def test_para_dict_usa_os_nomes_do_arquivo_e_iso_8601_com_fuso():
    assert para_dict(_entrega_exemplo()) == {
        "id": 3,
        "title": "Lista 3",
        "dueAt": "2026-12-12T23:59:00-03:00",
        "courseName": "Cálculo II",
        "type": None,
        "url": None,
        "done": False,
    }


@pytest.mark.parametrize(
    "entrega",
    [
        pytest.param(_entrega_exemplo(), id="pendente"),
        pytest.param(_entrega_exemplo(done=True), id="concluida"),
        pytest.param(
            _entrega_exemplo(dueAt=datetime(2026, 12, 8, 9, 40, tzinfo=FUSO)),
            id="com_horario",
        ),
    ],
)
def test_de_dict_desfaz_para_dict(entrega):
    assert de_dict(para_dict(entrega)) == entrega


def test_de_dict_aceita_arquivo_sem_type_e_url():
    d = para_dict(_entrega_exemplo())
    del d["type"], d["url"]

    assert de_dict(d) == _entrega_exemplo()


@pytest.mark.parametrize(
    ("campo", "valor"),
    [
        pytest.param("title", None, id="falta_title"),
        pytest.param("id", "3", id="id_como_texto"),
        pytest.param("id", True, id="id_como_booleano"),
        pytest.param("courseName", 7, id="materia_como_numero"),
        pytest.param("done", "sim", id="done_como_texto"),
        pytest.param("dueAt", "2026-12-12T23:59:00", id="dueAt_sem_fuso"),
        pytest.param("dueAt", "amanhã", id="dueAt_que_nao_e_data"),
        pytest.param("type", 1, id="type_como_numero"),
    ],
)
def test_de_dict_recusa_entrega_invalida(campo, valor):
    d = para_dict(_entrega_exemplo())
    if valor is None:
        del d[campo]
    else:
        d[campo] = valor

    with pytest.raises((ValueError, KeyError, TypeError)):
        de_dict(d)
