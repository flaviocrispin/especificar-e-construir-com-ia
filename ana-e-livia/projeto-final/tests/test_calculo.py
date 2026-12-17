import pytest
from ajudantes import AGORA, cadastra

from frete.cadastro import criar_modalidade, editar
from frete.calculo import NAO_ENTREGAMOS, calcular
from frete.unidades import ErroValidacao

# Caixa pequena: peso cubado desprezível, vale o peso real.
CAIXA_PEQUENA = (1, 1, 1)


def test_cs_5_3_peso_no_limite_da_faixa(eco_exp, relogio, ceps):
    # CS-5.3: Dado que um pedido pesa exatamente 1 kg e existem as faixas de 0 a
    # 1 kg e de 1 a 2 kg, quando o frete é calculado, então é usada a faixa de
    # 0 a 1 kg.
    ate_1kg = cadastra(eco_exp, relogio, peso_ini="0", peso_fim="1", valor="15,90")
    cadastra(eco_exp, relogio, peso_ini="1", peso_fim="2", valor="22,00")

    resultado = calcular(eco_exp, ceps, "05500-000", 1000, CAIXA_PEQUENA, data=AGORA)

    [cotacao] = resultado.cotacoes
    assert cotacao.faixa == ate_1kg
    assert cotacao.valor_centavos == 1590


def test_cotacao_traz_valor_prazo_faixa_e_peso(eco_exp, relogio, ceps):
    faixa = cadastra(eco_exp, relogio, valor="15,90", prazo="3")

    [cotacao] = calcular(eco_exp, ceps, "05500-000", 800, CAIXA_PEQUENA, data=AGORA).cotacoes

    assert cotacao.modalidade == "ECO"
    assert cotacao.nome == "Econômico"
    assert (cotacao.valor_centavos, cotacao.prazo_dias) == (1590, 3)
    assert cotacao.faixa == faixa
    assert cotacao.peso_considerado_g == 800


def test_cs_5_1_varias_modalidades(eco_exp, relogio, ceps):
    # CS-5.1: Dado que um pedido de 0,8 kg vai para um CEP coberto pelas
    # modalidades Econômico e Expresso, quando o frete é calculado, então
    # aparecem as duas modalidades, cada uma com o seu valor e prazo.
    cadastra(eco_exp, relogio, "ECO", valor="15,90", prazo="5")
    cadastra(eco_exp, relogio, "EXP", valor="29,90", prazo="2")

    resultado = calcular(eco_exp, ceps, "05500-000", 800, CAIXA_PEQUENA, data=AGORA)

    assert [(c.modalidade, c.valor_centavos, c.prazo_dias) for c in resultado.cotacoes] == [
        ("ECO", 1590, 5),
        ("EXP", 2990, 2),
    ]
    assert resultado.mensagem is None


def test_cs_5_5_modalidade_sem_faixa_nao_aparece(eco_exp, relogio, ceps):
    # CS-5.5: Dado que uma modalidade não tem faixa para o CEP ou o peso do
    # pedido, quando o frete é calculado, então essa modalidade não aparece e
    # as outras que cobrem o pedido continuam aparecendo.
    cadastra(eco_exp, relogio, "ECO")  # 01000-000 a 09999-999
    cadastra(eco_exp, relogio, "EXP", cep_ini="20000-000", cep_fim="28999-999")

    resultado = calcular(eco_exp, ceps, "05500-000", 800, CAIXA_PEQUENA, data=AGORA)

    assert [c.modalidade for c in resultado.cotacoes] == ["ECO"]


def test_cs_5_6_nao_entregamos(eco_exp, relogio, ceps):
    # CS-5.6: Dado que nenhuma modalidade tem faixa para o CEP ou o peso do
    # pedido, quando o frete é calculado, então aparece a mensagem
    # "Não entregamos nessa região".
    cadastra(eco_exp, relogio, "ECO")  # só até 1 kg

    resultado = calcular(eco_exp, ceps, "05500-000", 5000, CAIXA_PEQUENA, data=AGORA)

    assert resultado.cotacoes == ()
    assert resultado.mensagem == NAO_ENTREGAMOS == "Não entregamos nessa região"


