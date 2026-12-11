"""Custos de manutenção: cada item vira um custo por km (premissa 3, H7)."""

from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class ItemManutencao:
    """Uma peça ou serviço que se repete: custa `custo` a cada `km_intervalo` km."""

    nome: str
    custo: Decimal
    km_intervalo: Decimal


def custo_do_item(item: ItemManutencao) -> Decimal:
    """Custo por km de um item: custo da troca ÷ km entre trocas (CA7.1)."""
    return item.custo / item.km_intervalo


def custo_por_km(itens) -> Decimal:
    """Soma do custo por km de todos os itens, sem arredondar."""
    return sum((custo_do_item(item) for item in itens), Decimal("0"))
