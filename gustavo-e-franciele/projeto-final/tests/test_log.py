import logging
from datetime import date, time
from decimal import Decimal

import pytest

from fechaturno import repositorio
from fechaturno.calculos import Perfil
from fechaturno.contas import autenticar, criar_conta

PERFIL = Perfil(consumo=Decimal("40"), preco_combustivel=Decimal("6.00"))


def mensagens(caplog, nivel=logging.INFO):
    return [r.getMessage() for r in caplog.records if r.levelno >= nivel]


def sem_erros(caplog):
    return all(r.levelno < logging.ERROR for r in caplog.records)


# Conta criada
def test_criar_conta_registra_o_id_e_nunca_a_senha(conn, caplog):
    caplog.set_level(logging.INFO)
    usuario_id = criar_conta(conn, "gustavo@email.com", "senha1234", "Gustavo Noronha")
    assert f"Conta criada: usuário {usuario_id}" in mensagens(caplog)
    assert "senha1234" not in caplog.text


def test_email_repetido_nao_e_registrado_como_erro(conn, caplog):
    criar_conta(conn, "gustavo@email.com", "senha1234", "Gustavo Noronha")
    caplog.set_level(logging.INFO)
    with pytest.raises(ValueError):
        criar_conta(conn, "gustavo@email.com", "senha1234", "Gustavo Noronha")
    assert sem_erros(caplog)


# Login com falha: aviso com e-mail mascarado, sem senha
def test_login_com_senha_errada_registra_aviso_com_email_mascarado(conn, caplog):
    criar_conta(conn, "gustavo@email.com", "senha1234", "Gustavo Noronha")
    caplog.set_level(logging.INFO)
    autenticar(conn, "gustavo@email.com", "senhaerrada")
    assert mensagens(caplog, logging.WARNING) == ["Login com falha: gu***@email.com"]
    assert "gustavo@" not in caplog.text
    assert "senhaerrada" not in caplog.text


def test_login_com_email_que_nao_existe_tambem_registra_aviso(conn, caplog):
    caplog.set_level(logging.INFO)
    autenticar(conn, "a@x.com", "senha1234")
    assert mensagens(caplog, logging.WARNING) == ["Login com falha: a***@x.com"]


def test_login_certo_nao_registra_aviso(conn, caplog):
    criar_conta(conn, "gustavo@email.com", "senha1234", "Gustavo Noronha")
    caplog.set_level(logging.INFO)
    autenticar(conn, "gustavo@email.com", "senha1234")
    assert mensagens(caplog, logging.WARNING) == []


# Turno fechado
def test_salvar_turno_registra_turno_e_usuario(conn, caplog):
    usuario_id = repositorio.inserir_usuario(conn, "gu@email.com", "hash")
    caplog.set_level(logging.INFO)
    turno_id = repositorio.salvar_turno(
        conn, usuario_id, date(2026, 12, 10), Decimal("180"), Decimal("0"),
        Decimal("120"), time(18, 0), time(23, 0), PERFIL,
    )
    assert f"Turno fechado: turno {turno_id}, usuário {usuario_id}" in mensagens(caplog)


def test_turno_invalido_nao_registra_turno_nem_erro(conn, caplog):
    usuario_id = repositorio.inserir_usuario(conn, "gu@email.com", "hash")
    caplog.set_level(logging.INFO)
    with pytest.raises(ValueError):
        repositorio.salvar_turno(
            conn, usuario_id, date(2026, 12, 10), Decimal("180"), Decimal("120"),
            Decimal("0"), time(18, 0), time(23, 0), PERFIL,
        )
    assert "Turno fechado" not in caplog.text
    assert sem_erros(caplog)
