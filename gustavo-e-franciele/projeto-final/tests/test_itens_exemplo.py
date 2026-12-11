from decimal import Decimal

import pytest

from fechaturno.manutencao import ItemManutencao, custo_por_km, itens_exemplo


def centavos(valor):
    return valor.quantize(Decimal("0.01"))


# CA7.2: lista pronta de moto
def test_lista_de_moto_tem_os_itens_comuns_na_ordem():
    assert [item.nome for item in itens_exemplo("moto")] == [
        "Óleo e filtro",
        "Pneu traseiro",
        "Pneu dianteiro",
        "Pastilhas de freio",
        "Relação (coroa, pinhão e corrente)",
        "Fluido de freio",
    ]


def test_oleo_da_moto_custa_120_a_cada_1000_km():
    oleo = itens_exemplo("moto")[0]
    assert oleo == ItemManutencao("Óleo e filtro", Decimal("120.00"), Decimal("1000"))


def test_itens_da_moto_somam_peca_e_mao_de_obra():
    itens = {item.nome: item.custo for item in itens_exemplo("moto")}
    assert itens["Pneu traseiro"] == Decimal("470.29")  # 420,29 + 50 de montagem
    assert itens["Relação (coroa, pinhão e corrente)"] == Decimal("271.98")  # 206,98 + 65


def test_moto_custa_cerca_de_27_centavos_por_km():
    # 0,120 + 0,0588 + 0,0226 + 0,0438 + 0,0181 + 0,0076 = 0,2710
    assert centavos(custo_por_km(itens_exemplo("moto"))) == Decimal("0.27")


# CA7.2: lista pronta de carro
def test_lista_de_carro_tem_os_itens_comuns_na_ordem():
    assert [item.nome for item in itens_exemplo("carro")] == [
        "Óleo e filtro",
        "Filtro de ar",
        "Jogo de pneus (4)",
        "Pastilhas de freio",
        "Alinhamento e balanceamento",
        "Correia dentada",
        "Fluido de freio",
    ]


def test_carro_custa_cerca_de_17_centavos_por_km():
    # 0,070 + 0,006 + 0,0375 + 0,015 + 0,020 + 0,018 + 0,0075 = 0,174
    assert centavos(custo_por_km(itens_exemplo("carro"))) == Decimal("0.17")


@pytest.mark.parametrize("tipo", ["moto", "carro"])
def test_todos_os_itens_de_exemplo_sao_validos(tipo):
    for item in itens_exemplo(tipo):
        assert item.custo >= 0
        assert item.km_intervalo > 0


@pytest.mark.parametrize("tipo", ["Moto", " CARRO "])
def test_tipo_aceita_maiusculas_e_espacos(tipo):
    assert itens_exemplo(tipo)


@pytest.mark.parametrize("tipo", ["caminhão", "", None])
def test_tipo_invalido_e_erro(tipo):
    with pytest.raises(ValueError, match="Tipo de veículo"):
        itens_exemplo(tipo)


def test_mudar_a_lista_devolvida_nao_estraga_o_exemplo():
    lista = itens_exemplo("moto")
    lista.clear()
    assert len(itens_exemplo("moto")) == 6
