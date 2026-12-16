import pytest

from fechaturno.validacao import para_telefone, validar_nome


# CA1.6: nome obrigatório, sem os espaços das pontas
def test_nome_tem_os_espacos_das_pontas_removidos():
    assert validar_nome("  Gustavo Noronha ") == "Gustavo Noronha"


@pytest.mark.parametrize("nome", ["", "   ", None])
def test_nome_em_branco_e_erro(nome):
    with pytest.raises(ValueError) as erro:
        validar_nome(nome)
    assert str(erro.value) == "Nome: informe seu nome"


# CA1.7: telefone opcional, com DDD, guardado só com os dígitos
@pytest.mark.parametrize(
    "texto, esperado",
    [
        ("(11) 91234-5678", "11912345678"),
        ("11912345678", "11912345678"),
        ("11 91234 5678", "11912345678"),
        ("(11) 3456-7890", "1134567890"),
        # Com o código do Brasil, como o preenchimento automático do Chrome coloca
        # (revisão, "O que a IA errou": no N2 o +55 era recusado):
        ("+5511985893420", "11985893420"),
        ("+55 11 91234-5678", "11912345678"),
        ("55 (11) 3456-7890", "1134567890"),
        ("(55) 99123-4567", "55991234567"),  # DDD 55 (RS) sem o código do país fica como está
        ("", ""),
        ("   ", ""),
        (None, ""),
    ],
)
def test_telefone_vira_so_digitos_ou_vazio(texto, esperado):
    assert para_telefone(texto) == esperado


@pytest.mark.parametrize(
    "texto",
    ["91234-5678", "123", "(11) 91234-56789", "+1 202 555 0100", "+55 91234-5678", "onze nove", "11.91234.5678"],
)
def test_telefone_invalido_e_erro(texto):
    with pytest.raises(ValueError) as erro:
        para_telefone(texto)
    assert str(erro.value) == "Telefone: informe com DDD, como (11) 91234-5678"
