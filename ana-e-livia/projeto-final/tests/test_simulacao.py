from ajudantes import AGORA, cadastra, dia

from frete.cadastro import editar
from frete.calculo import NAO_ENTREGAMOS, calcular, simular

# 30 × 35 × 20 cm no fator 6000: peso cubado de 3,5 kg.
CAIXA_GRANDE = (30, 35, 20)
CAIXA_PEQUENA = (1, 1, 1)


def test_cs_4_1_mostra_faixa_e_peso_considerado(eco_exp, relogio, ceps):
    # CS-4.1: Dado que informo um CEP, um peso real e as dimensões na simulação,
    # quando simulo, então vejo, para cada modalidade, o valor, o prazo e a
    # faixa usada no cálculo, e vejo o peso considerado (real ou cubado).
    cadastra(eco_exp, relogio, "ECO", peso_fim="5", valor="25,00", prazo="5")
    cadastra(eco_exp, relogio, "EXP", peso_fim="5", valor="45,00", prazo="2")

    resultado = simular(eco_exp, ceps, "05500-000", 2000, CAIXA_GRANDE, data=AGORA)

    assert resultado.mensagem is None
    assert [
        (d.cotacao.nome, d.cotacao.valor_centavos, d.cotacao.prazo_dias, d.faixa_texto)
        for d in resultado.detalhes
    ] == [
        ("Econômico", 2500, 5, "01000-000 a 09999-999 · até 5 kg"),
        ("Expresso", 4500, 2, "01000-000 a 09999-999 · até 5 kg"),
    ]
    detalhe = resultado.detalhes[0]
    assert detalhe.cotacao.peso_considerado_g == 3500
    assert detalhe.origem_peso == "cubado"
    assert detalhe.peso_texto == "3,5 kg (cubado)"


def test_peso_real_quando_maior(eco_exp, relogio, ceps):
    cadastra(eco_exp, relogio, peso_fim="5")

    [detalhe] = simular(eco_exp, ceps, "05500-000", 800, CAIXA_PEQUENA, data=AGORA).detalhes

    assert detalhe.origem_peso == "real"
    assert detalhe.peso_texto == "0,8 kg (real)"


def test_cs_4_2_simulacao_em_data_futura(eco_exp, relogio, ceps):
    # CS-4.2: Dado que existe uma alteração agendada para uma data futura,
    # quando simulo informando essa data, então vejo os valores dessa data.
    faixa = cadastra(eco_exp, relogio, valor="15,90")
    editar(
        eco_exp,
        relogio,
        faixa.faixa_chave,
        {"valor": "18,00", "prazo": "3", "data_inicio": "2027-01-01"},
        autor_id="u2",
    )

    hoje = simular(eco_exp, ceps, "05500-000", 800, CAIXA_PEQUENA, data=AGORA)
    na_data = simular(eco_exp, ceps, "05500-000", 800, CAIXA_PEQUENA, data=dia("2027-01-01"))

    assert [d.cotacao.valor_centavos for d in hoje.detalhes] == [1590]
    assert [d.cotacao.valor_centavos for d in na_data.detalhes] == [1800]


def test_cs_4_3_simulacao_igual_ao_calculo(eco_exp, relogio, ceps):
    # CS-4.3: Dado um CEP, um peso, dimensões e uma data, quando simulo e quando
    # um pedido com esses dados tem o frete calculado nessa data, então o valor,
    # o prazo e a faixa usada são os mesmos nos dois casos.
    cadastra(eco_exp, relogio, "ECO", cep_ini="01000-000", cep_fim="09999-999", peso_fim="5")
    cadastra(eco_exp, relogio, "ECO", cep_ini="05000-000", cep_fim="05999-999", peso_fim="5")
    cadastra(eco_exp, relogio, "EXP", peso_fim="5", valor="45,00")

    pedido = calcular(eco_exp, ceps, "05500-000", 2000, CAIXA_GRANDE, data=AGORA)
    simulacao = simular(eco_exp, ceps, "05500-000", 2000, CAIXA_GRANDE, data=AGORA)

    assert [d.cotacao for d in simulacao.detalhes] == list(pedido.cotacoes)


def test_cs_4_4_nao_entregamos(eco_exp, relogio, ceps):
    # CS-4.4: Dado que nenhuma modalidade cobre o CEP e o peso simulados, quando
    # simulo, então vejo a mensagem "Não entregamos nessa região".
    cadastra(eco_exp, relogio)  # só até 1 kg

    resultado = simular(eco_exp, ceps, "05500-000", 5000, CAIXA_PEQUENA, data=AGORA)

    assert resultado.detalhes == ()
    assert resultado.mensagem == NAO_ENTREGAMOS
