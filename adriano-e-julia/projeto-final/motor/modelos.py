"""Estruturas de dados do motor. Dinheiro em centavos (int); datas timezone-aware em UTC."""
from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal


@dataclass(frozen=True)
class Proposta:
    fornecedor_id: str
    total_centavos: int
    atualizada_em: datetime
    avaliacao: Decimal | None = None  # média do fornecedor na categoria; None se nunca avaliado


@dataclass(frozen=True)
class Cotacao:
    id: str
    encerrada_em: datetime
    propostas: tuple[Proposta, ...]
    vencedor_id: str | None = None  # preenchido quando a cotação já foi decidida antes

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
