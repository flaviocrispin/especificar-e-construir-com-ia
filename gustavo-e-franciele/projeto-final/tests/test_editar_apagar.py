"""Editar e apagar turnos, página do dia (CA6.8 a CA6.11, jornada J7, revisão D24).

Pedido do Gustavo em 16/12: ele errou o ganho de um turno no celular e não tinha
como corrigir nem apagar.

Números à mão, perfil da J1 na época: 40 km/l a R$ 6,00 (R$ 0,15 por km) +
manutenção R$ 0,15 por km = R$ 0,30 por km. Depois, o combustível sobe para R$ 6,50.
- 15/12, almoço 11:00–15:00: R$ 80,00, 40 km, sobram R$ 68,00;
- 15/12, janta 18:00–23:00: iFood R$ 120,00 em 14 corridas, 60 km, sobram R$ 102,00;
  editada para iFood R$ 150,00 em 16: 150 − 9,00 − 9,00 = R$ 132,00 (preço da época).
  Com o preço de hoje seria 60 ÷ 40 × 6,50 = 9,75 de combustível e R$ 131,25: não é o que vale;
- 16/12, teste 08:00–09:00: R$ 50,00, 10 km, sobram R$ 47,00 (50 − 1,50 − 1,50);
  editado para R$ 60,00: sobram R$ 57,00;
- dia 15/12: bruto R$ 200,00 − R$ 15,00 − R$ 15,00 = R$ 170,00.
"""

from datetime import date, time
from decimal import Decimal

import pytest

from fechaturno import aplicativos, contas, repositorio
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil

EPOCA = Perfil(Decimal("40"), Decimal("6.00"), Decimal("1.30"), Decimal("25.00"), Decimal("0.15"))
HOJE = Perfil(Decimal("40"), Decimal("6.50"), Decimal("1.30"), Decimal("25.00"), Decimal("0.15"))


def html(resposta):
    return resposta.get_data(as_text=True)


def salvar(conn, usuario_id, dia, ganho, km, inicio, fim, apps=()):
    return repositorio.salvar_turno(
        conn, usuario_id, date(2026, 12, dia), Decimal(ganho), Decimal("10000"), Decimal("10000") + Decimal(km),
        inicio, fim, EPOCA, apps=apps,
    )


