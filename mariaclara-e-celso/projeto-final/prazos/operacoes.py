"""Operações sobre a lista de entregas: funções puras, que devolvem uma lista nova."""

import dataclasses

from prazos.modelo import EntradaInvalida, Entrega


def concluir(entregas: list[Entrega], id: int) -> tuple[list[Entrega], Entrega]:
    """Marca a entrega #id como concluída. Ela não é apagada: continua na lista com done=True."""
    for posicao, entrega in enumerate(entregas):
        if entrega.id != id:
            continue
        if entrega.done:
            raise EntradaInvalida(f"Entrega #{id} já está concluída.")
        concluida = dataclasses.replace(entrega, done=True)
        novas = [*entregas[:posicao], concluida, *entregas[posicao + 1 :]]
        return novas, concluida
    raise EntradaInvalida(
        f"Entrega #{id} não encontrada. Veja os números na visão: python -m prazos"
    )
