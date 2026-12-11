"""Ponto de entrada do motor: vencedores e alertas de um histórico de uma categoria."""
from dataclasses import replace

from .fingerprint import gerar_fingerprint
from .modelos import Cotacao, Resultado
from .regras.cobertura import detectar_cobertura
from .regras.precos_proximos import detectar_precos_proximos
from .regras.rodizio import detectar_rodizio
from .vencedor import definir_vencedor


def analisar(cotacoes: list[Cotacao]) -> Resultado:
    """Define o vencedor de cada cotação e roda R1, R2 e R3 sobre as que têm vencedor."""
    vistos = set()
    for c in cotacoes:
        if c.id in vistos:
            raise ValueError(f"id de cotação repetido: {c.id}")
        vistos.add(c.id)
    vencedores = {c.id: definir_vencedor(c) for c in cotacoes}
    com_vencedor = [c for c in cotacoes if vencedores[c.id] is not None]

    alertas = (
        detectar_cobertura(com_vencedor, vencedores)
        + detectar_rodizio(com_vencedor, vencedores)
        + detectar_precos_proximos(com_vencedor)
    )
    com_fingerprint = tuple(
        replace(a, fingerprint=gerar_fingerprint(a.regra, a.fornecedores, a.cotacoes)) for a in alertas
    )
    return Resultado(vencedores=vencedores, alertas=com_fingerprint)
