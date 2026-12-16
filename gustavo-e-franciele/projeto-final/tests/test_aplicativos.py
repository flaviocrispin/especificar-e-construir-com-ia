"""Ganho por aplicativo (pedido do Gustavo, revisão D18).

Em vez de lançar 30 corridas uma a uma, a pessoa informa o total de cada
aplicativo no turno ("iFood: R$ 120,00 em 14 corridas"). A soma vira o ganho
do turno, e a tela Aplicativos compara onde vale mais a pena trabalhar.

Números à mão:
- turno A (11/12): iFood R$ 120,00 em 14 corridas + 99Food R$ 60,00 em 6 = R$ 180,00;
- turno B (12/12): iFood R$ 80,00 em 10 corridas;
- iFood: R$ 200,00 em 24 corridas = R$ 8,33 por corrida, 200/260 = 77% do total;
- 99Food: R$ 60,00 em 6 corridas = R$ 10,00 por corrida, 60/260 = 23%.
"""

from datetime import date, time
from decimal import Decimal

import pytest

from fechaturno import aplicativos, contas, repositorio, validacao
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil

PERFIL = Perfil(Decimal("40"), Decimal("6.00"))


def GanhoApp(app, valor, corridas):
    # Lido na hora do teste: no vermelho, o módulo existe mas ainda não tem GanhoApp.
    return aplicativos.GanhoApp(app, valor, corridas)


def ifood_a():
    return GanhoApp("iFood", Decimal("120.00"), 14)


def novenove_a():
    return GanhoApp("99Food", Decimal("60.00"), 6)


def ifood_b():
    return GanhoApp("iFood", Decimal("80.00"), 10)


@pytest.fixture
def ana(conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)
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


def salvar(conn, usuario_id, dia, ganho, apps):
    return repositorio.salvar_turno(
        conn, usuario_id, date(2026, 12, dia), ganho, Decimal("12000"), Decimal("12120"),
        time(18, 0), time(23, 0), PERFIL, apps=apps,
    )


# Validação das linhas do formulário
def test_linhas_validas_viram_ganhos_e_linha_vazia_e_ignorada():
    ganhos = validacao.validar_ganhos_app(
        [" iFood ", "99Food", ""], ["120,00", "60", ""], ["14", "", ""]
    )

    assert ganhos == [GanhoApp("iFood", Decimal("120.00"), 14), GanhoApp("99Food", Decimal("60"), 0)]


def test_nenhuma_linha_preenchida_devolve_lista_vazia():
    assert validacao.validar_ganhos_app(["", ""], ["", ""], ["", ""]) == []


def test_app_do_perfil_sem_ganho_nem_corridas_e_ignorado():
    # A tela já traz uma linha para cada app do perfil; quem não rodou num deles
    # deixa o ganho em branco (revisão, "O que a IA errou": isso dava erro).
    ganhos = validacao.validar_ganhos_app(["iFood", "99Food", "Keeta"], ["120,00", "", " "], ["14", "", ""])

    assert ganhos == [GanhoApp("iFood", Decimal("120.00"), 14)]


def test_app_com_corridas_mas_sem_ganho_continua_dando_erro():
    with pytest.raises(ValueError, match="Aplicativo 2: Ganho: informe um número, como 12,50"):
        validacao.validar_ganhos_app(["iFood", "99Food"], ["120,00", ""], ["14", "6"])


@pytest.mark.parametrize(
    "apps, valores, corridas, mensagem",
    [
        (["", "iFood"], ["50", "60"], ["", ""], "Aplicativo 1: escolha o aplicativo"),
        (["iFood"], ["abc"], [""], "Aplicativo 1: Ganho: informe um número, como 12,50"),
        (["iFood"], ["-5"], [""], "Aplicativo 1: Ganho: não pode ser negativo"),
        (["iFood"], ["50"], ["2,5"], "Aplicativo 1: corridas precisa ser um número inteiro"),
        (["iFood", "ifood"], ["50", "60"], ["", ""], "Aplicativo 2: iFood já está na lista"),
    ],
)
def test_linha_invalida_explica_o_erro(apps, valores, corridas, mensagem):
    with pytest.raises(ValueError, match=mensagem):
        validacao.validar_ganhos_app(apps, valores, corridas)


def test_apps_do_usuario_vem_da_lista_e_do_campo_outro():
    assert validacao.validar_lista_apps(["iFood", "99Food"], " Entregas do Zé ") == [
        "iFood", "99Food", "Entregas do Zé"
    ]


def test_app_fora_da_lista_marcado_e_erro():
    with pytest.raises(ValueError, match="Aplicativos: escolha da lista ou use o campo Outro"):
        validacao.validar_lista_apps(["iFood", "Inventado"], "")


# Comparação entre aplicativos
def test_resumo_soma_por_app_e_ordena_pelo_que_mais_rendeu():
    resumo = aplicativos.resumir([[ifood_a(), novenove_a()], [ifood_b()]])

    assert [r.app for r in resumo] == ["iFood", "99Food"]
    ifood, novenove = resumo
    assert (ifood.valor, ifood.corridas, ifood.turnos) == (Decimal("200.00"), 24, 2)
    assert ifood.por_corrida == Decimal("8.33")
    assert ifood.participacao == 77
    assert novenove.por_corrida == Decimal("10.00")
    assert novenove.participacao == 23


def test_app_sem_corridas_informadas_nao_tem_valor_por_corrida():
    (resumo,) = aplicativos.resumir([[GanhoApp("Uber", Decimal("90"), 0)]])

    assert resumo.por_corrida is None
    assert resumo.participacao == 100


