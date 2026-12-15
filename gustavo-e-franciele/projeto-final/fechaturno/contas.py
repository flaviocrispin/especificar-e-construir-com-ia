"""Regras de conta: criar e autenticar, com senha guardada só como hash."""

import logging
import sqlite3

from werkzeug.security import check_password_hash, generate_password_hash

from fechaturno import repositorio, validacao

TAMANHO_MINIMO_SENHA = 8

log = logging.getLogger(__name__)


def _normalizar_email(email):
    """Minúsculas e sem espaços nas pontas: " Gu@Email.com " vira "gu@email.com"."""
    return (email or "").strip().lower()


def _mascarar_email(email):
    """Esconde parte do e-mail para o log: "gustavo@email.com" vira "gu***@email.com"."""
    usuario, _, dominio = email.partition("@")
    return f"{usuario[:2]}***@{dominio}"


def _email_valido(email):
    """Validação mínima: algo antes e depois de um único @."""
    usuario, arroba, dominio = email.partition("@")
    return bool(arroba and usuario and dominio and "@" not in dominio)


def criar_conta(conn, email, senha, nome, telefone="", tipo_veiculo=None):
    """Cria a conta e devolve o id do usuário (CA1.1 a CA1.3, CA1.6 e CA1.7).

    Com tipo_veiculo ("moto" ou "carro"), o veículo já nasce com a conta (revisão D17).
    Nome e telefone nunca vão para o log (design, Privacidade).
    """
    nome = validacao.validar_nome(nome)
    telefone = validacao.para_telefone(telefone)
    email = _normalizar_email(email)
    if not _email_valido(email):
        raise ValueError("Informe um e-mail válido")
    if len(senha) < TAMANHO_MINIMO_SENHA:
        raise ValueError("A senha precisa ter pelo menos 8 caracteres")
    tipo = validacao.validar_veiculo(tipo_veiculo, "").tipo if tipo_veiculo is not None else ""
    try:
        usuario_id = repositorio.inserir_usuario(
            conn, email, generate_password_hash(senha), nome, telefone, tipo
        )
    except sqlite3.IntegrityError:
        raise ValueError("E-mail já cadastrado") from None
    log.info("Conta criada: usuário %s", usuario_id)
    return usuario_id


def autenticar(conn, email, senha):
    """Devolve o id do usuário, ou None se o e-mail ou a senha estiverem errados (CA1.4)."""
    email = _normalizar_email(email)
    usuario = repositorio.buscar_usuario_por_email(conn, email)
    if usuario is None or not check_password_hash(usuario["hash_senha"], senha):
        log.warning("Login com falha: %s", _mascarar_email(email))
        return None
    return usuario["id"]
