"""H9 e H13: analisar() define os vencedores, roda R1, R2 e R3 e identifica cada alerta por fingerprint.

Fingerprint = sha256("regra|fornecedores ordenados|cotações ordenadas"), em hexadecimal.
"""
import hashlib

import pytest

from fabrica import cotacao, proposta

from motor import analisar
from motor.fingerprint import gerar_fingerprint


def _rodada(id, dia, vencedor, grupo=("A", "B", "C")):
    return cotacao(id, dia, [proposta(f, 9000 if f == vencedor else 10000) for f in grupo])


def _rodizio():
    return [_rodada(f"c{i}", i, v) for i, v in enumerate("ABCABC", start=1)]


def test_fingerprint_segue_o_formato_documentado():
    esperado = hashlib.sha256("R3|A,B,C|c1".encode()).hexdigest()
    assert gerar_fingerprint("R3", ("A", "B", "C"), ("c1",)) == esperado


def test_fingerprint_nao_depende_da_ordem_das_listas():
    assert gerar_fingerprint("R2", ("C", "A", "B"), ("c2", "c1")) == gerar_fingerprint("R2", ("A", "B", "C"), ("c1", "c2"))


def test_fingerprint_muda_com_a_regra():
    assert gerar_fingerprint("R2", ("A",), ("c1",)) != gerar_fingerprint("R3", ("A",), ("c1",))


def test_fingerprint_da_r1_ignora_as_cotacoes():
    esperado = hashlib.sha256("R1|X|".encode()).hexdigest()
    assert gerar_fingerprint("R1", ("X",), ("k1", "k2")) == esperado
    assert gerar_fingerprint("R1", ("X",), ("k1", "k2", "k3")) == esperado


def test_vencedores_cobrem_todas_as_cotacoes_inclusive_sem_propostas():
    resultado = analisar([_rodada("c1", 1, "B"), cotacao("vazia", 2, [])])
    assert resultado.vencedores == {"c1": "B", "vazia": None}


def test_vencedor_ja_fixado_e_respeitado():
    c = cotacao("c1", 1, [proposta("A", 10000), proposta("B", 9000)], vencedor_id="A")
    assert analisar([c]).vencedores == {"c1": "A"}


def test_rodizio_gera_alerta_r2_com_fingerprint():
    alertas = analisar(_rodizio()).alertas
    r2 = [a for a in alertas if a.regra == "R2"]
    assert len(r2) == 1
    assert r2[0].fingerprint == hashlib.sha256("R2|A,B,C|c1,c2,c3,c4,c5,c6".encode()).hexdigest()


def test_cotacao_sem_propostas_fica_fora_das_regras():
    # Uma cotação vazia no meio do rodízio não interrompe a sequência nem gera alerta
    cotacoes = _rodizio()
    cotacoes.insert(3, cotacao("vazia", 3, []))
    alertas = analisar(cotacoes).alertas
    assert [a.regra for a in alertas] == ["R2"]
    assert all("vazia" not in a.cotacoes for a in alertas)


def test_mesmo_historico_em_outra_ordem_gera_os_mesmos_alertas():
    cotacoes = _rodizio() + [cotacao("p", 20, [proposta("A", 5000), proposta("B", 5000), proposta("C", 5000)])]
    a = analisar(cotacoes).alertas
    b = analisar(list(reversed(cotacoes))).alertas
    assert {x.fingerprint for x in a} == {x.fingerprint for x in b}
    assert len(a) == len(b) == 2


def test_cobertura_tambem_e_detectada_e_estavel_na_analise():
    # W vence 5 vezes; X fica sempre 10% acima → R1 para X, com o mesmo fingerprint em qualquer ordem
    cotacoes = [cotacao(f"k{i}", i, [proposta("W", 10000), proposta("X", 11000)]) for i in range(1, 6)]
    a = analisar(cotacoes).alertas
    b = analisar(list(reversed(cotacoes))).alertas
    assert [x.regra for x in a] == ["R1"]
    assert a[0].fingerprint == hashlib.sha256("R1|X|".encode()).hexdigest()
    assert {x.fingerprint for x in a} == {x.fingerprint for x in b}


def test_todo_alerta_tem_fingerprint_sha256_e_limites_nas_evidencias():
    cotacoes = _rodizio() + [cotacao("p", 20, [proposta("A", 5000), proposta("B", 5000), proposta("C", 5000)])]
    for alerta in analisar(cotacoes).alertas:
        assert len(alerta.fingerprint) == 64
        assert any(chave.startswith(("min_", "limite_", "faixa_", "proporcao_")) for chave in alerta.evidencias)


def test_historico_vazio_nao_gera_nada():
    resultado = analisar([])
    assert resultado.vencedores == {}
    assert resultado.alertas == ()


def test_r1_continua_com_o_mesmo_fingerprint_quando_o_fornecedor_perde_de_novo():
    cotacoes = [cotacao(f"k{i}", i, [proposta("W", 10000), proposta("X", 11000)]) for i in range(1, 6)]
    antes = analisar(cotacoes).alertas[0]
    cotacoes.append(cotacao("k6", 6, [proposta("W", 10000), proposta("X", 30000)]))
    depois = analisar(cotacoes).alertas[0]
    assert depois.fingerprint == antes.fingerprint
    assert depois.cotacoes == ("k1", "k2", "k3", "k4", "k5", "k6")


def test_ids_de_cotacao_repetidos_sao_recusados():
    with pytest.raises(ValueError, match="repetido: c1"):
        analisar([cotacao("c1", 1, [proposta("A", 1)]), cotacao("c1", 2, [proposta("B", 1)])])

