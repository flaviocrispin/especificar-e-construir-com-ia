import pytest
from ajudantes import versao

from frete.sobreposicao import cruzam, sem_efeito

# Atalhos em CEP de 8 dígitos e gramas.
AMPLA = dict(cep_ini=1000000, cep_fim=9999999, peso_ini_g=0, peso_fim_g=1000)


@pytest.mark.parametrize(
    ("outra", "esperado"),
    [
        # CEP e peso se cruzam.
        (dict(cep_ini=5000000, cep_fim=5999999, peso_ini_g=0, peso_fim_g=1000), True),
        # Só o CEP se cruza: pesos de 1 a 2 kg contra até 1 kg.
        (dict(cep_ini=5000000, cep_fim=5999999, peso_ini_g=1000, peso_fim_g=2000), False),
        # Só o peso se cruza: CEPs sem nada em comum.
        (dict(cep_ini=20000000, cep_fim=28999999, peso_ini_g=0, peso_fim_g=1000), False),
        # CEPs que se tocam no limite (09999-999) se cruzam: o limite é incluso.
        (dict(cep_ini=9999999, cep_fim=12000000, peso_ini_g=0, peso_fim_g=1000), True),
        # CEPs vizinhos (10000-000 logo depois de 09999-999) não se cruzam.
        (dict(cep_ini=10000000, cep_fim=12000000, peso_ini_g=0, peso_fim_g=1000), False),
        # Peso "acima de X até Y": 0 a 1 kg e 1 a 2 kg não se cruzam (CS-5.3).
        (dict(cep_ini=1000000, cep_fim=9999999, peso_ini_g=1000, peso_fim_g=2000), False),
        # Peso parcialmente em comum: 0,5 a 2 kg contra até 1 kg.
        (dict(cep_ini=1000000, cep_fim=9999999, peso_ini_g=500, peso_fim_g=2000), True),
    ],
)
def test_cruzam(outra, esperado):
    a = versao(1, "f1", **AMPLA)
    b = versao(2, "f2", **outra)

    assert cruzam(a, b) is esperado
    assert cruzam(b, a) is esperado


def faixa(seq, cep_ini, cep_fim, peso_ini_g=0, peso_fim_g=1000):
    return versao(
        seq,
        f"f{seq}",
        cep_ini=cep_ini,
        cep_fim=cep_fim,
        peso_ini_g=peso_ini_g,
        peso_fim_g=peso_fim_g,
    )


@pytest.mark.parametrize(
    ("maiores", "esperado"),
    [
        # Uma faixa maior cobre tudo: 00500-000 a 09999-999 (exemplo do CS-1.5).
        ([faixa(2, 500000, 9999999)], True),
        # Duas faixas cobrem juntas, lado a lado no CEP.
        ([faixa(2, 1000000, 4999999), faixa(3, 5000000, 9999999)], True),
        # Duas faixas com um buraco entre elas: o CEP 05000-000 fica de fora.
        ([faixa(2, 1000000, 4999999), faixa(3, 5000001, 9999999)], False),
        # Cobre todo o CEP, mas só parte do peso (até 0,5 kg).
        ([faixa(2, 1000000, 9999999, 0, 500)], False),
        # Duas faixas cobrem juntas pelo peso: até 0,5 kg e de 0,5 a 1 kg.
        ([faixa(2, 1000000, 9999999, 0, 500), faixa(3, 1000000, 9999999, 500, 1000)], True),
        # Cobre um pedaço do CEP e outro do peso: nenhuma cobre o canto.
        (
            [faixa(2, 1000000, 4999999, 0, 1000), faixa(3, 5000000, 9999999, 0, 500)],
            False,
        ),
        # Nenhuma faixa maior.
        ([], False),
        # Uma faixa maior que não cruza com ela.
        ([faixa(2, 20000000, 28999999)], False),
    ],
)
def test_sem_efeito(maiores, esperado):
    alvo = faixa(1, 1000000, 9999999)  # 01000-000 a 09999-999, até 1 kg

    assert sem_efeito(alvo, maiores) is esperado
