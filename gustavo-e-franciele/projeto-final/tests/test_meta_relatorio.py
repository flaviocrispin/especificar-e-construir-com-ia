"""Meta da semana, escolha da semana e relatório de ganhos (CA12.1 a CA12.4, revisão D25).

Turnos da J6, com o perfil da J1 (R$ 0,30 por km de custo), agora com aplicativos:
- sex 11/12, 18:00–23:00: R$ 180,00, 120 km, sem aplicativos, 2 corridas lançadas; sobram R$ 144,00;
- seg 14/12, 18:00–22:00: 99Food R$ 100,00 em 10 corridas, 80 km; sobram R$ 76,00;
- ter 15/12, 11:00–15:00: Keeta R$ 80,00 em 6 corridas, 40 km; sobram R$ 68,00;
- ter 15/12, 18:00–23:00: iFood R$ 120,00 em 8 corridas, 60 km; sobram R$ 102,00.
Semana 14/12 a 20/12: R$ 246,00 líquido, R$ 300,00 bruto, 24 corridas, 13h, R$ 18,92/h líquido.
Meta de R$ 700,00: 246 ÷ 700 = 35%; faltam R$ 454,00; 454 ÷ 18,92 = 23,99... = cerca de 24h.
Dezembro: R$ 246,00 + R$ 144,00 = R$ 390,00; 24 + 2 = 26 corridas.
"""

from datetime import date, time
from decimal import Decimal

import pytest

from fechaturno import aplicativos, contas, repositorio, validacao
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil

PERFIL = Perfil(Decimal("40"), Decimal("6.00"), manutencao_km=Decimal("0.15"))


def html(resposta):
    return resposta.get_data(as_text=True)


def salvar(conn, usuario_id, dia, ganho, km, inicio, fim, apps=()):
    return repositorio.salvar_turno(
        conn, usuario_id, date(2026, 12, dia), Decimal(ganho), Decimal("10000"), Decimal("10000") + Decimal(km),
        inicio, fim, PERFIL, apps=[aplicativos.GanhoApp(a, Decimal(ganho), n) for a, n in apps],
    )


