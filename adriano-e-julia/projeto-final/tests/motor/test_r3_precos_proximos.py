"""H10: R3, preços próximos demais. Alerta quando há ≥ 3 propostas e CV < 1% (estritamente).

CV = desvio padrão populacional / média. Valores esperados calculados à mão.
"""
from fabrica import cotacao, proposta

from motor.regras.precos_proximos import detectar_precos_proximos


def _cot(*totais, id="c1"):
    fornecedores = "ABCDEFG"
    return cotacao(id, 0, [proposta(fornecedores[i], t) for i, t in enumerate(totais)])


def test_exemplo_do_prd_gera_alerta():
    # média 100200; pstdev = raiz(80000/3) ≈ 163,2993; CV ≈ 0,0016297 → 0,001630
    alertas = detectar_precos_proximos([_cot(100000, 100200, 100400)])
    assert len(alertas) == 1
    a = alertas[0]
    assert a.regra == "R3"
    assert a.cotacoes == ("c1",)
    assert a.fornecedores == ("A", "B", "C")
    assert a.evidencias["cv"] == "0.001630"
    assert a.evidencias["n_propostas"] == 3


def test_tres_totais_iguais_tem_cv_zero_e_gera_alerta():
    alertas = detectar_precos_proximos([_cot(5000, 5000, 5000)])
    assert len(alertas) == 1
    assert alertas[0].evidencias["cv"] == "0.000000"


def test_duas_propostas_nao_se_aplica():
    assert detectar_precos_proximos([_cot(5000, 5000)]) == []


def test_cv_exatamente_um_por_cento_nao_gera_alerta():
    # média 10000; desvios ±100 → pstdev 100 → CV = 0,01 exato
    assert detectar_precos_proximos([_cot(9900, 9900, 10100, 10100)]) == []


def test_cv_logo_abaixo_de_um_por_cento_gera_alerta():
    # média 10000; desvios ±99 → pstdev 99 → CV = 0,0099
    alertas = detectar_precos_proximos([_cot(9901, 9901, 10099, 10099)])
    assert len(alertas) == 1
    assert alertas[0].evidencias["cv"] == "0.009900"


def test_precos_espalhados_nao_geram_alerta():
    assert detectar_precos_proximos([_cot(10000, 12000, 15000)]) == []


def test_evidencias_registram_os_limites_usados():
    e = detectar_precos_proximos([_cot(5000, 5000, 5000)])[0].evidencias
    assert e["limite_cv"] == "0.01"
    assert e["min_propostas"] == 3


def test_avalia_cada_cotacao_separadamente():
    alertas = detectar_precos_proximos([
        _cot(5000, 5000, 5000, id="c1"),
        _cot(10000, 12000, 15000, id="c2"),
        _cot(7000, 7001, 7002, id="c3"),
    ])
    assert [a.cotacoes for a in alertas] == [("c1",), ("c3",)]