# Banco
def test_turno_guarda_os_apps_e_o_ganho_e_a_soma(conn, ana):
    turno_id = salvar(conn, ana, 11, Decimal("180.00"), [ifood_a(), novenove_a()])

    turno = repositorio.obter_turno(conn, ana, turno_id)

    assert turno.apps == [ifood_a(), novenove_a()]
    assert turno.resultado.ganho == Decimal("180.00")


def test_soma_dos_apps_diferente_do_ganho_nao_grava(conn, ana):
    with pytest.raises(ValueError, match="A soma dos aplicativos"):
        salvar(conn, ana, 11, Decimal("200.00"), [ifood_a(), novenove_a()])

    assert repositorio.listar_turnos(conn, ana) == []


def test_turno_sem_apps_continua_valendo(conn, ana):
    turno_id = salvar(conn, ana, 11, Decimal("180.00"), [])

    assert repositorio.obter_turno(conn, ana, turno_id).apps == []


def test_resumo_por_app_do_usuario(conn, ana):
    salvar(conn, ana, 11, Decimal("180.00"), [ifood_a(), novenove_a()])
    salvar(conn, ana, 12, Decimal("80.00"), [ifood_b()])

    resumo = repositorio.resumo_por_app(conn, ana)

    assert [(r.app, r.valor, r.corridas) for r in resumo] == [
        ("iFood", Decimal("200.00"), 24), ("99Food", Decimal("60.00"), 6)
    ]


def test_apps_do_usuario_sao_guardados_na_conta(conn, ana):
    repositorio.salvar_apps(conn, ana, ["iFood", "99Food"])

    assert repositorio.obter_apps(conn, ana) == ["iFood", "99Food"]


# Telas
TURNO = {"data": "2026-12-11", "inicio": "18:00", "fim": "23:00", "ganho": "",
         "km_inicial": "12000", "km_final": "12120"}


def test_fechar_turno_por_aplicativo_soma_o_ganho(cliente, conn, ana):
    resposta = cliente.post("/turnos/novo", data={
        **TURNO, "app": ["iFood", "99Food"], "valor_app": ["120,00", "60,00"], "corridas_app": ["14", "6"],
    })

    turno_id = int(resposta.headers["Location"].rsplit("/", 1)[1])
    pagina = html(cliente.get(f"/turnos/{turno_id}"))
    assert "R$ 180,00 − R$ 18,00 combustível" in pagina
    assert '<section class="cartao por-app">' in pagina
    assert "<td>iFood</td><td>R$ 120,00</td><td>14</td><td>R$ 8,57</td>" in pagina  # 120 ÷ 14


def test_fechar_turno_com_um_app_do_perfil_em_branco(cliente, conn, ana):
    repositorio.salvar_apps(conn, ana, ["iFood", "99Food"])

    resposta = cliente.post("/turnos/novo", data={
        **TURNO, "app": ["iFood", "99Food", ""], "valor_app": ["120,00", "", ""], "corridas_app": ["14", "", ""],
    })

    assert resposta.status_code == 302
    turno = repositorio.listar_turnos(conn, ana)[0]
    assert turno.resultado.ganho == Decimal("120.00")


def test_erro_num_aplicativo_mantem_o_que_foi_digitado(cliente, conn, ana):
    resposta = cliente.post("/turnos/novo", data={
        **TURNO, "app": ["iFood", ""], "valor_app": ["120,00", "60"], "corridas_app": ["14", ""],
    })

    pagina = html(resposta)
    assert "Aplicativo 2: escolha o aplicativo" in pagina
    assert 'name="valor_app" inputmode="decimal" value="120,00"' in pagina
    assert repositorio.listar_turnos(conn, ana) == []


def test_tela_de_fechar_turno_ja_traz_os_apps_do_perfil(cliente, conn, ana):
    repositorio.salvar_apps(conn, ana, ["iFood", "99Food"])

    pagina = html(cliente.get("/turnos/novo"))

    assert 'name="app" value="iFood"' in pagina
    assert 'name="app" value="99Food"' in pagina


def test_perfil_salva_os_apps_marcados(cliente, conn, ana):
    cliente.post("/perfil", data={
        "tipo_veiculo": "moto", "apelido": "", "consumo": "40", "preco_combustivel": "6,00",
        "minimo_km": "", "meta_hora": "", "apps": ["iFood", "Uber"], "outro_app": "",
    })

    assert repositorio.obter_apps(conn, ana) == ["iFood", "Uber"]
    assert 'name="apps" value="iFood" checked' in html(cliente.get("/perfil"))


def test_tela_aplicativos_compara_os_apps(cliente, conn, ana):
    salvar(conn, ana, 11, Decimal("180.00"), [ifood_a(), novenove_a()])
    salvar(conn, ana, 12, Decimal("80.00"), [ifood_b()])

    pagina = html(cliente.get("/aplicativos"))

    assert pagina.index("iFood") < pagina.index("99Food")
    assert "R$ 200,00" in pagina and "24 corridas" in pagina and "R$ 8,33 por corrida" in pagina
    assert "R$ 10,00 por corrida" in pagina
    assert "77%" in pagina and "23%" in pagina


def test_tela_aplicativos_sem_dados_convida_a_separar(cliente):
    pagina = html(cliente.get("/aplicativos"))

    assert "Nenhum turno separado por aplicativo ainda" in pagina
    assert 'href="/turnos/novo"' in pagina


def test_historico_leva_a_comparacao_de_aplicativos(cliente):
    assert 'href="/aplicativos"' in html(cliente.get("/turnos"))
