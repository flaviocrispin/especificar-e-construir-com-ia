import logging
import sqlite3

import pytest

from fechaturno import repositorio
from fechaturno.contas import criar_conta


def contar_usuarios(conn):
    return conn.execute("SELECT COUNT(*) FROM usuarios").fetchone()[0]


# CA1.6 e CA1.7: a conta guarda nome e telefone
def test_conta_guarda_nome_e_telefone_so_com_digitos(conn):
    usuario_id = criar_conta(conn, "gu@email.com", "senha1234", " Gustavo Noronha ", "(11) 91234-5678")
    usuario = repositorio.obter_usuario(conn, usuario_id)
    assert usuario["nome"] == "Gustavo Noronha"
    assert usuario["telefone"] == "11912345678"
    assert usuario["email"] == "gu@email.com"


def test_telefone_e_opcional(conn):
    usuario_id = criar_conta(conn, "gu@email.com", "senha1234", "Gustavo Noronha")
    assert repositorio.obter_usuario(conn, usuario_id)["telefone"] == ""


def test_nome_em_branco_nao_cria_conta(conn):
    with pytest.raises(ValueError, match="Nome: informe seu nome"):
        criar_conta(conn, "gu@email.com", "senha1234", "   ")
    assert contar_usuarios(conn) == 0


def test_telefone_invalido_nao_cria_conta(conn):
    with pytest.raises(ValueError, match="Telefone"):
        criar_conta(conn, "gu@email.com", "senha1234", "Gustavo", "91234-5678")
    assert contar_usuarios(conn) == 0


def test_usuario_que_nao_existe_devolve_none(conn):
    assert repositorio.obter_usuario(conn, 999) is None


# Design, Privacidade: nome e telefone nunca vão para o log
def test_log_nao_tem_nome_nem_telefone(conn, caplog):
    caplog.set_level(logging.INFO)
    criar_conta(conn, "gu@email.com", "senha1234", "Gustavo Noronha", "(11) 91234-5678")
    assert "Gustavo" not in caplog.text
    assert "91234" not in caplog.text


# Design, Persistência: banco criado antes das colunas novas continua funcionando
def test_banco_antigo_ganha_as_colunas_novas_sem_perder_dados(tmp_path):
    caminho = tmp_path / "antigo.db"
    antigo = sqlite3.connect(caminho)
    antigo.execute(
        "CREATE TABLE usuarios (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, hash_senha TEXT NOT NULL)"
    )
    antigo.execute("INSERT INTO usuarios (email, hash_senha) VALUES ('velho@email.com', 'h')")
    antigo.commit()
    antigo.close()

    conn = repositorio.conectar(str(caminho))
    usuario = repositorio.obter_usuario(conn, 1)
    assert usuario["email"] == "velho@email.com"
    assert usuario["nome"] == ""
    assert usuario["telefone"] == ""
    conn.close()
