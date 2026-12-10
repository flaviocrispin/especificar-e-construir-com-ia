"""Acesso ao banco SQLite. Toda consulta usa parâmetros (?), nunca texto montado."""

import sqlite3
from decimal import Decimal

from fechaturno.calculos import Perfil

_TABELAS = """
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    hash_senha TEXT NOT NULL
);

-- Um perfil por usuário. Dinheiro e medidas como texto ("5.89") para virar Decimal exato.
CREATE TABLE IF NOT EXISTS perfis (
    usuario_id INTEGER PRIMARY KEY REFERENCES usuarios (id),
    consumo TEXT NOT NULL,
    preco_combustivel TEXT NOT NULL,
    minimo_km TEXT,
    meta_hora TEXT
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


def _texto(valor):
    """Decimal -> texto para gravar; None continua None (NULL no banco)."""
    return None if valor is None else str(valor)


def _decimal(texto):
    """Texto lido do banco -> Decimal; NULL vira None."""
    return None if texto is None else Decimal(texto)


def salvar_perfil(conn, usuario_id, perfil):
    """Grava o perfil do usuário; se já existir, substitui (CA2.1)."""
    with conn:
        conn.execute(
            """
            INSERT INTO perfis (usuario_id, consumo, preco_combustivel, minimo_km, meta_hora)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (usuario_id) DO UPDATE SET
                consumo = excluded.consumo,
                preco_combustivel = excluded.preco_combustivel,
                minimo_km = excluded.minimo_km,
                meta_hora = excluded.meta_hora
            """,
            (
                usuario_id,
                _texto(perfil.consumo),
                _texto(perfil.preco_combustivel),
                _texto(perfil.minimo_km),
                _texto(perfil.meta_hora),
            ),
        )


def obter_perfil(conn, usuario_id):
    """Devolve o Perfil do usuário, ou None se ele ainda não configurou (CA3.7)."""
    linha = conn.execute(
        "SELECT consumo, preco_combustivel, minimo_km, meta_hora FROM perfis "
        "WHERE usuario_id = ?",
        (usuario_id,),
    ).fetchone()
    if linha is None:
        return None
    return Perfil(
        consumo=_decimal(linha["consumo"]),
        preco_combustivel=_decimal(linha["preco_combustivel"]),
        minimo_km=_decimal(linha["minimo_km"]),
        meta_hora=_decimal(linha["meta_hora"]),
    )
