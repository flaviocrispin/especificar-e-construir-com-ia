"""Página "Como usar" (H8) e a SECRET_KEY obrigatória para rodar o app.

Os números do guia são os do PRD (CA3.1 e CA7.4), escritos à mão:
R$ 180,00 de ganho, 12.000 → 12.120 km (120 km), 18:00 → 23:00 (5h),
40 km/l a R$ 6,00 (R$ 18,00 de combustível), manutenção de R$ 0,15 por km
(R$ 18,00), líquido R$ 144,00, R$ 1,20 por km e R$ 28,80 por hora.
"""

import pytest

from fechaturno import repositorio
from fechaturno.app import criar_app


@pytest.fixture
def cliente(conn):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    return aplicacao.test_client()


def html(resposta):
    return resposta.get_data(as_text=True)


def criar_e_entrar(cliente):
    cliente.post(
        "/criar-conta",
        data={"nome": "Ana Souza", "tipo_veiculo": "moto", "email": "ana@exemplo.com", "senha": "senha1234"},
    )


# CA8.1 e CA1.5: abre com ou sem login
def test_como_usar_abre_sem_login(cliente):
    resposta = cliente.get("/como-usar")

    assert resposta.status_code == 200
    assert "<h1>Como usar</h1>" in html(resposta)


def test_como_usar_abre_com_login_e_mostra_o_topo(cliente):
    criar_e_entrar(cliente)

    pagina = html(cliente.get("/como-usar"))

    assert "<h1>Como usar</h1>" in pagina
    assert '<p class="ola">Olá, Ana · Moto</p>' in pagina  # o veículo vem do cadastro (revisão D17)


# CA8.1: link no topo de todas as páginas e na tela de entrar
def test_link_como_usar_aparece_sem_e_com_login(cliente):
    assert 'href="/como-usar"' in html(cliente.get("/entrar"))
    assert 'href="/como-usar"' in html(cliente.get("/criar-conta"))
    criar_e_entrar(cliente)
    assert 'href="/como-usar"' in html(cliente.get("/perfil"))


def test_link_do_topo_marca_a_pagina_atual(cliente):
    pagina = html(cliente.get("/como-usar"))
    assert 'href="/como-usar" aria-current="page"' in pagina


# CA8.1: os seis passos, na ordem
def test_passos_aparecem_na_ordem(cliente):
    pagina = html(cliente.get("/como-usar"))
    passos = [
        "Crie sua conta",
        "Configure o veículo",
        "Ajuste a manutenção",
        "Feche o turno no fim do dia",
        "Leia o resultado",
        "Consulte o histórico",
    ]

    posicoes = [pagina.find(passo) for passo in passos]

    assert -1 not in posicoes, f"passo faltando: {passos[posicoes.index(-1)]}"
    assert posicoes == sorted(posicoes)


def test_configurar_veiculo_liga_para_o_guia_de_consumo(cliente):
    assert 'href="/perfil/combustivel#guia-consumo"' in html(cliente.get("/como-usar"))


def test_resultado_explica_liquido_rs_km_rs_hora_e_vereditos(cliente):
    pagina = html(cliente.get("/como-usar"))

    for termo in ("Líquido", "R$/km", "R$/hora", "atingiu", "abaixo"):
        assert termo in pagina


# CA8.2: exemplo com os números do CA3.1 e do CA7.4
def test_exemplo_usa_os_numeros_do_prd(cliente):
    pagina = html(cliente.get("/como-usar"))

    for numero in ("R$ 180,00", "120 km", "5h", "R$ 6,00", "40 km/l", "R$ 0,15", "R$ 144,00",
                   "R$ 1,20", "R$ 28,80"):
        assert numero in pagina, numero
    assert pagina.count("R$ 18,00") >= 2  # combustível e manutenção


# Design, Segurança: sem SECRET_KEY o app não sobe (antes, a conta era criada e dava erro 500)
def test_sem_secret_key_o_app_nao_inicia(monkeypatch):
    monkeypatch.delenv("SECRET_KEY", raising=False)
    conn = repositorio.conectar(":memory:")

    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        criar_app(conn)
    conn.close()


def test_secret_key_vem_da_variavel_de_ambiente(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "chave-do-ambiente")
    conn = repositorio.conectar(":memory:")

    assert criar_app(conn).config["SECRET_KEY"] == "chave-do-ambiente"
    conn.close()
