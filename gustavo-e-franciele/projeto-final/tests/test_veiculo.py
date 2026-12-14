import sqlite3
from decimal import Decimal

import pytest

from fechaturno import repositorio, validacao
from fechaturno.calculos import Perfil
from fechaturno.contas import criar_conta
from fechaturno.manutencao import ItemManutencao, itens_exemplo

PERFIL = Perfil(consumo=Decimal("40"), preco_combustivel=Decimal("6.00"))


@pytest.fixture
def usuario_id(conn):
    return criar_conta(conn, "gu@email.com", "senha1234", "Gustavo Noronha")


# CA2.6: tipo moto ou carro; apelido opcional, até 40 caracteres
def test_moto_com_apelido_sem_espacos_nas_pontas():
    assert validacao.validar_veiculo("moto", " Crosser 150 ") == validacao.Veiculo(tipo="moto", apelido="Crosser 150")


def test_tipo_aceita_maiuscula_e_apelido_e_opcional():
    assert validacao.validar_veiculo(" Carro ", "") == validacao.Veiculo(tipo="carro", apelido="")
    assert validacao.validar_veiculo("carro", None) == validacao.Veiculo(tipo="carro", apelido="")


@pytest.mark.parametrize("tipo", ["", "   ", None, "bicicleta", "caminhão"])
def test_tipo_invalido_e_erro(tipo):
    with pytest.raises(ValueError, match="Tipo de veículo: escolha moto ou carro"):
        validacao.validar_veiculo(tipo, "Crosser 150")


def test_apelido_com_40_caracteres_e_aceito():
    assert validacao.validar_veiculo("moto", "a" * 40).apelido == "a" * 40


def test_apelido_com_41_caracteres_e_erro():
    with pytest.raises(ValueError, match="Apelido: use até 40 caracteres"):
        validacao.validar_veiculo("moto", "a" * 41)


# CA2.6: o veículo é guardado com o perfil e volta na próxima vez
def test_perfil_salvo_com_veiculo_devolve_o_veiculo(conn, usuario_id):
    repositorio.salvar_perfil(conn, usuario_id, PERFIL, validacao.Veiculo("moto", "Crosser 150"))

    assert repositorio.obter_veiculo(conn, usuario_id) == validacao.Veiculo("moto", "Crosser 150")
    assert repositorio.obter_perfil(conn, usuario_id) == PERFIL


def test_sem_perfil_nao_tem_veiculo(conn, usuario_id):
    assert repositorio.obter_veiculo(conn, usuario_id) is None


def test_salvar_de_novo_troca_o_veiculo(conn, usuario_id):
    repositorio.salvar_perfil(conn, usuario_id, PERFIL, validacao.Veiculo("moto", "Crosser 150"))
    repositorio.salvar_perfil(conn, usuario_id, PERFIL, validacao.Veiculo("carro", ""))

    assert repositorio.obter_veiculo(conn, usuario_id) == validacao.Veiculo("carro", "")


def test_salvar_perfil_sem_veiculo_mantem_o_veiculo_que_ja_tinha(conn, usuario_id):
    repositorio.salvar_perfil(conn, usuario_id, PERFIL, validacao.Veiculo("moto", "Crosser 150"))
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)

    assert repositorio.obter_veiculo(conn, usuario_id) == validacao.Veiculo("moto", "Crosser 150")


def test_banco_antigo_ganha_as_colunas_do_veiculo(tmp_path):
    caminho = tmp_path / "antigo.db"
    antigo = sqlite3.connect(caminho)
    antigo.executescript(
        """
        CREATE TABLE usuarios (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, hash_senha TEXT NOT NULL);
        CREATE TABLE perfis (usuario_id INTEGER PRIMARY KEY, consumo TEXT NOT NULL,
            preco_combustivel TEXT NOT NULL, minimo_km TEXT, meta_hora TEXT);
        INSERT INTO usuarios (email, hash_senha) VALUES ('velho@email.com', 'h');
        INSERT INTO perfis (usuario_id, consumo, preco_combustivel) VALUES (1, '40', '6.00');
        """
    )
    antigo.close()

    conn = repositorio.conectar(str(caminho))
    assert repositorio.obter_perfil(conn, 1) == PERFIL  # o perfil antigo continua valendo
    assert repositorio.obter_veiculo(conn, 1) is None  # ainda sem tipo escolhido
    conn.close()


# CA2.7: a lista pronta da manutenção segue o tipo do veículo
def test_moto_sem_itens_salvos_recebe_a_lista_de_moto(conn, usuario_id):
    repositorio.salvar_perfil(conn, usuario_id, PERFIL, validacao.Veiculo("moto", ""))

    itens, e_exemplo = repositorio.itens_para_editar(conn, usuario_id)

    assert itens == itens_exemplo("moto")
    assert e_exemplo is True


def test_carro_sem_itens_salvos_recebe_a_lista_de_carro(conn, usuario_id):
    repositorio.salvar_perfil(conn, usuario_id, PERFIL, validacao.Veiculo("carro", ""))

    itens, e_exemplo = repositorio.itens_para_editar(conn, usuario_id)

    assert itens == itens_exemplo("carro")
    assert e_exemplo is True


def test_sem_veiculo_escolhido_recebe_a_lista_de_moto(conn, usuario_id):
    itens, e_exemplo = repositorio.itens_para_editar(conn, usuario_id)

    assert itens == itens_exemplo("moto")
    assert e_exemplo is True


def test_itens_salvos_vem_no_lugar_da_lista_pronta(conn, usuario_id):
    repositorio.salvar_perfil(conn, usuario_id, PERFIL, validacao.Veiculo("carro", ""))
    meus = [ItemManutencao("Óleo e filtro", Decimal("120.00"), Decimal("1000"))]
    repositorio.salvar_itens_manutencao(conn, usuario_id, meus)

    itens, e_exemplo = repositorio.itens_para_editar(conn, usuario_id)

    assert itens == meus
    assert e_exemplo is False
