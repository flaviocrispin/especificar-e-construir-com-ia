"""Consulta à Receita Federal pela BrasilAPI (SPEC-001)."""
import logging
import time
from datetime import date

import requests

from validador.modelos import Empresa

log = logging.getLogger(__name__)

URL = "https://brasilapi.com.br/api/cnpj/v1/{cnpj}"
TIMEOUT_SEGUNDOS = 10

CAUSA_TEMPO_LIMITE = "Tempo limite atingido: a Receita Federal não respondeu em 10 segundos."
CAUSA_SEM_CONEXAO = "Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente."
CAUSA_LIMITE_CONSULTAS = "Limite de consultas à Receita Federal atingido. Aguarde alguns minutos."
CAUSA_ERRO_RECEITA = "A Receita Federal não respondeu corretamente (erro {codigo}). Tente novamente."
CAUSA_RESPOSTA_ILEGIVEL = "A resposta da Receita Federal não pôde ser lida."
CAUSA_SEM_INFORMACAO = "A resposta da Receita Federal veio sem {informacao}."


class CnpjNaoEncontrado(Exception):
    """A Receita Federal confirmou que o CNPJ não existe (resposta definitiva)."""


class FalhaConsulta(Exception):
    """Falha técnica na consulta. Nunca decide pelo fornecedor: vira NÃO VERIFICADO."""

    def __init__(self, causa: str):
        super().__init__(causa)
        self.causa = causa


def buscar_empresa(cnpj: str) -> Empresa:
    """Busca a empresa pelo CNPJ já validado (14 dígitos)."""
    # Uma única tentativa: repetir a consulta é decisão da analista (Constituição III).
    url = URL.format(cnpj=cnpj)
    inicio = time.perf_counter()
    try:
        resposta = requests.get(url, timeout=TIMEOUT_SEGUNDOS)
    except requests.Timeout:
        log.warning("GET %s: tempo limite (%.2f s)", url, time.perf_counter() - inicio)
        raise FalhaConsulta(CAUSA_TEMPO_LIMITE) from None
    except requests.ConnectionError:
        log.warning("GET %s: sem conexão (%.2f s)", url, time.perf_counter() - inicio)
        raise FalhaConsulta(CAUSA_SEM_CONEXAO) from None
    # Só URL, status e tempo: o corpo (que traz os sócios) nunca vai para o log.
    log.info("GET %s: HTTP %s (%.2f s)", url, resposta.status_code, time.perf_counter() - inicio)

    if resposta.status_code == 404:
        if _confirma_cnpj_inexistente(resposta):
            raise CnpjNaoEncontrado(cnpj)
        raise FalhaConsulta(CAUSA_ERRO_RECEITA.format(codigo=404))
    if resposta.status_code == 429:
        raise FalhaConsulta(CAUSA_LIMITE_CONSULTAS)
    if resposta.status_code != 200:
        raise FalhaConsulta(CAUSA_ERRO_RECEITA.format(codigo=resposta.status_code))

    try:
        dados = resposta.json()
    except ValueError:
        raise FalhaConsulta(CAUSA_RESPOSTA_ILEGIVEL) from None
    if not isinstance(dados, dict):
        raise FalhaConsulta(CAUSA_RESPOSTA_ILEGIVEL)

    return _montar_empresa(dados)


def _montar_empresa(dados: dict) -> Empresa:
    # Conferência na ordem do plan.md: só o primeiro dado que faltar é informado.
    # O campo "qsa" (sócios) nunca é lido.
    razao_social = _texto(dados.get("razao_social"))
    if not razao_social:
        raise FalhaConsulta(CAUSA_SEM_INFORMACAO.format(informacao="a razão social"))

    situacao = _texto(dados.get("descricao_situacao_cadastral"))
    if not situacao:
        raise FalhaConsulta(CAUSA_SEM_INFORMACAO.format(informacao="a situação cadastral"))

    data_abertura = _data(dados.get("data_inicio_atividade"))
    if data_abertura is None:
        raise FalhaConsulta(CAUSA_SEM_INFORMACAO.format(informacao="a data de abertura"))

    cnae_principal = _cnae(dados.get("cnae_fiscal"))
    if cnae_principal is None:
        raise FalhaConsulta(CAUSA_SEM_INFORMACAO.format(informacao="os CNAEs"))

    return Empresa(
        razao_social=razao_social,
        situacao=situacao,
        data_abertura=data_abertura,
        cnae_principal=cnae_principal,
        cnaes_secundarios=_cnaes_secundarios(dados.get("cnaes_secundarios")),
    )


def _texto(valor) -> str:
    return valor.strip() if isinstance(valor, str) else ""


def _data(valor) -> date | None:
    try:
        return date.fromisoformat(valor)
    except (TypeError, ValueError):
        return None


def _cnaes_secundarios(itens) -> tuple[str, ...]:
    """Todos os secundários, na ordem recebida. O código 0 significa "nenhum" e é descartado."""
    if itens is None:
        return ()
    if not isinstance(itens, list) or not all(isinstance(item, dict) for item in itens):
        raise FalhaConsulta(CAUSA_RESPOSTA_ILEGIVEL)
    secundarios = []
    for item in itens:
        if not item.get("codigo"):
            continue
        cnae = _cnae(item["codigo"])
        if cnae is None:
            raise FalhaConsulta(CAUSA_RESPOSTA_ILEGIVEL)
        secundarios.append(cnae)
    return tuple(secundarios)


def _cnae(codigo) -> str | None:
    """CNAE em 7 dígitos, com zeros à esquerda (a API devolve número). None se ausente ou inválido."""
    texto = str(codigo) if isinstance(codigo, (int, str)) and not isinstance(codigo, bool) else ""
    if not texto.isdigit() or len(texto) > 7 or int(texto) == 0:
        return None
    return texto.zfill(7)


def _confirma_cnpj_inexistente(resposta) -> bool:
    try:
        corpo = resposta.json()
    except ValueError:
        return False
    mensagem = corpo.get("message", "") if isinstance(corpo, dict) else ""
    return "não encontrado" in str(mensagem).lower()
