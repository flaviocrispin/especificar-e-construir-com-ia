"""Custos de manutenção: cada item vira um custo por km (premissa 3, H7)."""

from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class ItemManutencao:
    """Uma peça ou serviço que se repete: custa `custo` a cada `km_intervalo` km."""

    nome: str
    custo: Decimal
    km_intervalo: Decimal
    marca: str = ""  # revisão D20: só para anotar ("Levorin"); não entra na conta


def custo_do_item(item: ItemManutencao) -> Decimal:
    """Custo por km de um item: custo da troca ÷ km entre trocas (CA7.1)."""
    return item.custo / item.km_intervalo


def custo_por_km(itens) -> Decimal:
    """Soma do custo por km de todos os itens, sem arredondar."""
    return sum((custo_do_item(item) for item in itens), Decimal("0"))


# Listas prontas do CA7.2: valores de EXEMPLO para uso pesado (entrega e app),
# a serem conferidos pelo usuário no manual e na oficina.
# Valores = peça + mão de obra.
# Moto: peças informadas pela dupla (Yamaha Crosser 150, SP, 2026) + mão de obra
# estimada (relação: R$ 65 em concessionária Honda; demais itens estimados).
# Carro: médias de peça + mão de obra em oficina independente (Sudeste, 2026).
_EXEMPLOS = {
    "moto": [
        ("Óleo e filtro", "120.00", "1000"),
        ("Pneu traseiro", "470.29", "8000"),
        ("Pneu dianteiro", "362.30", "16000"),
        ("Pastilhas de freio", "218.95", "5000"),
        ("Relação (coroa, pinhão e corrente)", "271.98", "15000"),
        ("Fluido de freio", "151.99", "20000"),
    ],
    "carro": [
        ("Óleo e filtro", "350.00", "5000"),
        ("Filtro de ar", "60.00", "10000"),
        ("Jogo de pneus (4)", "1500.00", "40000"),
        ("Pastilhas de freio", "300.00", "20000"),
        ("Alinhamento e balanceamento", "200.00", "10000"),
        ("Correia dentada", "900.00", "50000"),
        ("Fluido de freio", "150.00", "20000"),
    ],
}


def itens_exemplo(tipo):
    """Lista pronta de itens para "moto" ou "carro" (CA7.2). Devolve uma lista nova."""
    chave = (tipo or "").strip().lower()
    if chave not in _EXEMPLOS:
        raise ValueError("Tipo de veículo: escolha moto ou carro")
    return [
        ItemManutencao(nome, Decimal(custo), Decimal(km))
        for nome, custo, km in _EXEMPLOS[chave]
    ]
