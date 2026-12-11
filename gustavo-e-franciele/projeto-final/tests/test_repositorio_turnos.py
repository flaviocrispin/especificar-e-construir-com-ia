from datetime import date, time
from decimal import Decimal

import pytest

from fechaturno import repositorio
from fechaturno.calculos import Perfil

PERFIL = Perfil(
    consumo=Decimal("40"), preco_combustivel=Decimal("6.00"), minimo_km=Decimal("1.30")
)


def novo_usuario(conn, email="gu@email.com"):
    return repositorio.inserir_usuario(conn, email, "hash-qualquer")


def salvar(conn, usuario_id, dia=date(2026, 12, 10), inicio=time(18, 0), fim=time(23, 0),
           ganho="180.00", km_inicial="12000", km_final="12120", perfil=PERFIL):
    return repositorio.salvar_turno(
        conn, usuario_id, dia, Decimal(ganho), Decimal(km_inicial), Decimal(km_final),
        inicio, fim, perfil,
    )


def contar(conn, tabela):
    return conn.execute(f"SELECT COUNT(*) FROM {tabela}").fetchone()[0]


# CA3.1 + CA6.1: o turno salvo volta com os dados e o resultado calculado
def test_salva_e_le_o_turno_com_resultado(conn):
    usuario_id = novo_usuario(conn)
    turno_id = salvar(conn, usuario_id)
    turno = repositorio.obter_turno(conn, usuario_id, turno_id)
    assert turno.id == turno_id
    assert turno.data == date(2026, 12, 10)
    assert (turno.inicio, turno.fim) == (time(18, 0), time(23, 0))
    assert turno.resultado.ganho == Decimal("180.00")
    assert turno.resultado.liquido == Decimal("162.00")
    assert turno.resultado.rs_km_liquido == Decimal("1.35")
    assert turno.resultado.veredito_km == "atingiu"


# CA3.2: turno que passa da meia-noite fica com a data do início
def test_turno_da_madrugada_fica_com_a_data_do_inicio(conn):
    usuario_id = novo_usuario(conn)
    turno_id = salvar(conn, usuario_id, inicio=time(19, 0), fim=time(1, 30))
    assert repositorio.obter_turno(conn, usuario_id, turno_id).data == date(2026, 12, 10)


# CA3.3, CA3.4, CA3.8: turno inválido não é salvo
@pytest.mark.parametrize(
    "dados",
    [
        {"inicio": time(18, 0), "fim": time(18, 0)},
        {"km_inicial": "12120", "km_final": "12000"},
        {"ganho": "-1"},
    ],
)
def test_turno_invalido_nao_e_salvo(conn, dados):
    usuario_id = novo_usuario(conn)
    with pytest.raises(ValueError):
        salvar(conn, usuario_id, **dados)
    assert contar(conn, "turnos") == 0


# CA6.2: mudar o perfil depois não altera o turno antigo
def test_turno_antigo_mantem_o_perfil_da_epoca(conn):
    usuario_id = novo_usuario(conn)
    turno_id = salvar(conn, usuario_id, perfil=PERFIL)
    repositorio.salvar_perfil(
        conn, usuario_id, Perfil(consumo=Decimal("40"), preco_combustivel=Decimal("7.00"))
    )
    turno = repositorio.obter_turno(conn, usuario_id, turno_id)
    assert turno.perfil == PERFIL
    assert turno.resultado.combustivel == Decimal("18.00")  # ainda com R$ 6,00


# CA6.1: do mais recente para o mais antigo
def test_lista_do_mais_recente_para_o_mais_antigo(conn):
    usuario_id = novo_usuario(conn)
    salvar(conn, usuario_id, dia=date(2026, 12, 8))
    salvar(conn, usuario_id, dia=date(2026, 12, 10), inicio=time(8, 0), fim=time(12, 0))
    salvar(conn, usuario_id, dia=date(2026, 12, 9))
    salvar(conn, usuario_id, dia=date(2026, 12, 10), inicio=time(18, 0), fim=time(23, 0))
    lista = repositorio.listar_turnos(conn, usuario_id)
    assert [(t.data.day, t.inicio.hour) for t in lista] == [(10, 18), (10, 8), (9, 18), (8, 18)]


# CA6.4: sem turnos
def test_lista_vazia_quando_nao_ha_turnos(conn):
    assert repositorio.listar_turnos(conn, novo_usuario(conn)) == []


# CA6.3: cada usuário só vê os próprios turnos
def test_cada_usuario_ve_so_os_proprios_turnos(conn):
    ana = novo_usuario(conn, "ana@email.com")
    beto = novo_usuario(conn, "beto@email.com")
    turno_da_ana = salvar(conn, ana)
    salvar(conn, beto, ganho="100.00")
    assert [t.id for t in repositorio.listar_turnos(conn, ana)] == [turno_da_ana]
    assert repositorio.obter_turno(conn, beto, turno_da_ana) is None


def test_turno_que_nao_existe_devolve_none(conn):
    assert repositorio.obter_turno(conn, novo_usuario(conn), 999) is None


# CA5.6: turno sem corridas
def test_turno_sem_corridas_nao_tem_corridas_nem_avisos(conn):
    usuario_id = novo_usuario(conn)
    turno = repositorio.obter_turno(conn, usuario_id, salvar(conn, usuario_id))
    assert turno.corridas == []
    assert turno.avisos == []


# CA5.1, CA5.2, CA5.3: corridas lançadas no turno
def test_corridas_voltam_na_ordem_com_resultado_e_avisos(conn):
    usuario_id = novo_usuario(conn)
    turno_id = salvar(conn, usuario_id)
    repositorio.adicionar_corrida(conn, usuario_id, turno_id, Decimal("12.00"), Decimal("8"))
    repositorio.adicionar_corrida(conn, usuario_id, turno_id, Decimal("10.00"), Decimal("8"))
    turno = repositorio.obter_turno(conn, usuario_id, turno_id)
    assert [(c.valor, c.km) for c in turno.corridas] == [
        (Decimal("12.00"), Decimal("8")),
        (Decimal("10.00"), Decimal("8")),
    ]
    assert turno.corridas[0].resultado.liquido == Decimal("10.80")
    assert turno.corridas[1].resultado.veredito_km == "abaixo"  # 1,10 < 1,30
    assert turno.avisos == [
        "As corridas somam R$ 22,00; o turno tem R$ 180,00 (diferença R$ 158,00)"
    ]


# CA5.5: corrida inválida não é salva
def test_corrida_invalida_nao_e_salva(conn):
    usuario_id = novo_usuario(conn)
    turno_id = salvar(conn, usuario_id)
    with pytest.raises(ValueError, match="Km da corrida"):
        repositorio.adicionar_corrida(conn, usuario_id, turno_id, Decimal("12"), Decimal("0"))
    assert contar(conn, "corridas") == 0


# CA6.3: não dá para lançar corrida no turno de outra pessoa
def test_nao_adiciona_corrida_em_turno_de_outro_usuario(conn):
    ana = novo_usuario(conn, "ana@email.com")
    beto = novo_usuario(conn, "beto@email.com")
    turno_da_ana = salvar(conn, ana)
    with pytest.raises(ValueError, match="Turno não encontrado"):
        repositorio.adicionar_corrida(conn, beto, turno_da_ana, Decimal("12"), Decimal("8"))
    assert contar(conn, "corridas") == 0
