"""Testes da avaliação de empresas e do resultado. Valores da spec, calculados à mão."""
from dataclasses import replace
from datetime import date
from decimal import Decimal

import pytest

from radar.modelos import AnaliseContextual, Empresa, Faixa, Porte, Situacao
from radar.score import avaliar_empresa

REF = date(2026, 12, 16)

# Exemplo HS2: CNAE div. 22 (30) + Demais (15) + R$ 12 mi (10) + 18 anos (15) = 70
BASE = Empresa(
    cnpj="11111111000191",
    nome="Empresa Exemplo",
    situacao=Situacao.ATIVA,
    porte=Porte.DEMAIS,
    capital_social=Decimal("12000000"),
    data_abertura=date(2008, 3, 10),
    cnae_principal="2229-3/99",
    analise=AnaliseContextual(pontos=24, topicos=("t1", "t2")),
)


def _pontos(avaliacao, criterio):
    return next(i.pontos for i in avaliacao.itens if i.criterio == criterio)


# --- 2.1 Gatekeeper cadastral (HS1) -------------------------------------------

@pytest.mark.parametrize(
    "situacao",
    [Situacao.BAIXADA, Situacao.SUSPENSA, Situacao.INAPTA, Situacao.NULA, None],
)
def test_gatekeeper_descarta_nao_ativa(situacao):
    a = avaliar_empresa(replace(BASE, situacao=situacao), REF)
    assert a.grupo == "descartada_situacao"
    assert a.score_objetivo is None
    assert a.score_aderencia is None
    assert a.faixa is None


def test_gatekeeper_vem_antes_de_dados_incompletos():
    a = avaliar_empresa(replace(BASE, situacao=Situacao.INAPTA, capital_social=None), REF)
    assert a.grupo == "descartada_situacao"
    assert a.motivos == ()


# --- 2.1 Cadastro completo (HS7, seção 5) -------------------------------------

CAPITAL = "capital social não informado pela Receita"
PORTE = "porte não informado pela Receita"
ABERTURA = "data de abertura não informada pela Receita"
ABERTURA_INVALIDA = "data de abertura inválida"


@pytest.mark.parametrize(
    "mudanca, motivos",
    [
        ({"capital_social": None}, (CAPITAL,)),
        ({"capital_social": Decimal("0")}, (CAPITAL,)),
        ({"porte": None}, (PORTE,)),
        ({"data_abertura": None}, (ABERTURA,)),
        ({"data_abertura": date(2027, 1, 1)}, (ABERTURA_INVALIDA,)),
        ({"porte": None, "capital_social": None}, (PORTE, CAPITAL)),
    ],
)
def test_incompleta_sai_do_ranking_com_motivos(mudanca, motivos):
    a = avaliar_empresa(replace(BASE, **mudanca), REF)
    assert a.grupo == "dados_incompletos"
    assert a.motivos == motivos
    assert a.score_aderencia is None
    assert a.faixa is None


def test_incompleta_mostra_item_faltante_com_zero():
    a = avaliar_empresa(replace(BASE, capital_social=None), REF)
    assert _pontos(a, "Capital social") == 0
    assert _pontos(a, "CNAE") == 30          # os demais itens continuam calculados
    assert _pontos(a, "Porte") == 15
    assert _pontos(a, "Tempo de abertura") == 15


def test_incompleta_sem_cnae_continua_no_ranking():
    a = avaliar_empresa(replace(BASE, cnae_principal=None, cnaes_secundarios=()), REF)
    assert a.grupo == "ranking"
    assert _pontos(a, "CNAE") == 0


# --- 2.2, 2.3 Score objetivo (HS2) --------------------------------------------

def test_score_objetivo_exemplo_maximo():
    assert avaliar_empresa(BASE, REF).score_objetivo == 70


def test_score_objetivo_exemplo_me_hotelaria():
    # ME (3) + R$ 50 mil (1) + 3 anos (5) + Hotelaria (15) = 24
    e = replace(BASE, porte=Porte.ME, capital_social=Decimal("50000"),
                data_abertura=date(2023, 6, 1), cnae_principal="5510-8/01")
    assert avaliar_empresa(e, REF).score_objetivo == 24


# --- R4, R5, R6 Score contextual e alternativa A (HS3) ------------------------

def test_score_com_analise_aceita_soma_e_fica_alta():
    a = avaliar_empresa(BASE, REF)
    assert a.score_contextual == 24
    assert a.score_aderencia == 94
    assert a.faixa is Faixa.ALTA
    assert a.ia_pendente is False
    assert a.topicos == ("t1", "t2")


def test_pendente_sem_analise_usa_score_parcial():
    a = avaliar_empresa(replace(BASE, analise=None), REF)
    assert a.ia_pendente is True
    assert a.score_contextual == 0
    assert a.score_aderencia == 70
    assert a.faixa is Faixa.MEDIA


def test_pendente_com_analise_recusada_nao_exibe_topicos():
    recusada = AnaliseContextual(pontos=31, topicos=("t1", "t2"), alertas=("a1",))
    a = avaliar_empresa(replace(BASE, analise=recusada), REF)
    assert a.ia_pendente is True
    assert a.score_aderencia == 70
    assert a.faixa is Faixa.MEDIA
    assert a.topicos == ()
    assert a.alertas == ()


def test_pendente_nunca_fica_na_faixa_alta():
    # invariante 7: objetivo máximo (70) sem análise não chega a 71
    a = avaliar_empresa(replace(BASE, analise=None), REF)
    assert a.faixa is not Faixa.ALTA


def test_score_contextual_nao_altera_objetivo():
    sem = avaliar_empresa(replace(BASE, analise=None), REF)
    com = avaliar_empresa(BASE, REF)
    assert sem.score_objetivo == com.score_objetivo == 70


# --- R8 Composição explicada (HS6, invariantes 3, 4, 5) -----------------------

def test_composicao_soma_igual_ao_total():
    a = avaliar_empresa(BASE, REF)
    assert sum(i.pontos for i in a.itens) == a.score_aderencia == 94


def test_composicao_cita_fontes():
    a = avaliar_empresa(BASE, REF)
    fontes = {i.criterio: i.fonte for i in a.itens}
    assert fontes == {
        "CNAE": "Receita Federal — cadastro CNPJ",
        "Porte": "Receita Federal — cadastro CNPJ",
        "Capital social": "Receita Federal — cadastro CNPJ",
        "Tempo de abertura": "Receita Federal — cadastro CNPJ",
        "Contextual": "Análise contextual (IA)",
    }


def test_composicao_respeita_maximos():
    a = avaliar_empresa(BASE, REF)
    maximos = {i.criterio: i.maximo for i in a.itens}
    assert maximos == {"CNAE": 30, "Porte": 15, "Capital social": 10,
                       "Tempo de abertura": 15, "Contextual": 30}
    assert all(0 <= i.pontos <= i.maximo for i in a.itens)


def test_score_e_deterministico():
    assert avaliar_empresa(BASE, REF) == avaliar_empresa(BASE, REF)
