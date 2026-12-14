"""Conversão entre o JSON do contrato v1 (docs/contrato-motor.md) e os modelos do motor.

Sem I/O: recebe o JSON já decodificado e devolve um dict pronto para serializar.
Todo problema de formato vira ValueError com o caminho do campo na mensagem.
"""
import re
from datetime import datetime
from decimal import Decimal

from .modelos import Cotacao, Proposta, Resultado

VERSAO = 1
TOTAL_MAXIMO = 2**63 - 1  # maior valor de um bigint no Postgres

_DATA = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|\+00:00)")
_DECIMAL = re.compile(r"[0-9]+(\.[0-9]+)?")


def _campo(objeto: dict, chave: str, caminho: str):
    if not isinstance(objeto, dict):
        raise ValueError(f"{caminho} precisa ser um objeto")
    if chave not in objeto:
        raise ValueError(f"{caminho}.{chave} é obrigatório")
    return objeto[chave]


def _texto(valor, caminho: str) -> str:
    if not isinstance(valor, str) or not valor:
        raise ValueError(f"{caminho} precisa ser um texto não vazio")
    return valor


def _data(valor, caminho: str) -> datetime:
    """Só AAAA-MM-DDTHH:MM:SS[.ffffff] em UTC, com Z ou +00:00 (contrato v1)."""
    if not isinstance(valor, str) or not _DATA.fullmatch(valor):
        raise ValueError(f"{caminho} precisa ser uma data ISO 8601 em UTC (Z ou +00:00)")
    try:
        return datetime.fromisoformat(valor)
    except ValueError:
        raise ValueError(f"{caminho} não é uma data válida") from None


def _avaliacao(valor, caminho: str) -> Decimal | None:
    if valor is None:
        return None
    if not isinstance(valor, str) or not _DECIMAL.fullmatch(valor):
        raise ValueError(f"{caminho} precisa ser uma string decimal (ex.: \"4.50\") ou null")
    return Decimal(valor)


def _com_caminho(caminho: str, construir):
    """Prefixa o caminho do campo nos erros que os próprios modelos levantam."""
    try:
        return construir()
    except ValueError as erro:
        raise ValueError(f"{caminho}: {erro}") from None


def _proposta(dados, caminho: str) -> Proposta:
    fornecedor_id = _texto(_campo(dados, "fornecedor_id", caminho), f"{caminho}.fornecedor_id")
    total = _campo(dados, "total_centavos", caminho)
    if type(total) is not int or total > TOTAL_MAXIMO:
        raise ValueError(f"{caminho}.total_centavos precisa ser um inteiro de até {TOTAL_MAXIMO}")
    atualizada_em = _data(_campo(dados, "atualizada_em", caminho), f"{caminho}.atualizada_em")
    avaliacao = _avaliacao(_campo(dados, "avaliacao", caminho), f"{caminho}.avaliacao")
    return _com_caminho(caminho, lambda: Proposta(fornecedor_id, total, atualizada_em, avaliacao))


def _cotacao(dados, caminho: str) -> Cotacao:
    id_ = _texto(_campo(dados, "id", caminho), f"{caminho}.id")
    encerrada_em = _data(_campo(dados, "encerrada_em", caminho), f"{caminho}.encerrada_em")
    vencedor_id = dados.get("vencedor_id")
    if vencedor_id is not None:
        _texto(vencedor_id, f"{caminho}.vencedor_id")
    propostas = _campo(dados, "propostas", caminho)
    if not isinstance(propostas, list):
        raise ValueError(f"{caminho}.propostas precisa ser uma lista")
    lidas = tuple(_proposta(p, f"{caminho}.propostas[{i}]") for i, p in enumerate(propostas))
    return _com_caminho(caminho, lambda: Cotacao(id_, encerrada_em, lidas, vencedor_id))


def ler_requisicao(dados) -> list[Cotacao]:
    versao = _campo(dados, "versao", "requisicao")
    if type(versao) is not int or versao != VERSAO:
        raise ValueError(f"versao não suportada; use o inteiro {VERSAO}")
    cotacoes = _campo(dados, "cotacoes", "requisicao")
    if not isinstance(cotacoes, list):
        raise ValueError("requisicao.cotacoes precisa ser uma lista")
    return [_cotacao(c, f"cotacoes[{i}]") for i, c in enumerate(cotacoes)]


def escrever_resposta(resultado: Resultado) -> dict:
    return {
        "versao": VERSAO,
        "vencedores": dict(resultado.vencedores),
        "alertas": [
            {
                "regra": a.regra,
                "fingerprint": a.fingerprint,
                "fornecedores": list(a.fornecedores),
                "cotacoes": list(a.cotacoes),
                "evidencias": a.evidencias,
            }
            for a in resultado.alertas
        ],
    }
