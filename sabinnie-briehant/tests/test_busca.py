"""Testes da busca por filtros (spec 2.8). Valores esperados do docs/plano.md, seção 10."""
from datetime import date

import pytest

from radar.busca import MACRORREGIOES, Filtros, buscar, macrorregiao_da_uf
from radar.dados_prospects import EMPRESAS_DEMO
from radar.score import gerar_resultado

REF = date(2026, 12, 16)


def _ranking(filtros):
    r = buscar(EMPRESAS_DEMO, filtros, REF)
    return [(a.empresa.nome, a.score_aderencia) for a in r.resultado.ranking]


# --- UF -> macrorregião --------------------------------------------------------

@pytest.mark.parametrize(
    "uf, regiao",
    [("DF", "Centro-Oeste"), ("sp", "Sudeste"), (" ba ", "Nordeste"),
     ("AM", "Norte"), ("RS", "Sul"), ("XX", None), ("", None), (None, None)],
)
def test_macrorregiao_da_uf(uf, regiao):
    assert macrorregiao_da_uf(uf) == regiao


def test_as_27_ufs_estao_em_exatamente_uma_macrorregiao():
    todas = [uf for ufs in MACRORREGIOES.values() for uf in ufs]
    assert len(todas) == 27
    assert len(set(todas)) == 27
    assert set(MACRORREGIOES) == {"Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"}


# --- R10, R11, R12: filtros exatos e comparação tolerante (HS8; plano 10.3) ---

def test_busca_por_macrorregiao():
    assert _ranking(Filtros(macrorregiao="Norte")) == [
        ("Atacadista Amazônia", 81), ("Transportadora Rota Norte", 51), ("Contábil Norte", 14)]


def test_busca_por_varias_ufs():
    assert _ranking(Filtros(ufs=("SP", "mg"))) == [
        ("Plásticos Horizonte", 94), ("Metalúrgica Vale Forte", 89), ("Química Fina", 70),
        ("Têxtil Ipiranga", 70), ("Eletrônicos Atibaia", 67), ("Laticínios Minas", 62),
        ("Advocacia Prado", 44)]


def test_busca_por_municipio_sem_acento_e_minusculo():
    assert _ranking(Filtros(municipio="  sao   paulo ")) == [("Têxtil Ipiranga", 70)]


def test_busca_por_nome_de_segmento():
    assert _ranking(Filtros(segmento_ou_cnae="saude")) == [
        ("Hospital Vida Plena", 97), ("Clínica Sorriso", 53)]


@pytest.mark.parametrize("cnae", ["6201-5/01", "6201501", "6201.5-01"])
def test_busca_por_cnae_com_e_sem_mascara(cnae):
    assert _ranking(Filtros(segmento_ou_cnae=cnae)) == [("Software Nuvem", 40)]


def test_busca_por_divisao_cnae_inclui_secundario():
    assert _ranking(Filtros(segmento_ou_cnae="47")) == [
        ("Supermercados Cerrado", 92), ("Construtora Litoral", 74), ("Mercadinho Bom Preço", 41)]


def test_busca_por_porte_com_sinonimo():
    assert _ranking(Filtros(portes=("MEI",))) == [
        ("Laticínios Minas", 62), ("Clínica Sorriso", 53), ("Advocacia Prado", 44),
        ("Mercadinho Bom Preço", 41), ("Pousada Recanto", 34)]
    medio_grande = _ranking(Filtros(portes=("Médio/Grande",)))
    assert len(medio_grande) == 10   # ME 5 + EPP 10 + Demais 10 = 25
    assert medio_grande[0] == ("Hospital Vida Plena", 97)


def test_busca_uf_prevalece_sobre_macrorregiao_incoerente():
    r = buscar(EMPRESAS_DEMO, Filtros(macrorregiao="Sul", ufs=("DF",)), REF)
    assert [a.empresa.nome for a in r.resultado.ranking] == ["Logística Planalto"]
    assert r.avisos == ("UF DF pertence ao Centro-Oeste; macrorregião Sul desconsiderada",)
    assert r.aproximado is False


def test_busca_combina_filtros_com_e():
    assert _ranking(Filtros(macrorregiao="sudeste", segmento_ou_cnae="Manufatura",
                            portes=("Demais",))) == [
        ("Plásticos Horizonte", 94), ("Química Fina", 70), ("Têxtil Ipiranga", 70)]


@pytest.mark.parametrize("todas", ["Todas", "todos", "", None])
def test_busca_todas_equivale_a_sem_filtro(todas):
    r = buscar(EMPRESAS_DEMO, Filtros(macrorregiao=todas, ufs=(todas,) if todas else (),
                                      segmento_ou_cnae=todas, portes=(todas,) if todas else ()), REF)
    assert r.resultado == gerar_resultado(EMPRESAS_DEMO, REF)
    assert r.avisos == ()


def test_busca_exata_nao_tem_aviso_nem_aproximado():
    r = buscar(EMPRESAS_DEMO, Filtros(macrorregiao="Norte"), REF)
    assert r.avisos == ()
    assert r.aproximado is False


def test_busca_nao_altera_dados_nem_score():
    # invariante 10: mesma empresa, mesmo score, com ou sem filtro
    sem_filtro = {a.empresa.cnpj: a for a in gerar_resultado(EMPRESAS_DEMO, REF).ranking}
    r = buscar(EMPRESAS_DEMO, Filtros(ufs=("SP",), portes=("Demais",)), REF)
    for a in r.resultado.ranking:
        assert a == sem_filtro[a.empresa.cnpj]
        assert a.empresa in EMPRESAS_DEMO


