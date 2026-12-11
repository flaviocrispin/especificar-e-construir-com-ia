"""H11: R1, proposta de cobertura.

Alerta para o fornecedor que participou de ≥ 5 cotações, nunca venceu e, em ≥ 80% delas,
ficou entre 5% e 20% acima do vencedor (extremos inclusos).
Diferença = (total do fornecedor − total do vencedor) / total do vencedor.
"""
from fabrica import cotacao, proposta

from motor.regras.cobertura import detectar_cobertura
from motor.vencedor import definir_vencedor


def _historico(totais_x, total_w=10000):
    """Uma cotação por total de X; W sempre vence com total_w."""
    return [
        cotacao(f"c{i}", i, [proposta("W", total_w), proposta("X", t)])
        for i, t in enumerate(totais_x, start=1)
    ]


def _detectar(cotacoes):
    vencedores = {c.id: definir_vencedor(c) for c in cotacoes}
    return detectar_cobertura(cotacoes, vencedores)


def test_cinco_participacoes_com_oitenta_por_cento_na_faixa_gera_alerta():
    # 4 de 5 a +10% e 1 a +50% → 80% exato
    alertas = _detectar(_historico([11000, 11000, 11000, 11000, 15000]))
    assert len(alertas) == 1
    a = alertas[0]
    assert a.regra == "R1"
    assert a.fornecedores == ("X",)
    assert a.cotacoes == ("c1", "c2", "c3", "c4", "c5")
    assert a.evidencias["participacoes"] == 5
    assert a.evidencias["na_faixa"] == 4
    assert a.evidencias["diferenca_media_na_faixa"] == "0.1000"


def test_quatro_participacoes_nao_gera_alerta():
    assert _detectar(_historico([11000, 11000, 11000, 11000])) == []


def test_sessenta_por_cento_na_faixa_nao_gera_alerta():
    # 3 de 5 a +10% e 2 a +50% → 60%, abaixo de 80%
    assert _detectar(_historico([11000, 11000, 11000, 15000, 15000])) == []


def test_extremos_cinco_e_vinte_por_cento_contam_na_faixa():
    # 10500 = +5,00% e 12000 = +20,00%
    a = _detectar(_historico([10500, 12000, 10500, 12000, 11000]))[0]
    assert a.evidencias["na_faixa"] == 5


def test_logo_fora_dos_extremos_nao_conta():
    # 10499 = +4,99% e 12001 = +20,01% ficam fora; os outros 3 dão 60%
    assert _detectar(_historico([10499, 12001, 11000, 11000, 11000])) == []


def test_diferenca_abaixo_de_cinco_por_cento_nao_conta():
    # +2% em todas: perde sempre, mas não no padrão de cobertura
    assert _detectar(_historico([10200] * 5)) == []


def test_fornecedor_que_venceu_uma_vez_nao_gera_alerta():
    cotacoes = _historico([11000, 11000, 11000, 11000, 11000])
    cotacoes.append(cotacao("c6", 6, [proposta("W", 10000), proposta("X", 9000)]))
    assert _detectar(cotacoes) == []


def test_so_conta_cotacoes_em_que_enviou_proposta():
    # X envia proposta em 5 cotações (todas a +10%) e fica de fora de outras 3.
    # Contando só as propostas: 5 de 5 → alerta. Se contasse as 8 da categoria: 5 de 8 (62%) → nada.
    cotacoes = _historico([11000] * 5)
    cotacoes += [cotacao(f"d{i}", 10 + i, [proposta("W", 10000), proposta("Y", 20000)]) for i in range(3)]
    alertas = [a for a in _detectar(cotacoes) if a.fornecedores == ("X",)]
    assert len(alertas) == 1
    assert alertas[0].evidencias["participacoes"] == 5


def test_evidencias_registram_os_limites_usados():
    e = _detectar(_historico([11000] * 5))[0].evidencias
    assert e["min_participacoes"] == 5
    assert e["proporcao_minima"] == "0.80"
    assert e["faixa_min"] == "0.05"
    assert e["faixa_max"] == "0.20"
