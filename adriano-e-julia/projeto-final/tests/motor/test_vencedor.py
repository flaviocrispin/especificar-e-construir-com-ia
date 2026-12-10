"""H9: menor total, depois maior avaliação, depois última alteração mais antiga, depois menor id."""
from fabrica import cotacao, proposta

from motor.vencedor import definir_vencedor


def test_menor_total_vence_mesmo_com_avaliacao_pior():
    c = cotacao("c1", 0, [proposta("A", 10000, avaliacao="5.00"), proposta("B", 9999, avaliacao="1.00")])
    assert definir_vencedor(c) == "B"


def test_empate_de_total_vence_maior_avaliacao():
    c = cotacao("c1", 0, [proposta("A", 10000, minuto=1, avaliacao="3.00"),
                          proposta("B", 10000, minuto=5, avaliacao="4.50")])
    assert definir_vencedor(c) == "B"


def test_empate_de_total_avaliado_vence_quem_nao_tem_avaliacao():
    c = cotacao("c1", 0, [proposta("A", 10000, minuto=1),
                          proposta("B", 10000, minuto=5, avaliacao="1.00")])
    assert definir_vencedor(c) == "B"


def test_empate_de_total_e_avaliacao_vence_alteracao_mais_antiga():
    c = cotacao("c1", 0, [proposta("A", 10000, minuto=5, avaliacao="4.00"),
                          proposta("B", 10000, minuto=2, avaliacao="4.00")])
    assert definir_vencedor(c) == "B"


def test_ambos_sem_avaliacao_vence_alteracao_mais_antiga():
    c = cotacao("c1", 0, [proposta("A", 10000, minuto=5), proposta("B", 10000, minuto=2)])
    assert definir_vencedor(c) == "B"


def test_empate_em_tudo_vence_menor_id():
    c = cotacao("c1", 0, [proposta("B", 10000, minuto=2, avaliacao="4.00"),
                          proposta("A", 10000, minuto=2, avaliacao="4.00")])
    assert definir_vencedor(c) == "A"


def test_cotacao_sem_propostas_nao_tem_vencedor():
    assert definir_vencedor(cotacao("c1", 0, [])) is None


def test_vencedor_ja_fixado_nao_e_recalculado():
    # Pelo critério atual venceria B, mas a cotação já foi decidida a favor de A.
    c = cotacao("c1", 0, [proposta("A", 10000), proposta("B", 9000)], vencedor_id="A")
    assert definir_vencedor(c) == "A"
