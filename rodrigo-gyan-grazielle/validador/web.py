"""Tela de validação do ME.Valida (SPEC-003).

Rodar: flask --app validador.web run  (escuta só em 127.0.0.1)
"""
from flask import Flask, render_template

from validador import brasilapi, config
from validador.config import ErroConfiguracao

# Textos da interface (plan, seção 3.4). Motivos e causas vêm do Resultado, sem reescrita.
TEXTOS = {
    "titulo": "Validar fornecedor",
    "subtitulo": "Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal.",
    "opcao_inicial": "Escolha um tipo",
    "area_inicial": "O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos.",
    "configuracao_com_erro": "Não foi possível ler o arquivo de configuração",
    "validacao_indisponivel": "Validação indisponível até o arquivo ser corrigido.",
}


def criar_app(carregar_tipos=config.carregar_tipos, buscar_empresa=brasilapi.buscar_empresa, hoje=None):
    """Cria o app. Os testes injetam um carregador de tipos fixo, um dublê da busca e a data."""
    app = Flask(__name__)

    def mostrar(**estado):
        return render_template("index.html", t=TEXTOS, **estado)

    def ler_tipos():
        """Lê o arquivo a cada requisição: corrigido o arquivo, basta recarregar a página."""
        try:
            return carregar_tipos(), None
        except ErroConfiguracao as erro:
            return {}, str(erro)

    @app.get("/")
    def inicio():
        tipos, erro_config = ler_tipos()
        return mostrar(tipos=tipos.values(), erro_config=erro_config)

    @app.post("/validar")
    def validar_fornecedor():
        tipos, erro_config = ler_tipos()
        if erro_config:
            return mostrar(tipos=(), erro_config=erro_config)
        return mostrar(tipos=tipos.values(), erro_config=None)

    return app


app = criar_app()
