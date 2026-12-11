"""H12: R2, rodízio de vencedores.

Ordena as cotações por (encerrada_em, id) e corta em trechos consecutivos com o mesmo grupo
de participantes. Alerta quando o trecho tem ≥ 6 cotações, o grupo tem ≥ 3 fornecedores,
nenhum vencedor se repete em sequência e todos do grupo venceram ao menos uma vez.
"""
from fabrica import cotacao, proposta

from motor.regras.rodizio import detectar_rodizio
from motor.vencedor import definir_vencedor


def _rodada(id, dia, vencedor, grupo=("A", "B", "C")):
    """Cotação em que `vencedor` faz 9000 e o resto do grupo faz 10000."""
    return cotacao(id, dia, [proposta(f, 9000 if f == vencedor else 10000) for f in grupo])


def _sequencia(vencedores, grupo=("A", "B", "C"), inicio=1):
    return [_rodada(f"c{inicio + i}", inicio + i, v, grupo) for i, v in enumerate(vencedores)]


def _detectar(cotacoes):
    vencedores = {c.id: definir_vencedor(c) for c in cotacoes}
    return detectar_rodizio(cotacoes, vencedores)


def test_rodizio_perfeito_de_seis_cotacoes_gera_alerta():
    alertas = _detectar(_sequencia("ABCABC"))
    assert len(alertas) == 1
    a = alertas[0]
    assert a.regra == "R2"
    assert a.fornecedores == ("A", "B", "C")
    assert a.cotacoes == ("c1", "c2", "c3", "c4", "c5", "c6")
    assert a.evidencias["tamanho_sequencia"] == 6
    assert a.evidencias["vencedores"] == ["A", "B", "C", "A", "B", "C"]


def test_vencedor_repetido_em_sequencia_nao_gera_alerta():
    assert _detectar(_sequencia("ABBCAC")) == []


def test_cinco_cotacoes_nao_gera_alerta():
    assert _detectar(_sequencia("ABCAB")) == []


def test_fornecedor_do_grupo_que_nunca_venceu_impede_alerta():
    # C participa de todas mas nunca vence; A e B alternam
    assert _detectar(_sequencia("ABABAB")) == []


def test_grupo_diferente_no_meio_interrompe_a_sequencia():
    cotacoes = _sequencia("ABC") + [_rodada("x", 4, "A", grupo=("A", "B", "D"))] + _sequencia("ABC", inicio=5)
    assert _detectar(cotacoes) == []


def test_trecho_depois_da_troca_de_grupo_e_analisado_sozinho():
    # ABC, grupo diferente, ABCABC: só o segundo trecho (c5 a c10) forma rodízio
    cotacoes = _sequencia("ABC") + [_rodada("x", 4, "D", grupo=("A", "B", "D"))] + _sequencia("ABCABC", inicio=5)
    alertas = _detectar(cotacoes)
    assert len(alertas) == 1
    assert alertas[0].cotacoes == ("c5", "c6", "c7", "c8", "c9", "c10")


def test_grupo_de_dois_fornecedores_alternando_nao_gera_alerta():
    assert _detectar(_sequencia("ABABAB", grupo=("A", "B"))) == []


def _embaralhar(cotacoes):
    """Ordem de entrada c1, c4, c2, c5, c3, c6: sem ordenar, os vencedores viram A A B B C C."""
    return [cotacoes[i] for i in (0, 3, 1, 4, 2, 5)]


def test_entrada_fora_de_ordem_e_ordenada_por_data():
    assert len(_detectar(_embaralhar(_sequencia("ABCABC")))) == 1


def test_mesma_data_desempata_pelo_id():
    # Todas no mesmo dia: só o desempate pelo id (c1..c6) recupera A B C A B C
    cotacoes = [_rodada(f"c{i}", 1, v) for i, v in enumerate("ABCABC", start=1)]
    assert len(_detectar(_embaralhar(cotacoes))) == 1


def test_trecho_mais_longo_que_o_minimo_tambem_gera_alerta():
    alertas = _detectar(_sequencia("ABCABCAB"))
    assert alertas[0].evidencias["tamanho_sequencia"] == 8


def test_evidencias_registram_os_limites_usados():
    e = _detectar(_sequencia("ABCABC"))[0].evidencias
    assert e["min_cotacoes"] == 6
    assert e["min_fornecedores"] == 3


def test_vencedor_repetido_no_inicio_so_comeca_um_trecho_novo():
    # A A B C A B C A B C: a repetição inicial corta o trecho; de c2 a c10 há 9 cotações de rodízio
    alertas = _detectar(_sequencia("AABCABCABC"))
    assert len(alertas) == 1
    assert alertas[0].cotacoes == ("c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "c10")
    assert alertas[0].evidencias["tamanho_sequencia"] == 9


def test_repeticao_no_meio_divide_em_dois_trechos_curtos():
    # A B C A B B C A B C: trechos de 5 e 5, nenhum chega a 6
    assert _detectar(_sequencia("ABCABBCABC")) == []

