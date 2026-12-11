"""Conversão e validação dos valores digitados nos formulários."""

import re
from datetime import time
from decimal import Decimal

from fechaturno.calculos import Perfil
from fechaturno.manutencao import ItemManutencao

# Só dígitos, com sinal de menos opcional e no máximo um separador decimal
# (vírgula ou ponto). Recusa "1.234,56", "NaN", "Infinity" e texto vazio.
_NUMERO = re.compile(r"-?\d+(?:[.,]\d+)?")

# Horário no formato do campo do navegador: "18:30" (aceita "8:05").
_HORARIO = re.compile(r"(\d{1,2}):(\d{2})")


def para_decimal(texto, campo):
    """Converte "5,89" ou "5.89" em Decimal("5.89").

    Levanta ValueError com o nome do campo quando o texto não é um número.
    O sinal não é checado aqui: quem chama decide se aceita zero ou negativo.
    """
    if texto is None or not _NUMERO.fullmatch(texto.strip()):
        raise ValueError(f"{campo}: informe um número, como 12,50")
    return Decimal(texto.strip().replace(",", "."))


def para_horario(texto, campo):
    """Converte "18:30" em time(18, 30); levanta ValueError citando o campo."""
    encontrado = _HORARIO.fullmatch((texto or "").strip())
    if encontrado:
        hora, minuto = int(encontrado[1]), int(encontrado[2])
        if hora < 24 and minuto < 60:
            return time(hora, minuto)
    raise ValueError(f"{campo}: informe o horário como 18:30")


def _positivo(texto, campo):
    """Converte e exige um número maior que zero."""
    valor = para_decimal(texto, campo)
    if valor <= 0:
        raise ValueError(f"{campo}: precisa ser maior que zero")
    return valor


def _positivo_opcional(texto, campo):
    """Como _positivo, mas campo em branco vira None."""
    if texto is None or texto.strip() == "":
        return None
    return _positivo(texto, campo)


def validar_perfil(consumo, preco_combustivel, minimo_km, meta_hora):
    """Valida o formulário do perfil (CA2.1 a CA2.4) e devolve um Perfil."""
    return Perfil(
        consumo=_positivo(consumo, "Consumo (km/l)"),
        preco_combustivel=_positivo(preco_combustivel, "Preço do combustível"),
        minimo_km=_positivo_opcional(minimo_km, "Mínimo por km"),
        meta_hora=_positivo_opcional(meta_hora, "Meta por hora"),
    )


def _nao_negativo(texto, campo):
    """Converte e exige um número maior ou igual a zero."""
    valor = para_decimal(texto, campo)
    if valor < 0:
        raise ValueError(f"{campo}: não pode ser negativo")
    return valor


def validar_item(nome, custo, km_intervalo):
    """Valida o formulário de um item de manutenção (CA7.3)."""
    nome = (nome or "").strip()
    if not nome:
        raise ValueError("Nome do item: informe o que é trocado, como Óleo e filtro")
    return ItemManutencao(
        nome=nome,
        custo=_nao_negativo(custo, "Custo da troca"),
        km_intervalo=_positivo(km_intervalo, "Km entre trocas"),
    )
