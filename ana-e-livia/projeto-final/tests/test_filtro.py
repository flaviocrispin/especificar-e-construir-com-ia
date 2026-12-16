from ajudantes import versao

from frete.vigencia import filtrar

FAIXAS = [
    versao(1, "f1", cep_ini=1000000, cep_fim=9999999, peso_ini_g=0, peso_fim_g=1000),
    versao(2, "f2", cep_ini=1000000, cep_fim=9999999, peso_ini_g=1000, peso_fim_g=2000),
    versao(3, "f3", cep_ini=20000000, cep_fim=28999999, peso_ini_g=0, peso_fim_g=1000),
]


def chaves(faixas):
    return [f.faixa_chave for f in faixas]


def test_cs_2_2_filtro_por_cep_e_peso():
    # CS-2.2: Dado que filtro as faixas de uma modalidade por faixa de CEP ou
    # faixa de peso, ... só as faixas do filtro entram na seleção.
    # (A outra parte, "só as selecionadas são alteradas", é testada na T31.)

    # Só por CEP: as faixas que cruzam com 05000-000 a 05999-999.
    assert chaves(filtrar(FAIXAS, cep_ini=5000000, cep_fim=5999999)) == ["f1", "f2"]

    # Só por peso: acima de 1 kg até 2 kg.
    assert chaves(filtrar(FAIXAS, peso_ini_g=1000, peso_fim_g=2000)) == ["f2"]

    # Pelos dois ao mesmo tempo.
    assert chaves(
        filtrar(FAIXAS, cep_ini=20000000, cep_fim=21000000, peso_ini_g=0, peso_fim_g=1000)
    ) == ["f3"]


def test_sem_filtro_devolve_todas():
    assert chaves(filtrar(FAIXAS)) == ["f1", "f2", "f3"]
