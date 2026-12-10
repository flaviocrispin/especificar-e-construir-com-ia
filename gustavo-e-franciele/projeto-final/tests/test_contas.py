import pytest

from fechaturno.contas import autenticar, criar_conta


# CA1.1: criar conta e entrar com ela
def test_cria_conta_e_entra_com_o_mesmo_email_e_senha(conn):
    usuario_id = criar_conta(conn, "gu@email.com", "senha1234")
    assert isinstance(usuario_id, int)
    assert autenticar(conn, "gu@email.com", "senha1234") == usuario_id


def test_cada_conta_tem_um_id_diferente(conn):
    a = criar_conta(conn, "a@email.com", "senha1234")
    b = criar_conta(conn, "b@email.com", "senha1234")
    assert a != b


def test_senha_e_guardada_so_como_hash(conn):
    criar_conta(conn, "gu@email.com", "senha1234")
    guardado = conn.execute("SELECT hash_senha FROM usuarios").fetchone()[0]
    assert "senha1234" not in guardado


def test_email_e_igual_sem_diferenca_de_maiuscula_nem_espaco(conn):
    usuario_id = criar_conta(conn, " Gu@Email.com ", "senha1234")
    assert autenticar(conn, "gu@email.com", "senha1234") == usuario_id


# CA1.2: e-mail já cadastrado
def test_email_repetido_e_erro_e_nao_cria_outra_conta(conn):
    criar_conta(conn, "gu@email.com", "senha1234")
    with pytest.raises(ValueError) as erro:
        criar_conta(conn, "GU@email.com", "outrasenha")
    assert str(erro.value) == "E-mail já cadastrado"
    assert conn.execute("SELECT COUNT(*) FROM usuarios").fetchone()[0] == 1


# CA1.3: senha com menos de 8 caracteres
def test_senha_com_7_caracteres_e_erro(conn):
    with pytest.raises(ValueError) as erro:
        criar_conta(conn, "gu@email.com", "1234567")
    assert str(erro.value) == "A senha precisa ter pelo menos 8 caracteres"


def test_senha_com_8_caracteres_e_aceita(conn):
    assert criar_conta(conn, "gu@email.com", "12345678")


@pytest.mark.parametrize("email", ["", "   ", "gu", "gu@", "@email.com"])
def test_email_invalido_e_erro(conn, email):
    with pytest.raises(ValueError) as erro:
        criar_conta(conn, email, "senha1234")
    assert str(erro.value) == "Informe um e-mail válido"


# CA1.4: e-mail ou senha errados
def test_senha_errada_nao_entra(conn):
    criar_conta(conn, "gu@email.com", "senha1234")
    assert autenticar(conn, "gu@email.com", "senhaerrada") is None


def test_email_que_nao_existe_nao_entra(conn):
    assert autenticar(conn, "ninguem@email.com", "senha1234") is None
