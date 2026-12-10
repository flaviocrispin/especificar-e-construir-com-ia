"""Acesso ao banco SQLite. Toda consulta usa parâmetros (?), nunca texto montado."""

import sqlite3

_TABELAS = """
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    hash_senha TEXT NOT NULL
);
"""


def conectar(caminho="fechaturno.db"):
    """Abre o banco (":memory:" nos testes) e garante que as tabelas existem."""
    conn = sqlite3.connect(caminho)
    conn.row_factory = sqlite3.Row  # linhas acessíveis por nome: linha["email"]
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(_TABELAS)
    return conn


def inserir_usuario(conn, email, hash_senha):
    """Grava um usuário e devolve o id. E-mail repetido levanta sqlite3.IntegrityError."""
    with conn:  # confirma a gravação (commit) ou desfaz se der erro
        cursor = conn.execute(
            "INSERT INTO usuarios (email, hash_senha) VALUES (?, ?)", (email, hash_senha)
        )
    return cursor.lastrowid


def buscar_usuario_por_email(conn, email):
    """Devolve a linha do usuário (id, email, hash_senha) ou None."""
    return conn.execute(
        "SELECT id, email, hash_senha FROM usuarios WHERE email = ?", (email,)
    ).fetchone()
