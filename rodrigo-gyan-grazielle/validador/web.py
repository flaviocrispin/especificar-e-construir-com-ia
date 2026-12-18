"""Tela de validação do ME.Valida (SPEC-003).

Rodar: flask --app validador.web run  (escuta só em 127.0.0.1)
"""
from flask import Flask, render_template

from validador import brasilapi, config

# Textos da interface (plan, seção 3.4). Motivos e causas vêm do Resultado, sem reescrita.
TEXTOS = {
    "titulo": "Validar fornecedor",
    "subtitulo": "Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal.",
    "opcao_inicial": "Escolha um tipo",
    "area_inicial": "O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos.",
}


def criar_app(carregar_tipos=config.carregar_tipos, buscar_empresa=brasilapi.buscar_empresa, hoje=None):
    """Cria o app. Os testes injetam um carregador de tipos fixo, um dublê da busca e a data."""
    app = Flask(__name__)

    @app.get("/")
    def inicio():
        return render_template("index.html", t=TEXTOS, tipos=carregar_tipos().values())

    return app


app = criar_app()
