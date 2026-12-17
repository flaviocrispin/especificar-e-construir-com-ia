from pathlib import Path

import pytest

from frete.ceps import BaseCeps

# Faixas fictícias, só para os testes: 01000-000 a 09999-999 e 20000-000 a 28999-999.
# A origem dos dados reais ainda está em aberto (decisão 3 do plano).
CEPS = Path(__file__).parent / "dados" / "ceps.json"


@pytest.mark.parametrize("cep", [1000000, 5500000, 9999999, 20000000])
def test_cep_existe(cep):
    assert BaseCeps.carregar(CEPS).existe(cep)


@pytest.mark.parametrize("cep", [999999, 10000000, 19999999, 29000000])
def test_cep_fora_da_base_nao_existe(cep):
    assert not BaseCeps.carregar(CEPS).existe(cep)
