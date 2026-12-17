import pytest
from ajudantes import AGORA, cadastra, dia, formulario

from frete.cadastro import cadastrar
from frete.modelo import Operacao
from frete.unidades import FormularioInvalido
from frete.vigencia import faixas_vigentes


def test_cs_1_1_faixa_aparece_na_tabela(eco_exp, relogio):
    # CS-1.1: Dado que estou na tabela de uma modalidade, quando cadastro CEP
    # inicial, CEP final, peso inicial, peso final, valor e prazo, então a
    # faixa aparece na tabela da modalidade.
    resultado = cadastrar(eco_exp, relogio, "ECO", formulario(), autor_id="u1")

    tabela = faixas_vigentes(eco_exp.carregar(), "ECO", AGORA)
    assert tabela == [resultado.faixa]

    faixa = resultado.faixa
    assert (faixa.cep_ini, faixa.cep_fim) == (1000000, 9999999)
    assert (faixa.peso_ini_g, faixa.peso_fim_g) == (0, 1000)
    assert (faixa.valor_centavos, faixa.prazo_dias) == (1590, 3)
    assert faixa.operacao == Operacao.CRIACAO
    assert faixa.prioridade == faixa.seq
    assert faixa.autor_id == "u1"
    assert faixa.vigente_desde == AGORA
    assert faixa.registrado_em == AGORA
    assert eco_exp.carregar().proximo_seq == faixa.seq + 1


def test_cada_faixa_nova_tem_chave_propria(eco_exp, relogio):
    primeira = cadastrar(eco_exp, relogio, "ECO", formulario(), autor_id="u1").faixa
    segunda = cadastrar(
        eco_exp,
        relogio,
        "ECO",
        formulario(cep_ini="20000-000", cep_fim="28999-999"),
        autor_id="u1",
    ).faixa

    assert primeira.faixa_chave != segunda.faixa_chave
    assert segunda.seq > primeira.seq


def test_cs_1_2_intervalo_invalido_nao_grava(eco_exp, relogio):
    # CS-1.2: ... então vejo uma mensagem de erro no campo e a faixa não é salva.
    antes = eco_exp.caminho.read_bytes()

    with pytest.raises(FormularioInvalido):
        cadastrar(eco_exp, relogio, "ECO", formulario(cep_fim="00001-000"), autor_id="u1")

    assert eco_exp.caminho.read_bytes() == antes


def test_cs_1_3_formato_invalido_nao_grava(eco_exp, relogio):
    # CS-1.3: ... então vejo uma mensagem de erro no campo e a faixa não é salva.
    antes = eco_exp.caminho.read_bytes()

    with pytest.raises(FormularioInvalido):
        cadastrar(eco_exp, relogio, "ECO", formulario(valor="-1"), autor_id="u1")

    assert eco_exp.caminho.read_bytes() == antes


def test_cs_1_4_aviso_nomeia_faixa_sobreposta(eco_exp, relogio):
    # CS-1.4: Dado que já existe no Econômico a faixa 01000-000 a 09999-999 até
    # 1 kg, quando cadastro a faixa 05000-000 a 05999-999 até 1 kg, então a
    # faixa é salva e vejo um aviso de que ela se sobrepõe à faixa 01000-000 a
    # 09999-999 até 1 kg e passa a valer no trecho em comum.
    ampla = cadastra(eco_exp, relogio, cep_ini="01000-000", cep_fim="09999-999")

    resultado = cadastrar(
        eco_exp,
        relogio,
        "ECO",
        formulario(cep_ini="05000-000", cep_fim="05999-999"),
        autor_id="u1",
    )

    assert resultado.faixa in faixas_vigentes(eco_exp.carregar(), "ECO", AGORA)
    assert resultado.sobrepostas == [ampla]
    assert resultado.sem_efeito == []


def test_cs_1_5_aviso_nomeia_faixa_sem_efeito(eco_exp, relogio):
    # CS-1.5: Dado que já existe a faixa 01000-000 a 09999-999 até 1 kg, quando
    # cadastro a faixa 00500-000 a 09999-999 até 1 kg, então a faixa antiga não
    # é excluída e continua na tabela, e vejo um aviso de que ela fica sem efeito.
    antiga = cadastra(eco_exp, relogio, cep_ini="01000-000", cep_fim="09999-999")

    resultado = cadastrar(
        eco_exp,
        relogio,
        "ECO",
        formulario(cep_ini="00500-000", cep_fim="09999-999"),
        autor_id="u1",
    )

    assert antiga in faixas_vigentes(eco_exp.carregar(), "ECO", AGORA)
    assert resultado.sobrepostas == [antiga]
    assert resultado.sem_efeito == [antiga]


def test_cs_1_7_aviso_agendado_usa_data_de_inicio(eco_exp, relogio):
    # CS-1.7: ... o aviso ao salvar diz que a faixa passa a valer no trecho em
    # comum a partir da data de início.
    # A faixa ampla só começa em 2027-01-01: hoje ela ainda não existe, mas na
    # data de início da nova (2027-02-01) já existe, e é com ela que a nova cruza.
    ampla = cadastra(eco_exp, relogio, data_inicio="2027-01-01")

    resultado = cadastrar(
        eco_exp,
        relogio,
        "ECO",
        formulario(cep_ini="05000-000", cep_fim="05999-999", data_inicio="2027-02-01"),
        autor_id="u1",
    )

    assert resultado.faixa.vigente_desde == dia("2027-02-01")
    assert resultado.sobrepostas == [ampla]


def test_modalidade_desconhecida_falha(eco_exp, relogio):
    with pytest.raises(ValueError):
        cadastrar(eco_exp, relogio, "XYZ", formulario(), autor_id="u1")

    assert faixas_vigentes(eco_exp.carregar(), "XYZ", AGORA) == []
