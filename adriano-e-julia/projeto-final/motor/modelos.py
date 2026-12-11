"""Estruturas de dados do motor. Dinheiro em centavos (int); datas timezone-aware em UTC.

Os modelos recusam entrada inválida com ValueError que diz o campo (contrato-motor.md),
para que um dado ruim não derrube a análise da categoria inteira com um erro obscuro.
"""
from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal

_NOTA_MIN = Decimal("1")
_NOTA_MAX = Decimal("5")


def _exigir_fuso(valor: datetime, campo: str) -> None:
    if not isinstance(valor, datetime) or valor.utcoffset() is None:
        raise ValueError(f"{campo} precisa ser uma data com fuso horário")


@dataclass(frozen=True)
class Proposta:
    fornecedor_id: str
    total_centavos: int
    atualizada_em: datetime
    avaliacao: Decimal | None = None  # média do fornecedor na categoria; None se nunca avaliado

    def __post_init__(self):
        if type(self.total_centavos) is not int or self.total_centavos <= 0:
            raise ValueError(f"total_centavos precisa ser inteiro positivo (fornecedor {self.fornecedor_id})")
        _exigir_fuso(self.atualizada_em, "atualizada_em")
        if self.avaliacao is not None and not (_NOTA_MIN <= self.avaliacao <= _NOTA_MAX):
            raise ValueError(f"avaliacao precisa estar entre 1 e 5 (fornecedor {self.fornecedor_id})")


@dataclass(frozen=True)
class Cotacao:
    id: str
    encerrada_em: datetime
    propostas: tuple[Proposta, ...]
    vencedor_id: str | None = None  # preenchido quando a cotação já foi decidida antes

    def __post_init__(self):
        _exigir_fuso(self.encerrada_em, "encerrada_em")
        ids = [p.fornecedor_id for p in self.propostas]
        if len(ids) != len(set(ids)):
            raise ValueError(f"fornecedor repetido nas propostas da cotação {self.id}")
        if self.vencedor_id is not None and self.vencedor_id not in ids:
            raise ValueError(f"vencedor_id da cotação {self.id} não está entre as propostas")

    @property
    def participantes(self) -> frozenset[str]:
        return frozenset(p.fornecedor_id for p in self.propostas)


@dataclass(frozen=True)
class Alerta:
    regra: str
    fornecedores: tuple[str, ...]
    cotacoes: tuple[str, ...]
    evidencias: dict
    fingerprint: str = ""


@dataclass(frozen=True)
class Resultado:
    vencedores: dict[str, str | None]
    alertas: tuple[Alerta, ...] = field(default_factory=tuple)
