from decimal import Decimal

from fechaturno import repositorio
from fechaturno.calculos import Perfil


def novo_usuario(conn, email="gu@email.com"):
    return repositorio.inserir_usuario(conn, email, "hash-qualquer")


PERFIL = Perfil(
    consumo=Decimal("40"),
    preco_combustivel=Decimal("5.89"),
    minimo_km=Decimal("1.30"),
    meta_hora=Decimal("30"),
)


# CA3.7 depende disto: quem nunca configurou não tem perfil
def test_usuario_sem_perfil_devolve_none(conn):
    assert repositorio.obter_perfil(conn, novo_usuario(conn)) is None


# CA2.1: o que foi salvo volta igual na próxima vez
def test_salva_e_le_o_mesmo_perfil(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)
    assert repositorio.obter_perfil(conn, usuario_id) == PERFIL


def test_dinheiro_volta_como_decimal_exato(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)
    lido = repositorio.obter_perfil(conn, usuario_id)
    assert isinstance(lido.preco_combustivel, Decimal)
    assert str(lido.preco_combustivel) == "5.89"


def test_minimo_e_meta_vazios_voltam_como_none(conn):
    usuario_id = novo_usuario(conn)
    sem_metas = Perfil(consumo=Decimal("35"), preco_combustivel=Decimal("6.20"))
    repositorio.salvar_perfil(conn, usuario_id, sem_metas)
    assert repositorio.obter_perfil(conn, usuario_id) == sem_metas


def test_salvar_de_novo_substitui_o_perfil(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)
    novo = Perfil(consumo=Decimal("45"), preco_combustivel=Decimal("6.10"))
    repositorio.salvar_perfil(conn, usuario_id, novo)
    assert repositorio.obter_perfil(conn, usuario_id) == novo
    assert conn.execute("SELECT COUNT(*) FROM perfis").fetchone()[0] == 1


# Premissa 7: cada usuário só vê o próprio perfil
def test_cada_usuario_ve_so_o_proprio_perfil(conn):
    ana = novo_usuario(conn, "ana@email.com")
    beto = novo_usuario(conn, "beto@email.com")
    repositorio.salvar_perfil(conn, ana, PERFIL)
    assert repositorio.obter_perfil(conn, beto) is None
