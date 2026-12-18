"""Validação do fornecedor (SPEC-002, plan seção 3.3)."""
from datetime import date, datetime
from zoneinfo import ZoneInfo

from validador import brasilapi, cnpj
from validador.modelos import Resultado, Status, TipoCompra
from validador.regras import avaliar_ramo, avaliar_situacao, avaliar_tempo_abertura

FUSO_CONSULTA = ZoneInfo("America/Sao_Paulo")

MOTIVO_CNPJ_INVALIDO = "CNPJ inválido"
MOTIVO_CNPJ_NAO_ENCONTRADO = "CNPJ não encontrado na Receita Federal"
MENSAGEM_TIPO_INVALIDO = "Tipo de compra inválido"
CAUSA_DATA_INCONSISTENTE = (
    "Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta."
)


class TipoCompraInvalido(Exception):
    """O tipo de compra pedido não está na lista de tipos (CA-04.4)."""


def validar(
    cnpj_digitado: str,
    chave_tipo: str,
    tipos: dict[str, TipoCompra],
    buscar_empresa=brasilapi.buscar_empresa,
    hoje: date | None = None,
) -> Resultado:
    if hoje is None:
        hoje = datetime.now(FUSO_CONSULTA).date()
    # Passo 1: tipo inexistente encerra a validação, sem consultar a Receita.
    if chave_tipo not in tipos:
        raise TipoCompraInvalido(MENSAGEM_TIPO_INVALIDO)
    tipo = tipos[chave_tipo]
    digitos = cnpj.normalizar(cnpj_digitado)
    cnpj_exibido = cnpj.formatar(digitos)

    # Passo 2: CNPJ inválido encerra a validação, sem consultar a Receita.
    if not cnpj.eh_valido(digitos):
        return Resultado(
            status=Status.INAPTO,
            cnpj=cnpj_exibido,
            tipo_nome=tipo.nome,
            motivos=(MOTIVO_CNPJ_INVALIDO,),
        )

    # Passo 3: busca a empresa. Só a confirmação de inexistência reprova sem os dados.
    try:
        empresa = buscar_empresa(digitos)
    except brasilapi.CnpjNaoEncontrado:
        return Resultado(
            status=Status.INAPTO,
            cnpj=cnpj_exibido,
            tipo_nome=tipo.nome,
            motivos=(MOTIVO_CNPJ_NAO_ENCONTRADO,),
        )
    except brasilapi.FalhaConsulta as falha:
        # Falha técnica nunca decide: NÃO VERIFICADO, com a causa sem alteração.
        return Resultado(
            status=Status.NAO_VERIFICADO,
            cnpj=cnpj_exibido,
            tipo_nome=tipo.nome,
            causa=falha.causa,
        )

    # Passo 4: data de abertura no futuro é dado inconsistente; as regras não são aplicadas.
    if empresa.data_abertura > hoje:
        return Resultado(
            status=Status.NAO_VERIFICADO,
            cnpj=cnpj_exibido,
            tipo_nome=tipo.nome,
            causa=CAUSA_DATA_INCONSISTENTE,
        )

    # Passo 5: aplica as três regras, todas, e junta os motivos na ordem.
    ramo = avaliar_ramo(empresa, tipo)
    motivos = tuple(
        motivo
        for motivo in (
            avaliar_situacao(empresa),
            avaliar_tempo_abertura(empresa, hoje),
            ramo.motivo,
        )
        if motivo is not None
    )
    if motivos:
        return Resultado(
            status=Status.INAPTO,
            cnpj=cnpj_exibido,
            tipo_nome=tipo.nome,
            razao_social=empresa.razao_social,
            motivos=motivos,
        )
    return Resultado(
        status=Status.APTO,
        cnpj=cnpj_exibido,
        tipo_nome=tipo.nome,
        razao_social=empresa.razao_social,
        cnae_ramo=ramo.cnae,
        ramo_principal=ramo.principal,
    )
