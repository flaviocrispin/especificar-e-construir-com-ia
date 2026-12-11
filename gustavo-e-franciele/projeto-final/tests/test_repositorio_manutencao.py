from datetime import date, time
from decimal import Decimal

from fechaturno import repositorio
from fechaturno.calculos import Perfil
from fechaturno.manutencao import ItemManutencao

PERFIL = Perfil(consumo=Decimal("40"), preco_combustivel=Decimal("6.00"))


def novo_usuario(conn, email="gu@email.com"):
    return repositorio.inserir_usuario(conn, email, "hash-qualquer")


def item(nome, custo, km):
    return ItemManutencao(nome=nome, custo=Decimal(custo), km_intervalo=Decimal(km))


OLEO = item("Óleo e filtro", "120.00", "1000")
PNEU = item("Pneu traseiro", "250.00", "15000")


def test_usuario_sem_itens_tem_lista_vazia(conn):
    assert repositorio.listar_itens_manutencao(conn, novo_usuario(conn)) == []


def test_salva_e_lista_os_itens_na_ordem(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_itens_manutencao(conn, usuario_id, [OLEO, PNEU])
    assert repositorio.listar_itens_manutencao(conn, usuario_id) == [OLEO, PNEU]


def test_valores_voltam_como_decimal_exato(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_itens_manutencao(conn, usuario_id, [item("Relação", "189.90", "20000")])
    lido = repositorio.listar_itens_manutencao(conn, usuario_id)[0]
    assert str(lido.custo) == "189.90"


def test_salvar_de_novo_substitui_a_lista(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_itens_manutencao(conn, usuario_id, [OLEO, PNEU])
    repositorio.salvar_itens_manutencao(conn, usuario_id, [PNEU])
    assert repositorio.listar_itens_manutencao(conn, usuario_id) == [PNEU]


def test_cada_usuario_ve_so_os_proprios_itens(conn):
    ana = novo_usuario(conn, "ana@email.com")
    beto = novo_usuario(conn, "beto@email.com")
    repositorio.salvar_itens_manutencao(conn, ana, [OLEO])
    assert repositorio.listar_itens_manutencao(conn, beto) == []


# O perfil lido já traz o custo de manutenção por km somado
def test_perfil_sem_itens_tem_manutencao_zero(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)
    assert repositorio.obter_perfil(conn, usuario_id).manutencao_km == Decimal("0")


def test_perfil_soma_o_custo_por_km_dos_itens(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)
    repositorio.salvar_itens_manutencao(conn, usuario_id, [OLEO, PNEU])
    manutencao = repositorio.obter_perfil(conn, usuario_id).manutencao_km
    assert manutencao.quantize(Decimal("0.000001")) == Decimal("0.136667")  # 0,12 + 0,01667


# CA7.6: mudar os itens depois não altera turnos antigos
def test_turno_antigo_mantem_a_manutencao_da_epoca(conn):
    usuario_id = novo_usuario(conn)
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)
    repositorio.salvar_itens_manutencao(conn, usuario_id, [item("Óleo", "150", "1000")])
    perfil_da_epoca = repositorio.obter_perfil(conn, usuario_id)  # 0,15/km
    turno_id = repositorio.salvar_turno(
        conn, usuario_id, date(2026, 12, 10), Decimal("180.00"), Decimal("0"),
        Decimal("120"), time(18, 0), time(23, 0), perfil_da_epoca,
    )
    repositorio.salvar_itens_manutencao(conn, usuario_id, [item("Óleo", "300", "1000")])
    turno = repositorio.obter_turno(conn, usuario_id, turno_id)
    assert turno.resultado.manutencao == Decimal("18.00")  # 120 x 0,15, ainda
    assert turno.resultado.liquido == Decimal("144.00")
    assert repositorio.obter_perfil(conn, usuario_id).manutencao_km == Decimal("0.3")
