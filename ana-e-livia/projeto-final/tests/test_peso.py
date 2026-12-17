from frete.calculo import peso_considerado, peso_cubado_g


def test_cs_5_2_usa_peso_cubado_quando_maior():
    # CS-5.2: Dado que um pedido tem peso real de 2 kg e peso cubado de 3,5 kg,
    # quando o frete é calculado, então é usada a faixa de peso que contém 3,5 kg.
    # 30 × 35 × 20 cm no fator 6000 dá 3,5 kg de peso cubado.
    assert peso_cubado_g(30, 35, 20, fator=6000) == 3500
    assert peso_considerado(2000, (30, 35, 20), fator=6000) == 3500


def test_peso_real_vale_quando_maior():
    assert peso_considerado(5000, (30, 35, 20), fator=6000) == 5000


def test_peso_cubado_arredonda_para_cima_ao_grama():
    # 10 × 10 × 10 cm no fator 6000 dá 166,67 g: arredonda para 167 g.
    assert peso_cubado_g(10, 10, 10, fator=6000) == 167
