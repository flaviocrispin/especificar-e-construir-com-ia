from datetime import datetime

import pytest

from frete.modelo import FaixaDados
from frete.relogio import FUSO
from frete.unidades import FormularioInvalido, validar_faixa

AGORA = datetime(2026, 12, 10, 9, 0, tzinfo=FUSO)


def formulario(**mudancas):
    """Formulário válido do exemplo da spec, com os campos trocados em mudancas."""
    campos = {
        "cep_ini": "01000-000",
        "cep_fim": "09999-999",
        "peso_ini": "0",
        "peso_fim": "1",
        "valor": "15,90",
        "prazo": "3",
        "data_inicio": "",
    }
    campos.update(mudancas)
    return campos


@pytest.mark.parametrize(
    ("mudancas", "campo"),
    [
        ({"cep_ini": "05000-000", "cep_fim": "01000-000"}, "cep_fim"),
        ({"peso_ini": "1", "peso_fim": "1"}, "peso_fim"),
        ({"peso_ini": "2", "peso_fim": "1"}, "peso_fim"),
    ],
    ids=["cep_final_menor", "peso_final_igual", "peso_final_menor"],
)
def test_cs_1_2_intervalo_invalido(mudancas, campo):
    # CS-1.2: Dado que estou cadastrando uma faixa, quando informo um CEP final
    # menor que o CEP inicial, ou um peso final menor ou igual ao peso inicial,
    # então vejo uma mensagem de erro no campo.
    # "E a faixa não é salva" depende do cadastro e fica para a T14.
    with pytest.raises(FormularioInvalido) as erro:
        validar_faixa(formulario(**mudancas), agora=AGORA)

    assert list(erro.value.erros) == [campo]
    assert erro.value.erros[campo]


def test_validar_faixa_junta_erros_por_campo():
    with pytest.raises(FormularioInvalido) as erro:
        validar_faixa(
            formulario(cep_ini="abc", valor="-1", prazo="x", data_inicio="2026-12-01"),
            agora=AGORA,
        )

    assert set(erro.value.erros) == {"cep_ini", "valor", "prazo", "data_inicio"}
    assert all(erro.value.erros.values())


def test_validar_faixa_valida_devolve_inteiros():
    faixa = validar_faixa(formulario(), agora=AGORA)

    assert faixa == FaixaDados(
        cep_ini=1000000,
        cep_fim=9999999,
        peso_ini_g=0,
        peso_fim_g=1000,
        valor_centavos=1590,
        prazo_dias=3,
        vigente_desde=AGORA,
    )
