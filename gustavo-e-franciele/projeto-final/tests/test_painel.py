"""Redesenho para celular: primeiros passos, data de hoje e medidores do resultado.

Valores à mão a partir do PRD: perfil do CA3.1 (40 km/l, R$ 6,00) e turno de
R$ 180,00 com 120 km das 18:00 às 23:00, sem manutenção (CA7.5): líquido
R$ 162,00, R$ 1,35 por km e R$ 32,40 por hora.
"""

from datetime import date, time
from decimal import Decimal

import pytest

from fechaturno import contas, repositorio
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil
from fechaturno.manutencao import ItemManutencao


@pytest.fixture
def cliente(conn):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    return aplicacao.test_client()


@pytest.fixture
def ana(cliente, conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza")
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = usuario_id
    return usuario_id


def html(resposta):
    return resposta.get_data(as_text=True)


def salvar_perfil(conn, usuario_id, minimo=None, meta=None):
    perfil = Perfil(Decimal("40"), Decimal("6.00"), minimo, meta)
    repositorio.salvar_perfil(conn, usuario_id, perfil)


def fechar_turno_do_prd(conn, usuario_id):
    perfil = repositorio.obter_perfil(conn, usuario_id)
    return repositorio.salvar_turno(
        conn, usuario_id, date(2026, 12, 11), Decimal("180"), Decimal("12000"),
        Decimal("12120"), time(18, 0), time(23, 0), perfil,
    )


def salvar_um_item(conn, usuario_id):
    item = ItemManutencao("Óleo e filtro", Decimal("120.00"), Decimal("1000"))
    repositorio.salvar_itens_manutencao(conn, usuario_id, [item])


# Primeiros passos: o guia dentro do uso, na tela de fechar turno
def test_primeiros_passos_mostram_o_que_falta(cliente, conn, ana):
    salvar_perfil(conn, ana)

    pagina = html(cliente.get("/turnos/novo"))

    assert '<section class="cartao primeiros-passos">' in pagina
    assert "1 de 3" in pagina
    assert pagina.count('<li class="feito">') == 1  # o veículo já está configurado
    assert 'href="/manutencao"' in pagina
    assert pagina.index("Configure o veículo") < pagina.index("Salve a manutenção") < pagina.index(
        "Feche o primeiro turno"
    )


def test_turno_fechado_sem_manutencao_continua_pedindo_a_manutencao(cliente, conn, ana):
    salvar_perfil(conn, ana)
    fechar_turno_do_prd(conn, ana)

    pagina = html(cliente.get("/turnos/novo"))

    assert "2 de 3" in pagina
    assert "Salve a manutenção" in pagina


def test_primeiros_passos_somem_quando_tudo_esta_feito(cliente, conn, ana):
    salvar_perfil(conn, ana)
    salvar_um_item(conn, ana)
    fechar_turno_do_prd(conn, ana)

    assert "primeiros-passos" not in html(cliente.get("/turnos/novo"))


# A data já vem com o dia de hoje; quem fecha o turno de ontem troca
def test_data_vem_preenchida_com_hoje(cliente, conn, ana):
    salvar_perfil(conn, ana)

    pagina = html(cliente.get("/turnos/novo"))

    assert f'name="data" type="date" value="{date.today().isoformat()}"' in pagina


def test_data_digitada_volta_quando_ha_erro(cliente, conn, ana):
    salvar_perfil(conn, ana)

    resposta = cliente.post("/turnos/novo", data={
        "data": "2026-12-10", "inicio": "18:00", "fim": "18:00", "ganho": "180",
        "km_inicial": "12000", "km_final": "12120",
    })

    assert 'name="data" type="date" value="2026-12-10"' in html(resposta)


# Medidores do resultado: R$/km contra o mínimo e R$/hora contra a meta
def test_resultado_tem_medidores_contra_o_minimo_e_a_meta(cliente, conn, ana):
    salvar_perfil(conn, ana, minimo=Decimal("1.40"), meta=Decimal("30.00"))
    turno_id = fechar_turno_do_prd(conn, ana)

    pagina = html(cliente.get(f"/turnos/{turno_id}"))

    assert '<meter class="medidor abaixo" min="0" max="1.40" value="1.35"' in pagina
    assert '<meter class="medidor atingiu" min="0" max="30.00" value="32.40"' in pagina


def test_sem_minimo_nem_meta_nao_ha_medidor(cliente, conn, ana):
    salvar_perfil(conn, ana)
    turno_id = fechar_turno_do_prd(conn, ana)

    assert "<meter" not in html(cliente.get(f"/turnos/{turno_id}"))


# Navegação de app: abas embaixo; Sair e Como usar ficam no perfil e no topo
def test_abas_de_baixo_tem_os_quatro_destinos(cliente, conn, ana):
    salvar_perfil(conn, ana)

    pagina = html(cliente.get("/turnos/novo"))
    abas = pagina[pagina.index('<nav class="abas"'):pagina.index("</nav>", pagina.index('<nav class="abas"'))]

    for destino in ('href="/turnos/novo"', 'href="/turnos"', 'href="/manutencao"', 'href="/perfil"'):
        assert destino in abas
    assert 'action="/sair"' not in abas


def test_sair_fica_no_perfil(cliente, conn, ana):
    assert 'action="/sair"' in html(cliente.get("/perfil"))
    assert 'action="/sair"' not in html(cliente.get("/turnos"))
