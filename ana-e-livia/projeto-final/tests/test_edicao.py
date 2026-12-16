from datetime import datetime

import pytest
from ajudantes import AGORA, dia, formulario

from frete.cadastro import cadastrar, editar
from frete.modelo import Operacao
from frete.relogio import FUSO
from frete.unidades import FormularioInvalido
from frete.vigencia import faixas_vigentes


def valores_em(repo, data):
    return [(v.valor_centavos, v.prazo_dias) for v in faixas_vigentes(repo.carregar(), "ECO", data)]


def test_cs_3_1_edicao_agendada(eco_exp, relogio):
    # CS-3.1: Dado que altero o valor de uma faixa e informo uma data de início
    # futura, quando salvo, então o valor atual continua valendo até a data de
    # início e o valor novo passa a valer a partir dessa data.
    chave = cadastrar(eco_exp, relogio, "ECO", formulario(), autor_id="u1").faixa.faixa_chave

    editar(
        eco_exp,
        relogio,
        chave,
        {"valor": "18,00", "prazo": "3", "data_inicio": "2027-01-01"},
        autor_id="u2",
    )

    assert valores_em(eco_exp, AGORA) == [(1590, 3)]
    assert valores_em(eco_exp, datetime(2026, 12, 31, 23, 59, tzinfo=FUSO)) == [(1590, 3)]
    assert valores_em(eco_exp, dia("2027-01-01")) == [(1800, 3)]


def test_cs_3_2_edicao_imediata(eco_exp, relogio):
    # CS-3.2: Dado que altero uma faixa sem informar data de início, quando
    # salvo, então a alteração vale imediatamente.
    chave = cadastrar(eco_exp, relogio, "ECO", formulario(), autor_id="u1").faixa.faixa_chave

    editar(eco_exp, relogio, chave, {"valor": "18,00", "prazo": "4", "data_inicio": ""}, "u2")

    assert valores_em(eco_exp, AGORA) == [(1800, 4)]


def test_cs_3_3_edicao_com_data_no_passado_nao_grava(eco_exp, relogio):
    # CS-3.3: ... então vejo uma mensagem de erro e a alteração não é salva.
    chave = cadastrar(eco_exp, relogio, "ECO", formulario(), autor_id="u1").faixa.faixa_chave
    antes = eco_exp.caminho.read_bytes()

    with pytest.raises(FormularioInvalido) as erro:
        editar(
            eco_exp,
            relogio,
            chave,
            {"valor": "18,00", "prazo": "3", "data_inicio": "2026-12-01"},
            "u2",
        )

    assert list(erro.value.erros) == ["data_inicio"]
    assert eco_exp.caminho.read_bytes() == antes


def test_edicao_mantem_chave_limites_e_prioridade(eco_exp, relogio):
    original = cadastrar(eco_exp, relogio, "ECO", formulario(), autor_id="u1").faixa

    editada = editar(
        eco_exp,
        relogio,
        original.faixa_chave,
        {"valor": "18,00", "prazo": "3", "data_inicio": ""},
        "u2",
    )

    assert editada.operacao == Operacao.ALTERACAO
    assert editada.faixa_chave == original.faixa_chave
    assert editada.prioridade == original.prioridade
    assert editada.seq > original.seq
    assert (editada.cep_ini, editada.cep_fim, editada.peso_ini_g, editada.peso_fim_g) == (
        original.cep_ini,
        original.cep_fim,
        original.peso_ini_g,
        original.peso_fim_g,
    )
    assert editada.autor_id == "u2"
    # A versão original continua no arquivo: nada é editado no lugar.
    assert original in eco_exp.carregar().versoes


def test_editar_faixa_desconhecida_falha(eco_exp, relogio):
    with pytest.raises(ValueError):
        editar(eco_exp, relogio, "f999", {"valor": "1", "prazo": "1", "data_inicio": ""}, "u1")
