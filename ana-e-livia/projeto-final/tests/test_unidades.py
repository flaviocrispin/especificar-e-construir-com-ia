import pytest

from frete.unidades import (
    ErroValidacao,
    fmt_cep,
    fmt_faixa,
    fmt_peso,
    fmt_valor,
    ler_cep,
    ler_peso_kg,
    ler_prazo,
    ler_valor,
)


@pytest.mark.parametrize(
    "texto",
    [
        "0100-000",  # só 7 dígitos
        "01000-00a",  # letra no lugar de dígito
        "010000000",  # 9 dígitos
    ],
)
def test_cs_1_3_cep_formato_invalido(texto):
    # CS-1.3: Dado que estou cadastrando uma faixa, quando informo um CEP com
    # formato inválido, então vejo uma mensagem de erro no campo.
    # "E a faixa não é salva" depende do cadastro e fica para a T14.
    with pytest.raises(ErroValidacao) as erro:
        ler_cep(texto, campo="cep_ini")

    assert erro.value.campo == "cep_ini"
    assert erro.value.mensagem


@pytest.mark.parametrize("texto", ["01000-000", "01000000"])
def test_ler_cep_aceita_com_e_sem_hifen(texto):
    assert ler_cep(texto, campo="cep_ini") == 1000000


@pytest.mark.parametrize(
    ("texto", "gramas"),
    [
        ("1", 1000),
        ("1,0", 1000),
        ("1.000", 1000),  # ponto como separador decimal: 1 kg, não mil
        ("0,8", 800),
    ],
)
def test_ler_peso_converte_para_gramas(texto, gramas):
    assert ler_peso_kg(texto, campo="peso_fim") == gramas


@pytest.mark.parametrize(
    "texto",
    [
        "",  # vazio
        "-1",  # negativo
        "abc",  # letras
        "1,2345",  # mais de 3 casas decimais
    ],
)
def test_ler_peso_rejeita_invalido(texto):
    with pytest.raises(ErroValidacao) as erro:
        ler_peso_kg(texto, campo="peso_fim")

    assert erro.value.campo == "peso_fim"
    assert erro.value.mensagem


@pytest.mark.parametrize(
    ("ler", "texto", "campo"),
    [
        (ler_valor, "-1,00", "valor"),
        (ler_prazo, "-1", "prazo"),
    ],
)
def test_cs_1_3_valor_ou_prazo_negativo(ler, texto, campo):
    # CS-1.3: Dado que estou cadastrando uma faixa, quando informo um valor ou
    # prazo negativo, então vejo uma mensagem de erro no campo.
    # "E a faixa não é salva" depende do cadastro e fica para a T14.
    with pytest.raises(ErroValidacao) as erro:
        ler(texto, campo=campo)

    assert erro.value.campo == campo
    assert erro.value.mensagem


@pytest.mark.parametrize(
    ("texto", "centavos"),
    [
        ("R$ 15,90", 1590),
        ("15,90", 1590),
        ("15", 1500),
    ],
)
def test_ler_valor_em_centavos(texto, centavos):
    assert ler_valor(texto, campo="valor") == centavos


def test_ler_prazo_em_dias_uteis():
    assert ler_prazo("3", campo="prazo") == 3


def test_formatacao():
    # Os textos seguem os exemplos da spec, usados nos avisos e nas etiquetas.
    assert fmt_cep(1000000) == "01000-000"

    assert fmt_valor(1590) == "R$ 15,90"
    assert fmt_valor(123456) == "R$ 1.234,56"

    assert fmt_peso(1000) == "1 kg"
    assert fmt_peso(800) == "0,8 kg"

    # Faixa de peso que começa em zero: "até"; senão, "de ... a", como no protótipo.
    assert (
        fmt_faixa(cep_ini=1000000, cep_fim=9999999, peso_ini_g=0, peso_fim_g=1000)
        == "01000-000 a 09999-999 · até 1 kg"
    )
    assert (
        fmt_faixa(cep_ini=1000000, cep_fim=9999999, peso_ini_g=1000, peso_fim_g=2000)
        == "01000-000 a 09999-999 · 1 a 2 kg"
    )