@pytest.fixture
def ana(conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")
    repositorio.salvar_perfil(conn, usuario_id, EPOCA)
    return usuario_id


@pytest.fixture
def turnos(conn, ana):
    """Almoço, janta (com iFood e uma corrida) e o turno de teste; depois o combustível sobe."""
    ids = {
        "almoco": salvar(conn, ana, 15, "80.00", 40, time(11, 0), time(15, 0)),
        "janta": salvar(conn, ana, 15, "120.00", 60, time(18, 0), time(23, 0),
                        apps=[aplicativos.GanhoApp("iFood", Decimal("120.00"), 14)]),
        "teste": salvar(conn, ana, 16, "50.00", 10, time(8, 0), time(9, 0)),
    }
    repositorio.adicionar_corrida(conn, ana, ids["janta"], Decimal("12.00"), Decimal("8"))
    repositorio.salvar_perfil(conn, ana, HOJE)
    return ids


@pytest.fixture
def cliente(conn, ana):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    cliente = aplicacao.test_client()
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = ana
    return cliente


@pytest.fixture
def bia(conn):
    usuario_id = contas.criar_conta(conn, "bia@exemplo.com", "senha1234", "Bia", tipo_veiculo="moto")
    repositorio.salvar_perfil(conn, usuario_id, EPOCA)
    return usuario_id


JANTA_EDITADA = {
    "data": "2026-12-15", "inicio": "18:00", "fim": "23:00", "ganho": "",
    "km_inicial": "10000", "km_final": "10060",
    "app": ["iFood", ""], "valor_app": ["150,00", ""], "corridas_app": ["16", ""],
}


# Repositório
def test_editar_recalcula_com_o_perfil_da_epoca(conn, ana, turnos):
    ok = repositorio.editar_turno(
        conn, ana, turnos["janta"], date(2026, 12, 15), Decimal("150.00"), Decimal("10000"), Decimal("10060"),
        time(18, 0), time(23, 0), apps=[aplicativos.GanhoApp("iFood", Decimal("150.00"), 16)],
    )

    turno = repositorio.obter_turno(conn, ana, turnos["janta"])
    assert ok is True
    assert turno.perfil.preco_combustivel == Decimal("6.00")  # não os R$ 6,50 de hoje
    assert turno.resultado.combustivel == Decimal("9.00")
    assert turno.resultado.liquido == Decimal("132.00")
    assert turno.apps == [aplicativos.GanhoApp("iFood", Decimal("150.00"), 16)]
    assert len(turno.corridas) == 1  # a corrida lançada continua


def test_editar_com_erro_nao_muda_nada(conn, ana, turnos):
    with pytest.raises(ValueError, match="O km final não pode ser menor que o inicial"):
        repositorio.editar_turno(
            conn, ana, turnos["janta"], date(2026, 12, 15), Decimal("150.00"), Decimal("10000"), Decimal("9000"),
            time(18, 0), time(23, 0),
        )

    assert repositorio.obter_turno(conn, ana, turnos["janta"]).resultado.liquido == Decimal("102.00")


def test_editar_turno_de_outra_pessoa_nao_muda_nada(conn, ana, bia, turnos):
    ok = repositorio.editar_turno(
        conn, bia, turnos["janta"], date(2026, 12, 15), Decimal("999.00"), Decimal("10000"), Decimal("10060"),
        time(18, 0), time(23, 0),
    )

    assert ok is False
    assert repositorio.obter_turno(conn, ana, turnos["janta"]).resultado.ganho == Decimal("120.00")


def test_apagar_turno_leva_corridas_e_aplicativos(conn, ana, turnos):
    assert repositorio.apagar_turno(conn, ana, turnos["janta"]) is True

    assert repositorio.obter_turno(conn, ana, turnos["janta"]) is None
    for tabela in ("corridas", "turno_apps"):
        restantes = conn.execute(f"SELECT COUNT(*) FROM {tabela} WHERE turno_id = ?", (turnos["janta"],)).fetchone()[0]
        assert restantes == 0


def test_apagar_dia_apaga_so_os_turnos_daquela_data_e_daquela_pessoa(conn, ana, bia, turnos):
    da_bia = salvar(conn, bia, 15, "70.00", 20, time(8, 0), time(10, 0))

    assert repositorio.apagar_dia(conn, ana, date(2026, 12, 15)) == 2

    assert [t.id for t in repositorio.listar_turnos(conn, ana)] == [turnos["teste"]]
    assert repositorio.obter_turno(conn, bia, da_bia) is not None


# Editar pela tela (CA6.8)
def test_resultado_tem_editar_e_apagar(cliente, turnos):
    pagina = html(cliente.get(f"/turnos/{turnos['janta']}"))

    assert f'href="/turnos/{turnos["janta"]}/editar"' in pagina
    assert f'href="/turnos/{turnos["janta"]}/apagar"' in pagina
    assert "Editar turno" in pagina and "Apagar turno" in pagina


def test_tela_de_editar_vem_preenchida(cliente, turnos):
    pagina = html(cliente.get(f"/turnos/{turnos['janta']}/editar"))

    assert "<h1" in pagina and "Editar turno</h1>" in pagina
    assert f'action="/turnos/{turnos["janta"]}/editar"' in pagina
    assert 'name="data" type="date" value="2026-12-15"' in pagina
    assert 'name="inicio" type="time" value="18:00"' in pagina
    assert 'name="km_inicial" inputmode="decimal" value="10000"' in pagina
    assert 'name="km_final" inputmode="decimal" value="10060"' in pagina
    assert 'name="app" value="iFood"' in pagina
    assert 'name="valor_app" inputmode="decimal" value="120,00"' in pagina
    assert 'name="corridas_app" inputmode="numeric" value="14"' in pagina
    assert "Salvar alterações" in pagina
    assert "Primeiros passos" not in pagina


def test_editar_turno_sem_aplicativos_traz_o_ganho_total(cliente, turnos):
    pagina = html(cliente.get(f"/turnos/{turnos['teste']}/editar"))

    assert 'name="ganho" inputmode="decimal" value="50,00"' in pagina
    assert '<details class="so-total" open>' in pagina


def test_salvar_edicao_recalcula_e_volta_ao_turno(cliente, conn, ana, turnos):
    resposta = cliente.post(f"/turnos/{turnos['janta']}/editar", data=JANTA_EDITADA)

    assert resposta.status_code == 302
    assert resposta.headers["Location"].endswith(f"/turnos/{turnos['janta']}")
    pagina = html(cliente.get(f"/turnos/{turnos['janta']}"))
    assert "Turno atualizado" in pagina
    assert "R$ 132,00" in pagina
    assert "R$ 150,00 − R$ 9,00 combustível − R$ 9,00 manutenção" in pagina


def test_editar_so_o_ganho_total(cliente, conn, ana, turnos):
    cliente.post(f"/turnos/{turnos['teste']}/editar", data={
        "data": "2026-12-16", "inicio": "08:00", "fim": "09:00", "ganho": "60",
        "km_inicial": "10000", "km_final": "10010", "app": [""], "valor_app": [""], "corridas_app": [""],
    })

    assert repositorio.obter_turno(conn, ana, turnos["teste"]).resultado.liquido == Decimal("57.00")


def test_erro_na_edicao_mantem_o_que_foi_digitado(cliente, conn, ana, turnos):
    resposta = cliente.post(f"/turnos/{turnos['janta']}/editar", data={**JANTA_EDITADA, "km_final": "9000"})

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert "O km final não pode ser menor que o inicial" in pagina
    assert 'name="km_final" inputmode="decimal" value="9000"' in pagina
    assert f'action="/turnos/{turnos["janta"]}/editar"' in pagina
    assert repositorio.obter_turno(conn, ana, turnos["janta"]).resultado.liquido == Decimal("102.00")


def test_periodo_na_edicao_so_preenche_os_horarios(cliente, conn, ana, turnos):
    resposta = cliente.post(f"/turnos/{turnos['janta']}/editar", data={**JANTA_EDITADA, "periodo": "almoco"})

    pagina = html(resposta)
    assert 'name="inicio" type="time" value="11:00"' in pagina
    assert f'action="/turnos/{turnos["janta"]}/editar"' in pagina
    assert repositorio.obter_turno(conn, ana, turnos["janta"]).inicio == time(18, 0)


# Apagar pela tela (CA6.9, CA6.10)
def test_apagar_turno_pede_confirmacao(cliente, conn, ana, turnos):
    pagina = html(cliente.get(f"/turnos/{turnos['teste']}/apagar"))

    assert "Apagar este turno?" in pagina
    assert "16/12/2026 · 08:00–09:00" in pagina
    assert "R$ 47,00" in pagina
    assert f'<form method="post" action="/turnos/{turnos["teste"]}/apagar">' in pagina
    assert repositorio.obter_turno(conn, ana, turnos["teste"]) is not None  # só abrir não apaga


def test_confirmar_apaga_o_turno(cliente, conn, ana, turnos):
    resposta = cliente.post(f"/turnos/{turnos['teste']}/apagar")

    assert resposta.status_code == 302
    assert resposta.headers["Location"].endswith("/turnos")
    assert "Turno apagado" in html(cliente.get("/turnos"))
    assert repositorio.obter_turno(conn, ana, turnos["teste"]) is None


def test_pagina_do_dia_tem_a_conta_inteira_e_os_turnos(cliente, turnos):
    pagina = html(cliente.get("/dias/2026-12-15"))

    assert "15/12/2026</h1>" in pagina
    assert '<section class="painel semana" aria-label="Resumo do dia">' in pagina
    assert '<span class="valor">R$ 170,00</span>' in pagina
    assert '<span class="conta">R$ 200,00 − R$ 15,00 combustível − R$ 15,00 manutenção</span>' in pagina
    assert "<dt>R$/hora bruto</dt><dd>R$ 22,22</dd>" in pagina
    assert "<dt>R$/hora líquido</dt><dd>R$ 18,89</dd>" in pagina
    assert f'href="/turnos/{turnos["almoco"]}"' in pagina
    assert f'href="/turnos/{turnos["janta"]}"' in pagina
    assert f'href="/turnos/{turnos["teste"]}"' not in pagina
    assert 'href="/dias/2026-12-15/apagar"' in pagina


def test_apagar_dia_pede_confirmacao_e_apaga(cliente, conn, ana, turnos):
    confirmar = html(cliente.get("/dias/2026-12-15/apagar"))
    assert "Apagar o dia 15/12/2026?" in confirmar
    assert "2 turnos" in confirmar and "R$ 170,00" in confirmar
    assert len(repositorio.listar_turnos(conn, ana)) == 3

    resposta = cliente.post("/dias/2026-12-15/apagar")

    assert resposta.headers["Location"].endswith("/turnos")
    assert "Dia apagado" in html(cliente.get("/turnos"))
    assert [t.id for t in repositorio.listar_turnos(conn, ana)] == [turnos["teste"]]


@pytest.mark.parametrize("caminho", ["/dias/2026-12-01", "/dias/2026-12-01/apagar", "/dias/abc"])
def test_dia_sem_turnos_mostra_aviso(cliente, turnos, caminho):
    resposta = cliente.get(caminho)

    assert resposta.status_code == 404
    assert "Nenhum turno neste dia" in html(resposta)


# Outra pessoa (CA6.11)
@pytest.mark.parametrize("metodo, sufixo", [("get", "/editar"), ("post", "/editar"), ("get", "/apagar"), ("post", "/apagar")])
def test_turno_de_outra_pessoa_nao_edita_nem_apaga(cliente, conn, bia, metodo, sufixo):
    da_bia = salvar(conn, bia, 15, "70.00", 20, time(8, 0), time(10, 0))

    resposta = getattr(cliente, metodo)(f"/turnos/{da_bia}{sufixo}", data={**JANTA_EDITADA, "ganho": "999"})

    assert resposta.status_code == 404
    assert "Turno não encontrado" in html(resposta)
    turno = repositorio.obter_turno(conn, bia, da_bia)
    assert turno is not None and turno.resultado.ganho == Decimal("70.00")


def test_post_no_dia_de_outra_pessoa_nao_apaga_nada(cliente, conn, bia):
    da_bia = salvar(conn, bia, 15, "70.00", 20, time(8, 0), time(10, 0))

    resposta = cliente.post("/dias/2026-12-15/apagar")

    assert resposta.status_code == 404
    assert repositorio.obter_turno(conn, bia, da_bia) is not None
