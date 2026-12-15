"""Turnos do dia: manhã, almoço, janta e madrugada (pedido do Gustavo, revisão D19).

Os horários de cada período ficam na conta e podem ser trocados no perfil.
Na tela de fechar turno, tocar num período preenche início e fim.
"""

from datetime import time
from decimal import Decimal

import pytest

from fechaturno import contas, repositorio, validacao
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil

PADRAO = {
    "manha": (time(6, 0), time(11, 0)),
    "almoco": (time(11, 0), time(15, 0)),
    "janta": (time(18, 0), time(23, 0)),
    "madrugada": (time(23, 0), time(3, 0)),
}


@pytest.fixture
def ana(conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")
    repositorio.salvar_perfil(conn, usuario_id, Perfil(Decimal("40"), Decimal("6.00")))
    return usuario_id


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


def textos(**trocas):
    base = {f"{nome}_{lado}": h.strftime("%H:%M")
            for nome, horas in PADRAO.items() for lado, h in zip(("inicio", "fim"), horas)}
    return {**base, **trocas}


# Back-end
def test_conta_nova_tem_os_horarios_padrao(conn, ana):
    assert repositorio.obter_periodos(conn, ana) == PADRAO


def test_horarios_trocados_ficam_guardados(conn, ana):
    novos = {**PADRAO, "janta": (time(17, 30), time(22, 0))}

    repositorio.salvar_periodos(conn, ana, novos)

    assert repositorio.obter_periodos(conn, ana) == novos


def test_validar_periodos_converte_os_textos():
    assert validacao.validar_periodos(textos(janta_inicio="17:30")) == {**PADRAO, "janta": (time(17, 30), time(23, 0))}


@pytest.mark.parametrize(
    "troca, mensagem",
    [
        ({"almoco_inicio": "meio-dia"}, "Almoço, início: informe o horário como 18:30"),
        ({"manha_fim": "06:00"}, "Manhã: o fim precisa ser diferente do início"),
    ],
)
def test_periodo_invalido_explica_o_erro(troca, mensagem):
    with pytest.raises(ValueError, match=mensagem):
        validacao.validar_periodos(textos(**troca))


# Perfil
def test_perfil_mostra_os_quatro_periodos(cliente):
    pagina = html(cliente.get("/perfil"))

    for rotulo in ("Manhã", "Almoço", "Janta", "Madrugada"):
        assert rotulo in pagina
    assert 'name="janta_inicio" type="time" value="18:00"' in pagina
    assert 'name="madrugada_fim" type="time" value="03:00"' in pagina


def test_perfil_salva_os_periodos(cliente, conn, ana):
    cliente.post("/perfil", data={
        "tipo_veiculo": "moto", "apelido": "", "consumo": "40", "preco_combustivel": "6,00",
        "minimo_km": "", "meta_hora": "", **textos(janta_inicio="17:30"),
    })

    assert repositorio.obter_periodos(conn, ana)["janta"] == (time(17, 30), time(23, 0))


def test_perfil_sem_os_campos_de_periodo_mantem_os_horarios(cliente, conn, ana):
    repositorio.salvar_periodos(conn, ana, {**PADRAO, "manha": (time(7, 0), time(12, 0))})

    cliente.post("/perfil", data={"tipo_veiculo": "moto", "apelido": "", "consumo": "40",
                                  "preco_combustivel": "6,00", "minimo_km": "", "meta_hora": ""})

    assert repositorio.obter_periodos(conn, ana)["manha"] == (time(7, 0), time(12, 0))


# Fechar turno
def test_fechar_turno_mostra_os_periodos_com_os_horarios(cliente, conn, ana):
    repositorio.salvar_periodos(conn, ana, {**PADRAO, "janta": (time(17, 30), time(22, 0))})

    pagina = html(cliente.get("/turnos/novo"))

    assert 'value="janta" data-inicio="17:30" data-fim="22:00"' in pagina
    assert pagina.index("Manhã") < pagina.index("Almoço") < pagina.index("Janta") < pagina.index("Madrugada")


def test_sem_javascript_tocar_no_periodo_preenche_e_nao_salva(cliente, conn, ana):
    resposta = cliente.post("/turnos/novo", data={
        "periodo": "janta", "data": "2026-12-11", "inicio": "", "fim": "", "ganho": "180",
        "km_inicial": "12000", "km_final": "12120",
    })

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert 'name="inicio" type="time" value="18:00"' in pagina
    assert 'name="fim" type="time" value="23:00"' in pagina
    assert 'name="km_final" inputmode="decimal" value="12120"' in pagina  # o resto continua digitado
    assert repositorio.listar_turnos(conn, ana) == []
