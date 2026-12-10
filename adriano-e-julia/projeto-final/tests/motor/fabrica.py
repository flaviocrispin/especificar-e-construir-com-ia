"""Atalhos para montar cotações nos testes, com datas fixas em UTC."""
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from motor.modelos import Cotacao, Proposta

BASE = datetime(2026, 3, 1, 12, 0, tzinfo=timezone.utc)


def proposta(fornecedor, total, minuto=0, avaliacao=None):
    """Proposta enviada `minuto` minutos depois de BASE. `avaliacao` é string ("4.50") ou None."""
    nota = Decimal(avaliacao) if avaliacao is not None else None
    return Proposta(fornecedor, total, BASE + timedelta(minutes=minuto), nota)


def cotacao(id, dia, propostas, vencedor_id=None):
    """Cotação encerrada `dia` dias depois de BASE."""
    return Cotacao(id, BASE + timedelta(days=dia), tuple(propostas), vencedor_id)
