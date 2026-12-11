from decimal import Decimal

import pytest

from fechaturno.manutencao import ItemManutencao, custo_do_item, custo_por_km
from fechaturno.validacao import validar_item


def item(custo, km, nome="Óleo e filtro"):
    return ItemManutencao(nome=nome, custo=Decimal(custo), km_intervalo=Decimal(km))


# CA7.1: custo por km de um item
def test_custo_por_km_de_um_item():
    assert custo_do_item(item("120.00", "1000")) == Decimal("0.12")  # 120 / 1000


def test_custo_por_km_soma_todos_os_itens_sem_arredondar():
    itens = [item("120.00", "1000"), item("250.00", "15000", "Pneu traseiro")]
    # 0,12 + 0,016666... = 0,136666...
    total = custo_por_km(itens)
    assert total.quantize(Decimal("0.000001")) == Decimal("0.136667")


def test_sem_itens_o_custo_por_km_e_zero():
    assert custo_por_km([]) == Decimal("0")


# Validação do formulário do item
def test_item_valido_vira_item_com_decimal():
    assert validar_item("Óleo e filtro", "120,00", "1000") == item("120.00", "1000")


def test_nome_tem_espacos_removidos():
    assert validar_item("  Relação  ", "180", "20000").nome == "Relação"


def test_custo_zero_e_aceito():
    assert validar_item("Revisão na garantia", "0", "5000").custo == Decimal("0")


# CA7.3: campos inválidos citam o campo
@pytest.mark.parametrize(
    "nome, custo, km, campo",
    [
        ("", "120", "1000", "Nome do item"),
        ("   ", "120", "1000", "Nome do item"),
        ("Óleo", "-1", "1000", "Custo da troca"),
        ("Óleo", "abc", "1000", "Custo da troca"),
        ("Óleo", "", "1000", "Custo da troca"),
        ("Óleo", "120", "0", "Km entre trocas"),
        ("Óleo", "120", "-500", "Km entre trocas"),
        ("Óleo", "120", "mil", "Km entre trocas"),
        ("Óleo", "120", "", "Km entre trocas"),
    ],
)
def test_item_invalido_cita_o_campo(nome, custo, km, campo):
    with pytest.raises(ValueError) as erro:
        validar_item(nome, custo, km)
    assert campo in str(erro.value)
