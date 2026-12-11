"""Testes das rotas e telas (front-end).

Os valores esperados são escritos à mão a partir dos exemplos do PRD e
conferidos no HTML da resposta. O back-end real só prepara os dados
(contas, perfis, turnos), nunca calcula o valor esperado.
"""

import pytest

from fechaturno import contas
from fechaturno.app import criar_app


@pytest.fixture
def app(conn):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    return aplicacao


@pytest.fixture
def cliente(app):
    return app.test_client()


def html(resposta):
    return resposta.get_data(as_text=True)


# F1: app Flask com layout base para celular


def test_tela_usa_o_layout_base_para_celular(cliente):
    resposta = cliente.get("/entrar")

    assert resposta.status_code == 200
    pagina = html(resposta)
    assert '<html lang="pt-BR">' in pagina
    assert 'name="viewport" content="width=device-width, initial-scale=1"' in pagina
    assert 'href="/static/estilo.css"' in pagina
    assert 'class="topo"' in pagina
    assert "FechaTurno" in pagina.replace("<span>", "").replace("</span>", "")


def test_estilo_css_e_servido(cliente):
    resposta = cliente.get("/static/estilo.css")

    assert resposta.status_code == 200
    assert ".cartao" in html(resposta)
    resposta.close()


def test_pagina_nao_tem_javascript(cliente):
    assert "<script" not in html(cliente.get("/entrar"))


# F2: criar conta e entrar (CA1.1 a CA1.4)


def test_tela_de_criar_conta_tem_email_e_senha(cliente):
    pagina = html(cliente.get("/criar-conta"))

    assert 'name="email"' in pagina
    assert 'name="senha"' in pagina
    assert 'type="password"' in pagina


def test_criar_conta_entra_e_vai_para_o_perfil(cliente, conn):
    resposta = cliente.post(
        "/criar-conta", data={"email": "ana@exemplo.com", "senha": "senha1234"}
    )

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/perfil"
    with cliente.session_transaction() as sessao:
        assert sessao["usuario_id"] == contas.autenticar(conn, "ana@exemplo.com", "senha1234")


def test_criar_conta_com_email_repetido_mostra_erro(cliente, conn):
    contas.criar_conta(conn, "ana@exemplo.com", "senha1234")

    resposta = cliente.post(
        "/criar-conta", data={"email": "ana@exemplo.com", "senha": "outrasenha"}
    )

    assert resposta.status_code == 200
    assert "E-mail já cadastrado" in html(resposta)
    with cliente.session_transaction() as sessao:
        assert "usuario_id" not in sessao


def test_criar_conta_com_senha_curta_mostra_erro_e_nao_cria(cliente, conn):
    resposta = cliente.post(
        "/criar-conta", data={"email": "ana@exemplo.com", "senha": "1234567"}
    )

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert 'class="erro"' in pagina
    assert "A senha precisa ter pelo menos 8 caracteres" in pagina
    assert 'value="ana@exemplo.com"' in pagina
    assert "1234567" not in pagina
    assert contas.autenticar(conn, "ana@exemplo.com", "1234567") is None


def test_tela_de_entrar_tem_email_e_senha(cliente):
    pagina = html(cliente.get("/entrar"))

    assert 'name="email"' in pagina
    assert 'type="password"' in pagina
    assert 'href="/criar-conta"' in pagina


def test_entrar_vai_para_fechar_turno(cliente, conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234")

    resposta = cliente.post(
        "/entrar", data={"email": "ana@exemplo.com", "senha": "senha1234"}
    )

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/turnos/novo"
    with cliente.session_transaction() as sessao:
        assert sessao["usuario_id"] == usuario_id


@pytest.mark.parametrize(
    "email, senha",
    [
        ("ana@exemplo.com", "senhaerrada"),  # senha errada
        ("bia@exemplo.com", "senha1234"),  # e-mail que não existe
    ],
)
def test_entrar_errado_mostra_mensagem_generica(cliente, conn, email, senha):
    contas.criar_conta(conn, "ana@exemplo.com", "senha1234")

    resposta = cliente.post("/entrar", data={"email": email, "senha": senha})

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert "E-mail ou senha inválidos" in pagina
    assert f'value="{email}"' in pagina
    assert senha not in pagina
    with cliente.session_transaction() as sessao:
        assert "usuario_id" not in sessao


# F3: páginas protegidas e sair (CA1.5)


@pytest.fixture
def logado(cliente, conn):
    """Ana com conta criada e já dentro do app; devolve o id dela."""
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234")
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = usuario_id
    return usuario_id


@pytest.mark.parametrize(
    "caminho",
    ["/", "/perfil", "/manutencao", "/turnos/novo", "/turnos", "/turnos/1"],
)
def test_paginas_sem_login_vao_para_entrar(cliente, caminho):
    resposta = cliente.get(caminho)

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/entrar"


def test_post_sem_login_tambem_vai_para_entrar(cliente):
    resposta = cliente.post("/turnos/novo", data={"ganho": "180"})

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/entrar"


@pytest.mark.parametrize("caminho", ["/entrar", "/criar-conta"])
def test_entrar_e_criar_conta_abrem_sem_login(cliente, caminho):
    assert cliente.get(caminho).status_code == 200


def test_inicio_logado_vai_para_fechar_turno(cliente, logado):
    resposta = cliente.get("/")

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/turnos/novo"


def test_sair_limpa_a_sessao_e_vai_para_entrar(cliente, logado):
    resposta = cliente.post("/sair")

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/entrar"
    with cliente.session_transaction() as sessao:
        assert "usuario_id" not in sessao
    assert cliente.get("/perfil").headers["Location"] == "/entrar"