@pytest.fixture
def ana(conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")
    repositorio.salvar_perfil(conn, usuario_id, PERFIL)
    return usuario_id


@pytest.fixture
def turnos(conn, ana):
    ids = {
        "sexta": salvar(conn, ana, 11, "180.00", 120, time(18, 0), time(23, 0)),
        "segunda": salvar(conn, ana, 14, "100.00", 80, time(18, 0), time(22, 0), apps=[("99Food", 10)]),
        "almoco": salvar(conn, ana, 15, "80.00", 40, time(11, 0), time(15, 0), apps=[("Keeta", 6)]),
        "janta": salvar(conn, ana, 15, "120.00", 60, time(18, 0), time(23, 0), apps=[("iFood", 8)]),
    }
    for valor, km in (("90.00", "60"), ("90.00", "60")):
        repositorio.adicionar_corrida(conn, ana, ids["sexta"], Decimal(valor), Decimal(km))
    return ids


@pytest.fixture
def cliente(conn, ana):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    cliente = aplicacao.test_client()
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = ana
    return cliente


# Meta da semana (CA12.1)
@pytest.mark.parametrize("texto, esperado", [("700", Decimal("700")), ("700,50", Decimal("700.50")), ("", None), ("  ", None)])
def test_meta_da_semana_e_opcional(texto, esperado):
    assert validacao.validar_meta_semana(texto) == esperado


@pytest.mark.parametrize("texto, mensagem", [
    ("0", "Meta da semana: precisa ser maior que zero"),
    ("-5", "Meta da semana: precisa ser maior que zero"),
    ("abc", "Meta da semana: informe um número, como 12,50"),
])
def test_meta_da_semana_invalida(texto, mensagem):
    with pytest.raises(ValueError, match=mensagem):
        validacao.validar_meta_semana(texto)


def test_meta_da_semana_fica_na_conta(conn, ana):
    assert repositorio.obter_meta_semana(conn, ana) is None

    repositorio.salvar_meta_semana(conn, ana, Decimal("700"))
    assert repositorio.obter_meta_semana(conn, ana) == Decimal("700")

    repositorio.salvar_meta_semana(conn, ana, None)
    assert repositorio.obter_meta_semana(conn, ana) is None


def test_historico_mostra_a_meta_e_quanto_falta(cliente, conn, ana, turnos):
    repositorio.salvar_meta_semana(conn, ana, Decimal("700"))

    pagina = html(cliente.get("/turnos"))

    assert "Sua meta: R$ 700,00" in pagina
    assert '<meter class="meta-barra" min="0" max="700" value="246.00"' in pagina
    assert "35%" in pagina
    assert "Faltam R$ 454,00: cerca de 24h no ritmo desta semana (R$ 18,92/h)" in pagina
    assert '<a href="/perfil/metas">Editar meta</a>' in pagina


def test_meta_batida(cliente, conn, ana, turnos):
    repositorio.salvar_meta_semana(conn, ana, Decimal("200"))

    pagina = html(cliente.get("/turnos"))

    assert "Meta batida" in pagina
    assert "Faltam" not in pagina


def test_sem_meta_convida_a_definir(cliente, turnos):
    pagina = html(cliente.get("/turnos"))

    assert '<a href="/perfil/metas">Definir meta</a>' in pagina
    assert "Sua meta" not in pagina


# Escolher a semana (CA12.2)
def test_historico_abre_na_semana_mais_recente_com_setas(cliente, turnos):
    pagina = html(cliente.get("/turnos"))

    assert "Semana de 14/12 a 20/12 · 3 turnos" in pagina
    assert 'href="/turnos?semana=2026-12-07" aria-label="Semana anterior"' in pagina
    assert 'href="/turnos?semana=2026-12-21" aria-label="Semana seguinte"' in pagina
    assert '<a href="/turnos?semana=2026-12-07">07/12 a 13/12 · 1 turno</a>' in pagina  # na lista de semanas
    assert "11/12/2026 · 18:00–23:00" not in pagina  # a lista mostra só a semana escolhida


def test_escolher_outra_semana(cliente, turnos):
    pagina = html(cliente.get("/turnos?semana=2026-12-09"))  # qualquer dia da semana serve

    assert "Semana de 07/12 a 13/12 · 1 turno" in pagina
    assert '<span class="valor">R$ 144,00</span>' in pagina
    assert "15/12/2026 · 18:00–23:00" not in pagina


def test_semana_sem_turnos(cliente, turnos):
    pagina = html(cliente.get("/turnos?semana=2026-11-02"))

    assert "Semana de 02/11 a 08/11" in pagina
    assert "Nenhum turno nesta semana" in pagina
    assert '<span class="valor">R$ 0,00</span>' in pagina


def test_semana_invalida_volta_para_a_mais_recente(cliente, turnos):
    pagina = html(cliente.get("/turnos?semana=abc"))

    assert "Semana de 14/12 a 20/12 · 3 turnos" in pagina


def test_historico_leva_ao_relatorio_da_semana(cliente, turnos):
    pagina = html(cliente.get("/turnos?semana=2026-12-09"))

    assert 'href="/relatorio?periodo=semana&data=2026-12-07"' in pagina
    assert "Ver relatório de ganhos" in pagina


# Relatório (CA12.3, CA12.4)
def test_relatorio_da_semana(cliente, turnos):
    pagina = html(cliente.get("/relatorio?periodo=semana&data=2026-12-16"))

    assert "14/12 a 20/12" in pagina
    assert '<span class="valor">R$ 246,00</span>' in pagina
    assert 'aria-label="Seg, R$ 76,00"' in pagina
    assert 'aria-label="Ter, R$ 170,00"' in pagina
    assert 'aria-label="Qua, R$ 0,00"' in pagina
    assert "<span>Corridas feitas</span><strong>24</strong>" in pagina
    assert "<span>Ganho bruto</span><strong>R$ 300,00</strong>" in pagina
    assert "<span>Ganho líquido</span><strong>R$ 246,00</strong>" in pagina
    assert "<dt>R$/hora bruto</dt><dd>R$ 23,08</dd>" in pagina
    assert "<dt>R$/hora líquido</dt><dd>R$ 18,92</dd>" in pagina
    assert "<span>Km rodados</span><strong>180 km</strong>" in pagina  # D26: junto do detalhe
    assert "<span>Horas</span><strong>13h</strong>" in pagina
    # D26: R$/hora e R$/km ficam atrás de um toque.
    assert '<details class="medias"><summary>Por hora e por km</summary>' in pagina
    assert pagina.index("<summary>Por hora e por km</summary>") < pagina.index("<dt>R$/hora líquido</dt>")
    # D26: a lista de turnos da semana fica no relatório, com o total do dia.
    assert f'href="/turnos/{turnos["segunda"]}"' in pagina
    assert 'href="/dias/2026-12-15"' in pagina
    assert f'href="/turnos/{turnos["sexta"]}"' not in pagina
    assert 'href="/relatorio?periodo=semana&data=2026-12-07" aria-label="Período anterior"' in pagina
    assert 'href="/relatorio?periodo=semana&data=2026-12-21" aria-label="Período seguinte"' in pagina
    assert 'aria-current="page">Semana</a>' in pagina


def test_relatorio_do_dia(cliente, turnos):
    pagina = html(cliente.get("/relatorio?periodo=dia&data=2026-12-15"))

    assert "15/12/2026" in pagina
    assert '<span class="valor">R$ 170,00</span>' in pagina
    assert "<span>Corridas feitas</span><strong>14</strong>" in pagina
    assert f'href="/turnos/{turnos["almoco"]}"' in pagina and f'href="/turnos/{turnos["janta"]}"' in pagina
    assert 'href="/relatorio?periodo=dia&data=2026-12-14" aria-label="Período anterior"' in pagina


def test_relatorio_do_mes(cliente, turnos):
    pagina = html(cliente.get("/relatorio?periodo=mes&data=2026-12-20"))

    assert "Dezembro de 2026" in pagina
    assert '<span class="valor">R$ 390,00</span>' in pagina
    assert "<span>Corridas feitas</span><strong>26</strong>" in pagina  # 2 corridas lançadas na sexta
    assert pagina.count('class="barra"') == 31
    assert 'aria-label="11/12, R$ 144,00"' in pagina
    assert 'href="/relatorio?periodo=mes&data=2026-11-01" aria-label="Período anterior"' in pagina
    assert 'href="/relatorio?periodo=mes&data=2027-01-01" aria-label="Período seguinte"' in pagina


def test_relatorio_sem_turnos(cliente, turnos):
    pagina = html(cliente.get("/relatorio?periodo=mes&data=2026-11-01"))

    assert "Novembro de 2026" in pagina
    assert '<span class="valor">R$ 0,00</span>' in pagina
    assert "Feche um turno para ver seus ganhos aqui" in pagina


def test_relatorio_sem_parametros_abre_a_semana_mais_recente(cliente, turnos):
    pagina = html(cliente.get("/relatorio"))

    assert "14/12 a 20/12" in pagina
    assert '<span class="valor">R$ 246,00</span>' in pagina


def test_relatorio_so_conta_os_proprios_turnos(cliente, conn, turnos):
    bia = contas.criar_conta(conn, "bia@exemplo.com", "senha1234", "Bia", tipo_veiculo="moto")
    repositorio.salvar_perfil(conn, bia, PERFIL)
    salvar(conn, bia, 15, "500.00", 10, time(8, 0), time(9, 0))

    pagina = html(cliente.get("/relatorio?periodo=dia&data=2026-12-15"))

    assert '<span class="valor">R$ 170,00</span>' in pagina


# Topo (D26): só o ponto de interrogação, com o nome para leitor de tela
def test_topo_tem_so_a_interrogacao(cliente):
    pagina = html(cliente.get("/turnos"))

    assert '<a class="ajuda" href="/como-usar" aria-label="Como usar">' in pagina
    assert "<span>Como usar</span>" not in pagina
