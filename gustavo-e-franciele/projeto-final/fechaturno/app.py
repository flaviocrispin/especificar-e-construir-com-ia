"""Rotas e sessão do FechaTurno (front-end).

As rotas só leem o formulário, chamam validacao, calculos, contas e
repositorio, e escolhem a tela. Nenhuma regra de negócio fica aqui.
"""

import os

from flask import Flask, render_template


def criar_app(conn, secret_key=None):
    """Cria o app usando a conexão SQLite recebida (nos testes, banco em memória)."""
    app = Flask(__name__)
    app.config.update(
        SECRET_KEY=secret_key or os.environ.get("SECRET_KEY"),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
    )
    app.config["CONN"] = conn

    @app.get("/entrar")
    def entrar():
        return render_template("entrar.html")

    return app


if __name__ == "__main__":
    from fechaturno import repositorio

    # Uma conexão SQLite só pode ser usada na thread que a abriu: servidor sem threads.
    criar_app(repositorio.conectar()).run(threaded=False)
