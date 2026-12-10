import pytest

from fechaturno import repositorio


@pytest.fixture
def conn():
    """Banco SQLite em memória, novo e vazio a cada teste."""
    conexao = repositorio.conectar(":memory:")
    yield conexao
    conexao.close()
