import dataclasses
from datetime import datetime

import pytest

from prazos.datas import FUSO
from prazos.modelo import EntradaInvalida, Entrega
from prazos.operacoes import concluir


def _entrega(id, curso, titulo, done=False):
    prazo = datetime(2026, 12, 12, 23, 59, tzinfo=FUSO)
    return Entrega(id=id, title=titulo, dueAt=prazo, courseName=curso, done=done)


def _tres_entregas(terceira_concluida=False):
    return [
        _entrega(1, "Física I", "Relatório 1"),
        _entrega(2, "Português", "Resumo"),
        _entrega(3, "Cálculo II", "Lista 3", done=terceira_concluida),
    ]


def test_ca29_concluir_marca_so_aquela_entrega_e_nao_altera_a_lista_recebida():
    entregas = _tres_entregas()
    copia = list(entregas)

    novas, concluida = concluir(entregas, 3)

    assert concluida == dataclasses.replace(entregas[2], done=True)
    assert novas == [entregas[0], entregas[1], concluida]  # mesma ordem, nada apagado
    assert entregas == copia  # a lista recebida fica igual


def test_ca30_numero_que_nao_existe_levanta_entrada_invalida():
    with pytest.raises(EntradaInvalida) as erro:
        concluir(_tres_entregas(), 9)

    assert erro.value.mensagem == (
        "Entrega #9 não encontrada. Veja os números na visão: python -m prazos"
    )


def test_ca31_entrega_ja_concluida_levanta_entrada_invalida():
    with pytest.raises(EntradaInvalida) as erro:
        concluir(_tres_entregas(terceira_concluida=True), 3)

    assert erro.value.mensagem == "Entrega #3 já está concluída."
