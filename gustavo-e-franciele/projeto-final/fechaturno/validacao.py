"""Conversão e validação dos valores digitados nos formulários."""

import re
from decimal import Decimal

# Só dígitos, com sinal de menos opcional e no máximo um separador decimal
# (vírgula ou ponto). Recusa "1.234,56", "NaN", "Infinity" e texto vazio.
_NUMERO = re.compile(r"-?\d+(?:[.,]\d+)?")


def para_decimal(texto, campo):
    """Converte "5,89" ou "5.89" em Decimal("5.89").

    Levanta ValueError com o nome do campo quando o texto não é um número.
    O sinal não é checado aqui: quem chama decide se aceita zero ou negativo.
    """
    if texto is None or not _NUMERO.fullmatch(texto.strip()):
        raise ValueError(f"{campo}: informe um número, como 12,50")
    return Decimal(texto.strip().replace(",", "."))
