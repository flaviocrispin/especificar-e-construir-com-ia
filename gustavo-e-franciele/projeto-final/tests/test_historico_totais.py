"""Total do dia e resumo da semana (CA6.5 a CA6.7, jornada J6, revisão D23).

Pedido do Gustavo em 16/12, depois de usar o app: almoço na Keeta e janta no
iFood viram dois turnos, e ele não achava quanto sobrou no dia.

Números à mão, perfil da J1: 40 km/l a R$ 6,00 (R$ 0,15 por km) + manutenção
R$ 0,15 por km = R$ 0,30 por km.
- seg 14/12, 18:00–22:00: R$ 100,00, 80 km, custos 24,00, sobram R$ 76,00;
- ter 15/12, 11:00–15:00 (almoço): R$ 80,00, 40 km, custos 12,00, sobram R$ 68,00;
- ter 15/12, 18:00–23:00 (janta): R$ 120,00, 60 km, custos 18,00, sobram R$ 102,00;
- dia 15/12: 2 turnos, R$ 170,00, 100 km, 9h: 170 ÷ 100 = R$ 1,70/km; 170 ÷ 9 = 18,888... = R$ 18,89/h;
- semana 14/12 a 20/12: 3 turnos, R$ 246,00, 180 km, 13h:
  246 ÷ 180 = 1,3666... = R$ 1,37/km; 246 ÷ 13 = 18,923... = R$ 18,92/h;
- sex 11/12 (semana anterior): R$ 180,00, 120 km, 18:00–23:00, sobram R$ 144,00 (J2). Não entra na semana.

Conta inteira (revisão D23, atualização de 16/12):
- dia 15/12: bruto R$ 200,00 − R$ 15,00 combustível − R$ 15,00 manutenção = R$ 170,00;
  200 ÷ 100 = R$ 2,00/km bruto; 200 ÷ 9 = 22,222... = R$ 22,22/h bruto;
- semana: bruto R$ 300,00 − R$ 27,00 − R$ 27,00 = R$ 246,00;
  300 ÷ 180 = 1,666... = R$ 1,67/km bruto; 300 ÷ 13 = 23,0769... = R$ 23,08/h bruto.
"""

from datetime import date, time, timedelta
from decimal import Decimal

import pytest

from fechaturno import calculos, contas, repositorio
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil

PERFIL = Perfil(Decimal("40"), Decimal("6.00"), manutencao_km=Decimal("0.15"))


def resultado(ganho, km, inicio, fim):
    return calculos.fechar_turno(Decimal(ganho), Decimal("10000"), Decimal("10000") + Decimal(km), inicio, fim, PERFIL)


def segunda():
    return resultado("100.00", 80, time(18, 0), time(22, 0))


def almoco():
    return resultado("80.00", 40, time(11, 0), time(15, 0))


def janta():
    return resultado("120.00", 60, time(18, 0), time(23, 0))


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


def salvar(conn, usuario_id, dia, ganho, km, inicio, fim):
    return repositorio.salvar_turno(
        conn, usuario_id, date(2026, 12, dia), Decimal(ganho), Decimal("10000"), Decimal("10000") + Decimal(km),
        inicio, fim, PERFIL,
    )


@pytest.fixture
def semana_j6(conn, ana):
    """Os quatro turnos da docstring; devolve os ids na ordem em que foram salvos."""
    return [
        salvar(conn, ana, 11, "180.00", 120, time(18, 0), time(23, 0)),
        salvar(conn, ana, 14, "100.00", 80, time(18, 0), time(22, 0)),
        salvar(conn, ana, 15, "80.00", 40, time(11, 0), time(15, 0)),
        salvar(conn, ana, 15, "120.00", 60, time(18, 0), time(23, 0)),
    ]


# Contas (calculos.somar e calculos.semana_de)
def test_soma_do_dia_usa_medias_ponderadas():
    soma = calculos.somar([almoco(), janta()])

    assert soma.turnos == 2
    assert soma.ganho == Decimal("200.00")
    assert soma.liquido == Decimal("170.00")
    assert soma.km == Decimal("100")
    assert soma.duracao == timedelta(hours=9)
    assert soma.rs_km_liquido == Decimal("1.70")
    assert soma.rs_hora_liquido == Decimal("18.89")  # e não a média das linhas: (17,00 + 20,40) ÷ 2 = 18,70
    assert (soma.combustivel, soma.manutencao) == (Decimal("15.00"), Decimal("15.00"))
    assert soma.rs_km_bruto == Decimal("2.00")
    assert soma.rs_hora_bruto == Decimal("22.22")


def test_soma_da_semana():
    soma = calculos.somar([segunda(), almoco(), janta()])

    assert (soma.turnos, soma.liquido, soma.km) == (3, Decimal("246.00"), Decimal("180"))
    assert soma.duracao == timedelta(hours=13)
    assert soma.rs_km_liquido == Decimal("1.37")
    assert soma.rs_hora_liquido == Decimal("18.92")
    assert (soma.combustivel, soma.manutencao) == (Decimal("27.00"), Decimal("27.00"))
    assert soma.rs_km_bruto == Decimal("1.67")
    assert soma.rs_hora_bruto == Decimal("23.08")