def test_cs_5_7_cep_invalido(eco_exp, relogio, ceps):
    # CS-5.7: Dado que o CEP informado tem formato inválido (não tem 8 dígitos,
    # com ou sem hífen), quando o frete é calculado, então aparece uma
    # mensagem pedindo um CEP válido.
    cadastra(eco_exp, relogio, "ECO", cep_ini="00000-000", cep_fim="99999-999")

    with pytest.raises(ErroValidacao) as erro:
        calcular(eco_exp, ceps, "0550-000", 800, CAIXA_PEQUENA, data=AGORA)

    assert erro.value.campo == "cep"
    assert erro.value.mensagem == "Informe um CEP válido."


def test_cs_5_7_so_o_formato_e_validado(eco_exp, relogio, ceps):
    # Decisão "CEP: só o formato é validado" (PRD): um CEP com formato válido
    # não é conferido numa base de CEPs. 15000-000 não está na base de teste.
    cadastra(eco_exp, relogio, "ECO", cep_ini="10000-000", cep_fim="19999-999")

    # Com uma faixa que o cobre, recebe a cotação.
    [cotacao] = calcular(eco_exp, ceps, "15000-000", 800, CAIXA_PEQUENA, data=AGORA).cotacoes
    assert cotacao.modalidade == "ECO"
    assert cotacao.valor_centavos == 1590

    # Sem faixa que o cubra, vale o CS-5.6: "Não entregamos nessa região".
    resultado = calcular(eco_exp, ceps, "35000-000", 800, CAIXA_PEQUENA, data=AGORA)
    assert resultado.cotacoes == ()
    assert resultado.mensagem == NAO_ENTREGAMOS


def test_cs_5_4_vale_a_cadastrada_por_ultimo(eco_exp, relogio, ceps):
    # CS-5.4: Dado que duas faixas vigentes cobrem o mesmo CEP e o mesmo peso
    # na mesma modalidade, quando o frete é calculado, então é usada a faixa
    # cadastrada por último.
    cadastra(eco_exp, relogio, cep_ini="01000-000", cep_fim="09999-999", valor="15,90")
    especifica = cadastra(
        eco_exp, relogio, cep_ini="05000-000", cep_fim="05999-999", valor="12,00"
    )

    [cotacao] = calcular(eco_exp, ceps, "05500-000", 800, CAIXA_PEQUENA, data=AGORA).cotacoes

    assert cotacao.faixa == especifica
    assert cotacao.valor_centavos == 1200


def test_cs_3_5_edicao_nao_muda_qual_vale(eco_exp, relogio, ceps):
    # CS-3.5: Dado que a faixa 01000-000 a 09999-999 até 1 kg foi cadastrada
    # antes da faixa 05000-000 a 05999-999 até 1 kg, quando altero o valor, o
    # prazo ou a vigência da faixa 01000-000 a 09999-999, então, para um CEP
    # entre 05000-000 e 05999-999, continua sendo usada a faixa 05000-000 a 05999-999.
    ampla = cadastra(eco_exp, relogio, cep_ini="01000-000", cep_fim="09999-999")
    especifica = cadastra(
        eco_exp, relogio, cep_ini="05000-000", cep_fim="05999-999", valor="12,00"
    )

    editar(
        eco_exp,
        relogio,
        ampla.faixa_chave,
        {"valor": "9,90", "prazo": "2", "data_inicio": ""},
        autor_id="u2",
    )

    [cotacao] = calcular(eco_exp, ceps, "05500-000", 800, CAIXA_PEQUENA, data=AGORA).cotacoes
    assert cotacao.faixa.faixa_chave == especifica.faixa_chave
    assert cotacao.valor_centavos == 1200

    # Fora do trecho em comum, vale a faixa ampla, já com o valor editado.
    [fora] = calcular(eco_exp, ceps, "02000-000", 800, CAIXA_PEQUENA, data=AGORA).cotacoes
    assert fora.valor_centavos == 990


def test_modalidade_inativa_nao_aparece(repo, relogio, ceps):
    criar_modalidade(repo, "ECO", "Econômico", fator_cubagem=6000, ativa=False)
    cadastra(repo, relogio, "ECO")

    resultado = calcular(repo, ceps, "05500-000", 800, CAIXA_PEQUENA, data=AGORA)

    assert resultado.cotacoes == ()
