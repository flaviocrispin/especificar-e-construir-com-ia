import pytest

from frete.cadastro import criar_modalidade
from frete.modelo import Modalidade


def test_criar_modalidade(repo):
    criada = criar_modalidade(repo, "ECO", "Econômico", fator_cubagem=6000)

    assert criada == Modalidade(id="ECO", nome="Econômico", fator_cubagem=6000, ativa=True)
    assert repo.carregar().modalidades == [criada]


def test_fator_cubagem_obrigatorio(repo):
    # O fator de cubagem está em aberto no PRD: não há valor padrão.
    with pytest.raises(ValueError):
        criar_modalidade(repo, "ECO", "Econômico", fator_cubagem=None)

    assert repo.carregar().modalidades == []


def test_modalidade_repetida_falha(repo):
    criar_modalidade(repo, "ECO", "Econômico", fator_cubagem=6000)

    with pytest.raises(ValueError):
        criar_modalidade(repo, "ECO", "Outro nome", fator_cubagem=5000)

    assert len(repo.carregar().modalidades) == 1