# --- R13, R14: relaxamento com aviso e panorama (HS9, HS10; plano 10.3) -------

def test_relaxa_municipio_uf_e_regiao_em_ordem():
    r = buscar(EMPRESAS_DEMO, Filtros(ufs=("SP",), municipio="Campinas",
                                      segmento_ou_cnae="Hotelaria"), REF)
    assert [(a.empresa.nome, a.score_aderencia) for a in r.resultado.ranking] == [
        ("Hotel Serra Gaúcha", 57), ("Pousada Recanto", 34)]
    assert r.avisos == (
        "Nenhuma empresa no ranking para município Campinas; filtro de município removido",
        "Nenhuma empresa no ranking para UF SP; UF trocada pela macrorregião Sudeste",
        "Nenhuma empresa no ranking para macrorregião Sudeste; filtro de macrorregião removido",
    )
    assert r.aproximado is True
    assert r.filtros_usados == Filtros(segmento_ou_cnae="Hotelaria")


def test_relaxa_so_o_municipio_quando_basta():
    r = buscar(EMPRESAS_DEMO, Filtros(municipio="Campinas", portes=("ME",)), REF)
    assert [a.empresa.nome for a in r.resultado.ranking] == [
        "Laticínios Minas", "Clínica Sorriso", "Advocacia Prado",
        "Mercadinho Bom Preço", "Pousada Recanto"]
    assert r.avisos == (
        "Nenhuma empresa no ranking para município Campinas; filtro de município removido",)
    assert r.aproximado is True


def test_segmento_nao_reconhecido_e_removido_com_aviso():
    r = buscar(EMPRESAS_DEMO, Filtros(segmento_ou_cnae="Tecnologia"), REF)
    assert len(r.resultado.ranking) == 25
    assert r.avisos == ("segmento 'Tecnologia' não reconhecido; filtro de segmento removido",)
    assert r.aproximado is True


def test_relaxa_porte_antes_da_uf():
    # PA + Demais: nenhuma (PA só tem EPP) -> sem porte: Transportadora (51), Contábil (14)
    r = buscar(EMPRESAS_DEMO, Filtros(ufs=("PA",), portes=("Demais",)), REF)
    assert [a.empresa.nome for a in r.resultado.ranking] == [
        "Transportadora Rota Norte", "Contábil Norte"]
    assert r.avisos == ("Nenhuma empresa no ranking para porte Demais; filtro de porte removido",)


def test_cnae_especifico_vira_segmento_antes_de_sair():
    # 8650-0/01 (outra atividade de saúde) não existe na lista -> segmento Saúde
    r = buscar(EMPRESAS_DEMO, Filtros(segmento_ou_cnae="8650-0/01"), REF)
    assert [a.empresa.nome for a in r.resultado.ranking] == ["Hospital Vida Plena", "Clínica Sorriso"]
    assert r.avisos == (
        "Nenhuma empresa no ranking para CNAE 8650001; CNAE trocado pelo segmento Saúde",)


def test_sem_filtro_traz_panorama_sem_aviso():
    r = buscar(EMPRESAS_DEMO, Filtros(), REF)
    assert len(r.resultado.ranking) == 25
    assert r.avisos == ()
    assert r.aproximado is False


def test_busca_e_deterministica():
    f = Filtros(ufs=("SP",), municipio="Campinas", segmento_ou_cnae="Hotelaria")
    assert buscar(EMPRESAS_DEMO, f, REF) == buscar(EMPRESAS_DEMO, f, REF)
    assert buscar(EMPRESAS_DEMO, f, REF) == buscar(tuple(reversed(EMPRESAS_DEMO)), f, REF)


REGIOES = (None, "Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul")
UFS = ((), ("AC",), ("AM",), ("PA",), ("BA",), ("CE",), ("MA",), ("PE",), ("DF",),
       ("GO",), ("MT",), ("MG",), ("RJ",), ("SP",), ("PR",), ("RS",))
SEGS = (None, "Manufatura", "Distribuição", "Varejo", "Saúde", "Serviços", "Construção",
        "Agronegócio", "Logística", "Serviços Financeiros", "Jurídico", "Educacional", "Hotelaria")
PORTES = ((), ("ME",), ("EPP",), ("Demais",))


def test_nenhuma_combinacao_de_filtros_termina_vazia_nem_altera_dados():
    # HS9 + invariantes 10 e 11: 6 x 16 x 13 x 4 = 4.992 combinações
    originais = {e.cnpj: e for e in EMPRESAS_DEMO}
    sem_filtro = {a.empresa.cnpj: a for a in gerar_resultado(EMPRESAS_DEMO, REF).ranking}
    for regiao in REGIOES:
        for ufs in UFS:
            for seg in SEGS:
                for portes in PORTES:
                    f = Filtros(macrorregiao=regiao, ufs=ufs, segmento_ou_cnae=seg, portes=portes)
                    r = buscar(EMPRESAS_DEMO, f, REF)
                    assert r.resultado.ranking, f
                    assert r.aproximado == bool(
                        [a for a in r.avisos if not a.startswith("UF ")]), f
                    for a in r.resultado.ranking:
                        assert a.empresa is originais[a.empresa.cnpj]
                        assert a == sem_filtro[a.empresa.cnpj]
