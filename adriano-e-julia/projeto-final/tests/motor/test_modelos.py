"""Entrada inválida é recusada com ValueError que diz o campo (contrato-motor.md)."""
from datetime import datetime, timezone
from decimal import Decimal

import pytest

from motor.modelos import Cotacao, Proposta

UTC = datetime(2026, 3, 1, tzinfo=timezone.utc)
SEM_FUSO = datetime(2026, 3, 1)


def test_proposta_valida_e_aceita():
    p = Proposta("A", 1, UTC, Decimal("5"))
    assert p.total_centavos == 1


@pytest.mark.parametrize("total", [0, -1, 10.5, True, "100"])
def test_total_precisa_ser_inteiro_positivo(total):
    with pytest.raises(ValueError, match="total_centavos"):
        Proposta("A", total, UTC)


def test_data_da_proposta_precisa_ter_fuso():
    with pytest.raises(ValueError, match="atualizada_em"):
        Proposta("A", 100, SEM_FUSO)


@pytest.mark.parametrize("nota", ["0.99", "5.01"])
def test_avaliacao_fora_de_um_a_cinco_e_recusada(nota):
    with pytest.raises(ValueError, match="avaliacao"):
        Proposta("A", 100, UTC, Decimal(nota))


def test_data_da_cotacao_precisa_ter_fuso():
    with pytest.raises(ValueError, match="encerrada_em"):
        Cotacao("c1", SEM_FUSO, ())


def test_fornecedor_repetido_na_cotacao_e_recusado():
    with pytest.raises(ValueError, match="repetido"):
        Cotacao("c1", UTC, (Proposta("A", 100, UTC), Proposta("A", 200, UTC)))


def test_vencedor_fixado_precisa_estar_entre_as_propostas():
    with pytest.raises(ValueError, match="vencedor_id"):
        Cotacao("c1", UTC, (Proposta("A", 100, UTC),), vencedor_id="Z")
