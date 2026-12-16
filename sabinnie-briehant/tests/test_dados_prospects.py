"""Teste de integração da lista de demonstração.

Todos os valores esperados vêm das tabelas do docs/plano.md, seções 6 e 10.2, calculadas à mão.
"""
from datetime import date

from radar.dados_prospects import EMPRESAS_DEMO
from radar.modelos import Faixa
from radar.score import filtrar_por_faixa, gerar_resultado

REF = date(2026, 12, 16)
RESULTADO = gerar_resultado(EMPRESAS_DEMO, REF)


def test_demo_tem_30_empresas_com_cnpj_valido_e_unico():
    cnpjs = [e.cnpj for e in EMPRESAS_DEMO]
    assert len(EMPRESAS_DEMO) == 30
    assert all(len(c) == 14 and c.isdigit() for c in cnpjs)
    assert len(set(cnpjs)) == 30


def test_demo_ordem_do_ranking():
    assert [a.empresa.nome for a in RESULTADO.ranking] == [
        "Hospital Vida Plena",
        "Plásticos Horizonte",
        "Supermercados Cerrado",
        "Metalúrgica Vale Forte",
        "Fazenda Boa Safra",
        "Atacadista Amazônia",
        "Construtora Litoral",
        "Química Fina",                 # 70, objetivo 70, capital 15 mi
        "Têxtil Ipiranga",              # 70, objetivo 70, capital 10 mi
        "Consultoria Gestão Sul",       # 70, objetivo 52
        "Logística Planalto",
        "Eletrônicos Atibaia",
        "Financeira Capital Seguro",    # 63, objetivo 55
        "Cooperativa Grãos do Oeste",   # 63, objetivo 52
        "Laticínios Minas",
        "Hotel Serra Gaúcha",
        "Colégio Saber",
        "Clínica Sorriso",
        "Transportadora Rota Norte",
        "Advocacia Prado",
        "Mercadinho Bom Preço",
        "Software Nuvem",
        "Comércio Sem Código",
        "Pousada Recanto",
        "Contábil Norte",
    ]


def test_demo_scores_calculados_a_mao():
    assert [a.score_objetivo for a in RESULTADO.ranking] == [
        70, 70, 67, 60, 62, 60, 54, 70, 70, 52, 52, 45, 55,
        52, 42, 45, 42, 44, 37, 32, 34, 25, 37, 24, 9]
    assert [a.score_aderencia for a in RESULTADO.ranking] == [
        97, 94, 92, 89, 85, 81, 74, 70, 70, 70, 68, 67, 63,
        63, 62, 57, 55, 53, 51, 44, 41, 40, 37, 34, 14]


def test_demo_pendentes_de_ia():
    pendentes = [a.empresa.nome for a in RESULTADO.ranking if a.ia_pendente]
    assert pendentes == ["Química Fina", "Têxtil Ipiranga", "Comércio Sem Código"]


def test_demo_contagem_por_faixa():
    contagem = {f: len(filtrar_por_faixa(RESULTADO.ranking, f)) for f in Faixa}
    assert contagem == {Faixa.ALTA: 7, Faixa.MEDIA: 12, Faixa.BAIXA: 6}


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


def test_demo_cobre_regioes_segmentos_e_portes():
    # R14: sem filtro, um panorama variado
    from radar.busca import macrorregiao_da_uf
    from radar.modelos import Porte
    from radar.regras import SEGMENTOS, segmento_do_cnae

    ranqueadas = [a.empresa for a in RESULTADO.ranking]
    assert {macrorregiao_da_uf(e.uf) for e in ranqueadas} == {
        "Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"}
    segmentos = {segmento_do_cnae(c) for e in ranqueadas
                 for c in (e.cnae_principal, *e.cnaes_secundarios)}
    assert set(SEGMENTOS) <= segmentos
    assert {e.porte for e in ranqueadas} == {Porte.ME, Porte.EPP, Porte.DEMAIS}
