import dataclasses
from datetime import datetime, timedelta

import pytest

from prazos.datas import FUSO
from prazos.modelo import Entrega, chave_texto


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
