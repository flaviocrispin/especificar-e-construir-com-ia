"""Tela de validação do ME.Valida (SPEC-003).

Rodar: flask --app validador.web run  (escuta só em 127.0.0.1)
"""
from flask import Flask, abort, render_template, request

from validador import brasilapi, config
from validador.config import ErroConfiguracao
from validador.validador import TipoCompraInvalido, validar

# Textos da interface (plan, seção 3.4). Motivos e causas vêm do Resultado, sem reescrita.
TEXTOS = {
    "titulo_aba": "ME.Valida · Validar fornecedor",
    "topo": "Homologação de fornecedores",
    "titulo": "Validar fornecedor",
    "subtitulo": "Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal.",
    "opcao_inicial": "Escolha um tipo",
    "validar": "Validar",
    "area_inicial": "O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos.",
    "configuracao_com_erro": "Não foi possível ler o arquivo de configuração",
    "validacao_indisponivel": "Validação indisponível até o arquivo ser corrigido.",
    "campos_a_corrigir": "Nenhuma consulta foi feita. Corrija os campos acima.",
    "cnpj_vazio": "Informe o CNPJ",
    "tipo_vazio": "Escolha o tipo de compra",
    "resumo_apto": "Pode seguir com a homologação.",
    "razao_social": "Razão social",
    "cnpj": "CNPJ",
    "tipo_compra": "Tipo de compra",
    "ramo": "Ramo atendido por",
    "motivos": "Motivos",
    "resumo_nao_verificado": "O fornecedor não foi aprovado nem reprovado.",
    "causa": "Causa",
    "tentar_novamente": "Tentar novamente",
    "consultando": "Consultando a Receita Federal...",
}


def formatar_cnae(cnae: str) -> str:
    """CNAE de 7 dígitos no formato NNNN-N/NN, ex.: "4751201" -> "4751-2/01"."""
    return f"{cnae[:4]}-{cnae[4]}/{cnae[5:]}"


def resumo_inapto(quantidade: int) -> str:
    if quantidade == 1:
        return "1 motivo — informe ao fornecedor."
    return f"{quantidade} motivos — informe todos ao fornecedor."


def linha_do_ramo(resultado) -> str:
    """Só o CNAE que atendeu ao ramo (invariante 8)."""
    origem = "CNAE principal" if resultado.ramo_principal else "CNAE secundário"
    return f"{origem} {formatar_cnae(resultado.cnae_ramo)}"


def criar_app(carregar_tipos=config.carregar_tipos, buscar_empresa=brasilapi.buscar_empresa, hoje=None):
    """Cria o app. Os testes injetam um carregador de tipos fixo, um dublê da busca e a data."""
    app = Flask(__name__)

    def mostrar(**estado):
        estado.setdefault("erros", {})
        estado.setdefault("cnpj", "")
        estado.setdefault("tipo", "")
        estado.setdefault("resultado", None)
        return render_template("index.html", t=TEXTOS, linha_do_ramo=linha_do_ramo,
                               resumo_inapto=resumo_inapto, **estado)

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
        # Passo 1 (plan, seção 3.2): requisição malformada, antes de qualquer outra coisa.
        if "cnpj" not in request.form or "tipo" not in request.form:
            abort(400)
        tipos, erro_config = ler_tipos()
        if erro_config:
            return mostrar(tipos=(), erro_config=erro_config)

        cnpj_digitado = request.form["cnpj"]
        chave_tipo = request.form["tipo"]
        erros = {}
        if not cnpj_digitado.strip():
            erros["cnpj"] = TEXTOS["cnpj_vazio"]
        if not chave_tipo:
            erros["tipo"] = TEXTOS["tipo_vazio"]
        if erros:
            return mostrar(tipos=tipos.values(), erro_config=None, erros=erros,
                           cnpj=cnpj_digitado, tipo=chave_tipo)

        try:
            resultado = validar(cnpj_digitado, chave_tipo, tipos, buscar_empresa=buscar_empresa, hoje=hoje)
        except TipoCompraInvalido as erro:
            return mostrar(tipos=tipos.values(), erro_config=None, erros={"tipo": str(erro)},
                           cnpj=cnpj_digitado, tipo=chave_tipo)
        return mostrar(tipos=tipos.values(), erro_config=None, cnpj=cnpj_digitado, tipo=chave_tipo,
                       resultado=resultado)

    return app


app = criar_app()
