"""Escolha do vencedor de uma cotação (H9, TD-11, TD-15)."""
from .modelos import Cotacao, Proposta


def _chave(p: Proposta):
    # Ordem: menor total; tem avaliação antes de não ter; maior avaliação;
    # última alteração mais antiga; menor id (garante resultado determinístico).
    sem_avaliacao = p.avaliacao is None
    avaliacao_invertida = 0 if sem_avaliacao else -p.avaliacao
    return (p.total_centavos, sem_avaliacao, avaliacao_invertida, p.atualizada_em, p.fornecedor_id)


def definir_vencedor(cotacao: Cotacao) -> str | None:
    """Devolve o fornecedor vencedor, ou None se a cotação não tem propostas.

    Uma cotação que já chega com vencedor_id foi decidida antes e não é recalculada,
    para que avaliações novas não troquem vencedores antigos.
    """
    if cotacao.vencedor_id is not None:
        return cotacao.vencedor_id
    if not cotacao.propostas:
        return None
    return min(cotacao.propostas, key=_chave).fornecedor_id
