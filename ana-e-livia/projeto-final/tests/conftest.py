import pytest
from ajudantes import AGORA

from frete.cadastro import criar_modalidade
from frete.relogio import RelogioFixo
from frete.repositorio import Repositorio


@pytest.fixture
def repo(tmp_path):
    """Repositório num arquivo JSON vazio e isolado para cada teste."""
    return Repositorio(tmp_path / "frete.json")


@pytest.fixture
def relogio():
    """Relógio parado em 2026-12-10 09:00, como no protótipo."""
    return RelogioFixo(AGORA)


@pytest.fixture
def eco_exp(repo):
    """Repositório com as modalidades Econômico e Expresso.

    O fator de cubagem ainda está em aberto no PRD: 6000 é só o do protótipo.
    """
    criar_modalidade(repo, "ECO", "Econômico", fator_cubagem=6000)
    criar_modalidade(repo, "EXP", "Expresso", fator_cubagem=6000)
    return repo
