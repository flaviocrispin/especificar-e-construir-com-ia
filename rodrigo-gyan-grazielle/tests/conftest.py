"""Fixtures da SPEC-003 (tela de validação).

A busca da empresa é sempre um dublê: nenhum teste chama a BrasilAPI real,
usa o relógio do sistema ou abre navegador.
"""
import pytest

from apoio_web import HOJE, TIPOS, DubleBusca
from validador.web import criar_app


@pytest.fixture
def busca():
    return DubleBusca()


@pytest.fixture
def client(busca):
    app = criar_app(carregar_tipos=lambda: dict(TIPOS), buscar_empresa=busca, hoje=HOJE)
    return app.test_client()
