"""Saudação do topo (CA1.8): primeiro nome e, se houver, o veículo."""

import pytest

from fechaturno import app as modulo_app
from fechaturno import validacao


@pytest.mark.parametrize(
    "nome, veiculo, esperado",
    [
        ("Gustavo Noronha", None, "Olá, Gustavo"),
        ("Gustavo Lima Noronha", validacao.Veiculo("moto", "Crosser 150"), "Olá, Gustavo · Moto · Crosser 150"),
        ("Ana", validacao.Veiculo("carro", ""), "Olá, Ana · Carro"),
        ("  Bia   Lima ", None, "Olá, Bia"),
        ("", validacao.Veiculo("moto", ""), "Olá! · Moto"),  # conta antiga, sem nome
        ("", None, "Olá!"),
    ],
)
def test_saudacao(nome, veiculo, esperado):
    assert modulo_app.saudacao(nome, veiculo) == esperado
