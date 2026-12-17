"""Casos de borda decididos pelas autoras nas revisões das tarefas T03 a T07.

Não vêm de um critério da spec: registram escolhas feitas durante a
implementação, para que uma mudança nelas apareça como teste quebrado.
"""

import pytest
from ajudantes import AGORA, formulario

from frete.unidades import (
    ErroValidacao,
    FormularioInvalido,
    fmt_valor,
    ler_data_inicio,
    ler_peso_kg,
    ler_prazo,
    ler_valor,
    validar_faixa,
)


def invalido(ler, texto):
    with pytest.raises(ErroValidacao):
        ler(texto, campo="campo")


# T03 · Peso: ponto e vírgula são separadores decimais; zero é aceito.


def test_peso_ponto_e_decimal_e_zero_e_aceito():
    assert ler_peso_kg("1.000", campo="peso_fim") == 1000  # 1 kg, não mil
    assert ler_peso_kg("0", campo="peso_ini") == 0
    invalido(ler_peso_kg, "1 kg")  # a unidade já está no campo


# T04 · Valor: formato brasileiro, com ponto de milhar e até 2 casas.


@pytest.mark.parametrize(
    ("texto", "centavos"),
    [("1.234,56", 123456), ("15,9", 1590), ("0", 0), ("R$15,90", 1590)],
)
def test_valor_formato_brasileiro(texto, centavos):
    assert ler_valor(texto, campo="valor") == centavos


@pytest.mark.parametrize("texto", ["15,901", "1,234", "15.90"])
def test_valor_recusado(texto):
    # 15,901: fração de centavo. 1,234: 3 casas. 15.90: o ponto só separa milhar.
    invalido(ler_valor, texto)


def test_prazo_zero_aceito_e_fracionado_recusado():
    assert ler_prazo("0", campo="prazo") == 0
    invalido(ler_prazo, "2,5")


# T05 · Formatação de valor negativo, usada na prévia do reajuste.


def test_valor_negativo_formatado():
    assert fmt_valor(-150) == "-R$ 1,50"


# T06 · Data de início: hoje vale a partir de agora; só AAAA-MM-DD.


def test_data_de_hoje_vale_a_partir_de_agora():
    assert ler_data_inicio("2026-12-10", agora=AGORA, campo="data_inicio") == AGORA


@pytest.mark.parametrize("texto", ["01/01/2027", "20270101", "2027-02-30"])
def test_data_em_outro_formato_ou_inexistente_recusada(texto):
    with pytest.raises(ErroValidacao):
        ler_data_inicio(texto, agora=AGORA, campo="data_inicio")


# T07 · Formulário: faixa de um CEP só; sem erro em cascata.


def test_faixa_de_um_cep_so_e_aceita():
    faixa = validar_faixa(formulario(cep_ini="01000-000", cep_fim="01000-000"), agora=AGORA)

    assert faixa.cep_ini == faixa.cep_fim == 1000000


@pytest.mark.parametrize(
    ("mudancas", "campo"),
    [
        ({"cep_ini": "abc", "cep_fim": "00001-000"}, "cep_ini"),
        ({"peso_ini": "x", "peso_fim": "0,5"}, "peso_ini"),
    ],
)
def test_formato_invalido_nao_gera_erro_em_cascata(mudancas, campo):
    with pytest.raises(FormularioInvalido) as erro:
        validar_faixa(formulario(**mudancas), agora=AGORA)

    assert list(erro.value.erros) == [campo]
