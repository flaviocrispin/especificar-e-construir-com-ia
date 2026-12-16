"""Teste de integração da lista de demonstração.

Todos os valores esperados vêm da tabela do docs/plano.md, seção 6, calculada à mão.
"""
from datetime import date

from radar.dados_prospects import EMPRESAS_DEMO
from radar.modelos import Faixa
from radar.score import filtrar_por_faixa, gerar_resultado

REF = date(2026, 12, 16)
RESULTADO = gerar_resultado(EMPRESAS_DEMO, REF)


def test_demo_tem_15_empresas_com_cnpj_valido_e_unico():
    cnpjs = [e.cnpj for e in EMPRESAS_DEMO]
    assert len(EMPRESAS_DEMO) == 15
    assert all(len(c) == 14 and c.isdigit() for c in cnpjs)
    assert len(set(cnpjs)) == 15


def test_demo_ordem_do_ranking():
    assert [a.empresa.nome for a in RESULTADO.ranking] == [
        "Plásticos Horizonte",
        "Metalúrgica Vale Forte",
        "Construtora Litoral",
        "Química Fina",
        "Têxtil Ipiranga",
        "Eletrônicos Atibaia",
        "Advocacia Prado",
        "Comércio Sem Código",
        "Pousada Recanto",
        "Contábil Norte",
    ]


def test_demo_scores_calculados_a_mao():
    assert [a.score_objetivo for a in RESULTADO.ranking] == [70, 60, 54, 70, 70, 45, 32, 37, 24, 9]
    assert [a.score_aderencia for a in RESULTADO.ranking] == [94, 89, 74, 70, 70, 67, 44, 37, 34, 14]


def test_demo_pendentes_de_ia():
    pendentes = [a.empresa.nome for a in RESULTADO.ranking if a.ia_pendente]
    assert pendentes == ["Química Fina", "Têxtil Ipiranga", "Comércio Sem Código"]


def test_demo_contagem_por_faixa():
    contagem = {f: len(filtrar_por_faixa(RESULTADO.ranking, f)) for f in Faixa}
    assert contagem == {Faixa.ALTA: 3, Faixa.MEDIA: 3, Faixa.BAIXA: 4}


def test_demo_descartadas_por_situacao():
    nomes = sorted(a.empresa.nome for a in RESULTADO.descartadas_situacao)
    assert nomes == ["Cerâmica Bandeirante", "Distribuidora Rio Claro"]


def test_demo_dados_incompletos_e_motivos():
    motivos = {a.empresa.nome: a.motivos for a in RESULTADO.dados_incompletos}
    assert motivos == {
        "Alimentos Serra Azul": ("capital social não informado pela Receita",),
        "Móveis Paraná": ("capital social não informado pela Receita",),
        "Gráfica Aurora": ("porte não informado pela Receita", "data de abertura inválida"),
    }


def test_demo_nenhuma_mensagem_de_lista_vazia():
    assert RESULTADO.mensagem is None


def test_demo_toda_empresa_tem_uf_valida_e_municipio():
    from radar.busca import macrorregiao_da_uf

    for e in EMPRESAS_DEMO:
        assert macrorregiao_da_uf(e.uf) is not None, e.nome
        assert e.municipio.strip(), e.nome