def test_soma_sem_km_nao_tem_rs_por_km():
    parado = resultado("50.00", 0, time(10, 0), time(12, 0))

    soma = calculos.somar([parado])

    assert soma.rs_km_liquido is None
    assert soma.rs_km_bruto is None
    assert soma.rs_hora_liquido == Decimal("25.00")


@pytest.mark.parametrize("dia", [14, 15, 17, 20])
def test_semana_vai_de_segunda_a_domingo(dia):
    assert calculos.semana_de(date(2026, 12, dia)) == (date(2026, 12, 14), date(2026, 12, 20))


# Histórico (CA6.5, CA6.6)
def test_historico_mostra_o_total_do_dia_com_dois_turnos(cliente, semana_j6):
    pagina = html(cliente.get("/relatorio?periodo=semana&data=2026-12-15"))  # D26: a lista fica no relatório

    total = (
        '<li class="total-dia"><a href="/dias/2026-12-15"><span class="principal">Total de 15/12/2026 · 2 turnos</span>'
        '<span class="principal">R$ 170,00</span>'
        '<span class="detalhe">bruto R$ 200,00 · R$ 22,22/h bruto · R$ 18,89/h líquido</span></a></li>'
    )
    assert total in pagina
    # O total vem antes dos turnos do dia; os turnos continuam no formato do CA6.1.
    assert pagina.index(total) < pagina.index("15/12/2026 · 18:00–23:00")
    assert f'<a href="/turnos/{semana_j6[3]}"><span class="principal">15/12/2026 · 18:00–23:00</span>' in pagina


def test_dia_com_um_turno_nao_repete_o_total(cliente, semana_j6):
    pagina = html(cliente.get("/relatorio?periodo=semana&data=2026-12-15"))  # D26: a lista fica no relatório

    assert pagina.count('class="total-dia"') == 1
    assert "Total de 14/12/2026" not in pagina


def test_historico_mostra_a_semana_do_turno_mais_recente(cliente, semana_j6):
    pagina = html(cliente.get("/turnos"))

    assert '<section class="painel semana" aria-label="Resumo da semana">' in pagina
    assert "Semana de 14/12 a 20/12 · 3 turnos" in pagina
    assert '<span class="valor">R$ 246,00</span>' in pagina  # sem os R$ 144,00 de 11/12
    assert '<span class="conta">R$ 300,00 − R$ 27,00 combustível − R$ 27,00 manutenção</span>' in pagina
    # D25: as médias (R$/km, R$/hora, km e horas) saíram do histórico, para a tela ficar limpa,
    # e foram para o relatório da semana.
    relatorio = html(cliente.get("/relatorio?periodo=semana&data=2026-12-14"))
    assert "<dt>R$/hora líquido</dt><dd>R$ 18,92</dd>" in relatorio
    assert "<dt>R$/hora bruto</dt><dd>R$ 23,08</dd>" in relatorio
    assert "<dt>R$/km líquido</dt><dd>R$ 1,37</dd>" in relatorio
    assert "<dt>R$/km bruto</dt><dd>R$ 1,67</dd>" in relatorio
    # D26: km e horas ficam junto de corridas, bruto e líquido.
    assert "<span>Km rodados</span><strong>180 km</strong>" in relatorio
    assert "<span>Horas</span><strong>13h</strong>" in relatorio
    assert '<ul class="lista turnos">' not in pagina  # D26: a lista de turnos saiu do histórico


def test_semana_com_prejuizo_aparece_em_vermelho(cliente, conn, ana):
    salvar(conn, ana, 15, "5.00", 60, time(18, 0), time(19, 0))  # 5,00 − 18,00 = −13,00

    pagina = html(cliente.get("/turnos"))

    assert '<span class="valor negativo">−R$ 13,00</span>' in pagina


def test_historico_vazio_nao_tem_resumo_da_semana(cliente):
    pagina = html(cliente.get("/turnos"))

    assert "Resumo da semana" not in pagina
    assert "Nenhum turno fechado ainda" in pagina


def test_resumos_sao_so_dos_proprios_turnos(cliente, conn, semana_j6):
    outra = contas.criar_conta(conn, "bia@exemplo.com", "senha1234", "Bia", tipo_veiculo="moto")
    repositorio.salvar_perfil(conn, outra, PERFIL)
    salvar(conn, outra, 15, "500.00", 10, time(8, 0), time(9, 0))

    assert "Total de 15/12/2026 · 2 turnos" in html(cliente.get("/relatorio?periodo=semana&data=2026-12-15"))
    assert "Semana de 14/12 a 20/12 · 3 turnos" in html(cliente.get("/turnos"))


# Resultado do turno (CA6.7)
def test_resultado_mostra_o_total_do_dia(cliente, semana_j6):
    pagina = html(cliente.get(f"/turnos/{semana_j6[3]}"))

    assert '<p class="total-do-dia">' in pagina
    assert "Total do dia 15/12/2026: <strong>R$ 170,00</strong> em 2 turnos" in pagina
    assert '<a href="/turnos">Ver no histórico</a>' in pagina


def test_resultado_com_um_turno_no_dia_nao_mostra_total(cliente, semana_j6):
    pagina = html(cliente.get(f"/turnos/{semana_j6[1]}"))

    assert 'class="total-do-dia"' not in pagina
