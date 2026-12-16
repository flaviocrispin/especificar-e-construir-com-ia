"""Tipo de veículo escolhido já no cadastro (pedido do Gustavo, revisão D17).

O veículo passa a ficar na conta (tabela usuarios), e não no perfil: assim ele
existe desde o cadastro, antes de a pessoa preencher consumo e preço.
"""

import sqlite3
from decimal import Decimal

import pytest

from fechaturno import contas, repositorio, validacao
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil
from fechaturno.manutencao import itens_exemplo


@pytest.fixture
def cliente(conn):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    return aplicacao.test_client()


def html(resposta):
    return resposta.get_data(as_text=True)


CADASTRO = {"nome": "Ana Souza", "telefone": "", "email": "ana@exemplo.com", "senha": "senha1234"}


# Back-end
def test_conta_criada_com_carro_ja_tem_o_veiculo(conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="carro")

    assert repositorio.obter_veiculo(conn, usuario_id) == validacao.Veiculo("carro", "")


def test_tipo_invalido_no_cadastro_nao_cria_a_conta(conn):
    with pytest.raises(ValueError, match="Tipo de veículo: escolha moto ou carro"):
        contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="bicicleta")

    assert repositorio.buscar_usuario_por_email(conn, "ana@exemplo.com") is None


def test_conta_sem_tipo_continua_sem_veiculo(conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza")

    assert repositorio.obter_veiculo(conn, usuario_id) is None


def test_veiculo_existe_antes_do_perfil_e_o_perfil_nao_apaga(conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")
    repositorio.salvar_perfil(conn, usuario_id, Perfil(Decimal("40"), Decimal("6.00")))

    assert repositorio.obter_veiculo(conn, usuario_id) == validacao.Veiculo("moto", "")


def test_lista_pronta_da_manutencao_segue_o_tipo_do_cadastro(conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="carro")

    itens, e_exemplo = repositorio.itens_para_editar(conn, usuario_id)

    assert itens == itens_exemplo("carro")
    assert e_exemplo is True


def test_banco_com_veiculo_no_perfil_leva_o_veiculo_para_a_conta(tmp_path):
    # Bancos criados entre os commits cc7a334 e este guardavam o veículo em perfis.
    caminho = tmp_path / "n3.db"
    antigo = sqlite3.connect(caminho)
    antigo.executescript(
        """
        CREATE TABLE usuarios (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, hash_senha TEXT NOT NULL,
            nome TEXT NOT NULL DEFAULT '', telefone TEXT NOT NULL DEFAULT '');
        CREATE TABLE perfis (usuario_id INTEGER PRIMARY KEY, consumo TEXT NOT NULL,
            preco_combustivel TEXT NOT NULL, minimo_km TEXT, meta_hora TEXT,
            tipo_veiculo TEXT NOT NULL DEFAULT '', apelido TEXT NOT NULL DEFAULT '');
        INSERT INTO usuarios (email, hash_senha, nome) VALUES ('gu@email.com', 'h', 'Gustavo');
        INSERT INTO perfis VALUES (1, '40', '6.00', NULL, NULL, 'moto', 'Crosser 150');
        """
    )
    antigo.close()

    conn = repositorio.conectar(str(caminho))

    assert repositorio.obter_veiculo(conn, 1) == validacao.Veiculo("moto", "Crosser 150")
    conn.close()


# Tela de cadastro
def test_cadastro_tem_a_escolha_de_moto_ou_carro(cliente):
    pagina = html(cliente.get("/criar-conta"))

    assert 'name="tipo_veiculo" value="moto"' in pagina
    assert 'name="tipo_veiculo" value="carro"' in pagina
    assert pagina.index('name="nome"') < pagina.index('name="tipo_veiculo"') < pagina.index('name="email"')


def test_cadastro_com_carro_ja_mostra_o_carro(cliente, conn):
    resposta = cliente.post("/criar-conta", data={**CADASTRO, "tipo_veiculo": "carro"})

    assert resposta.headers["Location"] == "/perfil"
    pagina = html(cliente.get("/perfil"))
    assert '<p class="ola">Olá, Ana · Carro</p>' in pagina
    assert 'name="tipo_veiculo" value="carro" checked' in html(cliente.get("/perfil/veiculo"))


def test_cadastro_sem_tipo_mostra_erro_e_mantem_o_que_foi_digitado(cliente, conn):
    resposta = cliente.post("/criar-conta", data={**CADASTRO, "tipo_veiculo": ""})

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert "Tipo de veículo: escolha moto ou carro" in pagina
    assert 'value="Ana Souza"' in pagina
    assert 'value="ana@exemplo.com"' in pagina
    assert repositorio.buscar_usuario_por_email(conn, "ana@exemplo.com") is None


def test_tipo_escolhido_volta_marcado_quando_ha_outro_erro(cliente):
    resposta = cliente.post("/criar-conta", data={**CADASTRO, "senha": "curta", "tipo_veiculo": "carro"})

    assert 'name="tipo_veiculo" value="carro" checked' in html(resposta)
