"""Marca ou peça que a pessoa usa em cada item da manutenção (pedido do Gustavo, revisão D20).

Campo livre, só para anotar ("Levorin", "Mobil 20W-50"); não entra em nenhuma conta
e não busca preço em loja nenhuma.
"""

import sqlite3
from decimal import Decimal

import pytest

from fechaturno import contas, repositorio, validacao
from fechaturno.app import criar_app
from fechaturno.manutencao import ItemManutencao


@pytest.fixture
def ana(conn):
    return contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")


@pytest.fixture
def cliente(conn, ana):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    cliente = aplicacao.test_client()
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = ana
    return cliente


def html(resposta):
    return resposta.get_data(as_text=True)


def test_item_sem_marca_continua_como_antes():
    assert ItemManutencao("Óleo e filtro", Decimal("120"), Decimal("1000")).marca == ""


def test_marca_e_guardada_sem_espacos_nas_pontas():
    item = validacao.validar_item("Pneu traseiro", "470,29", "8000", " Levorin ")

    assert item == ItemManutencao("Pneu traseiro", Decimal("470.29"), Decimal("8000"), "Levorin")


def test_marca_com_mais_de_40_caracteres_e_erro():
    with pytest.raises(ValueError, match="Marca: use até 40 caracteres"):
        validacao.validar_item("Pneu traseiro", "470", "8000", "a" * 41)


def test_marca_vai_e_volta_do_banco(conn, ana):
    itens = [ItemManutencao("Pneu traseiro", Decimal("470.29"), Decimal("8000"), "Levorin"),
             ItemManutencao("Óleo e filtro", Decimal("120"), Decimal("1000"))]

    repositorio.salvar_itens_manutencao(conn, ana, itens)

    assert repositorio.listar_itens_manutencao(conn, ana) == itens


def test_banco_antigo_ganha_a_coluna_da_marca(tmp_path):
    caminho = tmp_path / "antigo.db"
    antigo = sqlite3.connect(caminho)
    antigo.executescript(
        """
        CREATE TABLE usuarios (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, hash_senha TEXT NOT NULL);
        CREATE TABLE manutencoes (id INTEGER PRIMARY KEY, usuario_id INTEGER NOT NULL,
            nome TEXT NOT NULL, custo TEXT NOT NULL, km_intervalo TEXT NOT NULL);
        INSERT INTO usuarios (email, hash_senha) VALUES ('gu@email.com', 'h');
        INSERT INTO manutencoes (usuario_id, nome, custo, km_intervalo) VALUES (1, 'Óleo', '120', '1000');
        """
    )
    antigo.close()

    conn = repositorio.conectar(str(caminho))

    assert repositorio.listar_itens_manutencao(conn, 1) == [ItemManutencao("Óleo", Decimal("120"), Decimal("1000"))]
    conn.close()


def test_tela_salva_e_mostra_a_marca(cliente, conn, ana):
    cliente.post("/manutencao", data={
        "acao": "salvar", "nome": ["Pneu traseiro"], "marca": ["Levorin"],
        "custo": ["470,29"], "km_intervalo": ["8000"],
    })

    assert repositorio.listar_itens_manutencao(conn, ana)[0].marca == "Levorin"
    assert 'name="marca" value="Levorin"' in html(cliente.get("/manutencao/1"))  # D25: tela do item
    assert "Levorin · troca de R$" in html(cliente.get("/manutencao/1"))


def test_tela_com_marca_muito_longa_mostra_o_erro_do_item(cliente, conn, ana):
    resposta = cliente.post("/manutencao", data={
        "acao": "salvar", "nome": ["Pneu traseiro"], "marca": ["a" * 41],
        "custo": ["470"], "km_intervalo": ["8000"],
    })

    assert "Item 1: Marca: use até 40 caracteres" in html(resposta)
    assert repositorio.listar_itens_manutencao(conn, ana) == []
