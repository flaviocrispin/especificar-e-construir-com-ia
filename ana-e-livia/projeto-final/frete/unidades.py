"""Leitura e validação dos valores digitados no formulário."""

import re
from datetime import date, datetime, time

from frete.modelo import FaixaDados
from frete.relogio import FUSO


class ErroValidacao(ValueError):
    """Valor inválido em um campo do formulário."""

    def __init__(self, campo, mensagem):
        super().__init__(f"{campo}: {mensagem}")
        self.campo = campo
        self.mensagem = mensagem


class FormularioInvalido(ValueError):
    """Um ou mais campos do formulário inválidos, com a mensagem de cada um."""

    def __init__(self, erros):
        super().__init__(", ".join(f"{c}: {m}" for c, m in erros.items()))
        self.erros = erros


_CEP = re.compile(r"[0-9]{5}-?[0-9]{3}")


def ler_cep(texto, campo):
    """Lê um CEP como 01000-000 ou 01000000 e devolve um inteiro de 8 dígitos."""
    texto = texto.strip()
    if not _CEP.fullmatch(texto):
        raise ErroValidacao(campo, "Informe um CEP com 8 dígitos, como 01000-000.")
    return int(texto.replace("-", ""))


# Parte inteira e até 3 casas decimais, com vírgula ou ponto como separador.
_PESO = re.compile(r"([0-9]+)(?:[.,]([0-9]{1,3}))?")


def ler_peso_kg(texto, campo):
    """Lê um peso em kg, como 0,8 ou 1.000, e devolve um inteiro em gramas."""
    casou = _PESO.fullmatch(texto.strip())
    if not casou:
        raise ErroValidacao(
            campo, "Informe o peso em kg, com até 3 casas decimais, como 0,8."
        )
    inteiro, decimais = casou.groups()
    return int(inteiro) * 1000 + int((decimais or "").ljust(3, "0"))


# Reais como se escrevem no Brasil: ponto de milhar opcional (1.234), vírgula
# decimal e até 2 casas. O "R$" na frente é opcional.
_VALOR = re.compile(r"(?:R\$\s*)?([0-9]{1,3}(?:\.[0-9]{3})+|[0-9]+)(?:,([0-9]{1,2}))?")


def ler_valor(texto, campo):
    """Lê um valor em reais, como R$ 15,90 ou 1.234,56, e devolve centavos."""
    casou = _VALOR.fullmatch(texto.strip())
    if not casou:
        raise ErroValidacao(
            campo, "Informe um valor em reais, sem sinal de menos, como 15,90."
        )
    reais, centavos = casou.groups()
    return int(reais.replace(".", "")) * 100 + int((centavos or "").ljust(2, "0"))


_PRAZO = re.compile(r"[0-9]+")


def ler_prazo(texto, campo):
    """Lê um prazo em dias úteis inteiros, como 3."""
    texto = texto.strip()
    if not _PRAZO.fullmatch(texto):
        raise ErroValidacao(
            campo, "Informe o prazo em dias úteis, com um número inteiro, como 3."
        )
    return int(texto)


_DATA = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")


def ler_data_inicio(texto, agora, campo):
    """Lê a data de início da vigência, no formato AAAA-MM-DD.

    Sem data, ou com a data de hoje, vale a partir de agora. Uma data futura
    vale a partir das 00:00 desse dia, no fuso de São Paulo. Uma data no
    passado é recusada.
    """
    texto = texto.strip()
    if not texto:
        return agora

    try:
        if not _DATA.fullmatch(texto):
            raise ValueError
        dia = date.fromisoformat(texto)
    except ValueError:
        raise ErroValidacao(
            campo, "Informe uma data válida, no formato AAAA-MM-DD."
        ) from None

    hoje = agora.astimezone(FUSO).date()
    if dia < hoje:
        raise ErroValidacao(campo, "A data de início não pode estar no passado.")
    if dia == hoje:
        return agora
    return datetime.combine(dia, time(0, 0), tzinfo=FUSO)


_LEITORES = [
    ("cep_ini", ler_cep),
    ("cep_fim", ler_cep),
    ("peso_ini", ler_peso_kg),
    ("peso_fim", ler_peso_kg),
    ("valor", ler_valor),
    ("prazo", ler_prazo),
]


def _ler_campos(formulario, leitores, agora):
    """Lê cada campo com o seu leitor e a data de início, sem parar no primeiro erro."""
    lidos, erros = {}, {}

    for campo, ler in leitores:
        try:
            lidos[campo] = ler(formulario.get(campo, ""), campo=campo)
        except ErroValidacao as erro:
            erros[campo] = erro.mensagem
    try:
        lidos["data_inicio"] = ler_data_inicio(
            formulario.get("data_inicio", ""), agora=agora, campo="data_inicio"
        )
    except ErroValidacao as erro:
        erros["data_inicio"] = erro.mensagem

    return lidos, erros


def validar_edicao(formulario, agora):
    """Lê e valida a edição de uma faixa: só valor, prazo e data de início.

    Os limites de CEP e de peso não mudam numa edição. Devolve
    (valor_centavos, prazo_dias, vigente_desde) ou levanta FormularioInvalido.
    """
    lidos, erros = _ler_campos(
        formulario, [("valor", ler_valor), ("prazo", ler_prazo)], agora
    )
    if erros:
        raise FormularioInvalido(erros)
    return lidos["valor"], lidos["prazo"], lidos["data_inicio"]


def validar_faixa(formulario, agora):
    """Lê e valida o formulário de faixa.

    Devolve um FaixaDados. Se algum campo estiver errado, levanta
    FormularioInvalido com todos os erros de uma vez, por campo.
    """
    lidos, erros = _ler_campos(formulario, _LEITORES, agora)

    # Só compara os limites quando os dois foram lidos: um formato inválido
    # já tem a sua mensagem, e uma segunda seria sem sentido.
    if "cep_ini" in lidos and "cep_fim" in lidos and lidos["cep_fim"] < lidos["cep_ini"]:
        erros["cep_fim"] = "O CEP final não pode ser menor que o CEP inicial."
    if (
        "peso_ini" in lidos
        and "peso_fim" in lidos
        and lidos["peso_fim"] <= lidos["peso_ini"]
    ):
        erros["peso_fim"] = "O peso final precisa ser maior que o peso inicial."

    if erros:
        raise FormularioInvalido(erros)

    return FaixaDados(
        cep_ini=lidos["cep_ini"],
        cep_fim=lidos["cep_fim"],
        peso_ini_g=lidos["peso_ini"],
        peso_fim_g=lidos["peso_fim"],
        valor_centavos=lidos["valor"],
        prazo_dias=lidos["prazo"],
        vigente_desde=lidos["data_inicio"],
    )


def fmt_cep(cep):
    """1000000 -> "01000-000"."""
    digitos = f"{cep:08d}"
    return f"{digitos[:5]}-{digitos[5:]}"


def fmt_valor(centavos):
    """1590 -> "R$ 15,90"; 123456 -> "R$ 1.234,56"."""
    sinal = "-" if centavos < 0 else ""
    reais, resto = divmod(abs(centavos), 100)
    milhar = f"{reais:,}".replace(",", ".")
    return f"{sinal}R$ {milhar},{resto:02d}"


def _kg(gramas):
    """1000 -> "1"; 800 -> "0,8"; 1250 -> "1,25". Sem a unidade."""
    kg, resto = divmod(gramas, 1000)
    if resto == 0:
        return str(kg)
    return f"{kg},{resto:03d}".rstrip("0")


def fmt_peso(gramas):
    """1000 -> "1 kg"; 800 -> "0,8 kg"."""
    return f"{_kg(gramas)} kg"


def fmt_faixa(cep_ini, cep_fim, peso_ini_g, peso_fim_g):
    """Texto de uma faixa para avisos e etiquetas, como no protótipo.

    "01000-000 a 09999-999 · até 1 kg" quando o peso começa em zero;
    "01000-000 a 09999-999 · 1 a 2 kg" nos outros casos.
    """
    if peso_ini_g == 0:
        peso = f"até {fmt_peso(peso_fim_g)}"
    else:
        peso = f"{_kg(peso_ini_g)} a {fmt_peso(peso_fim_g)}"
    return f"{fmt_cep(cep_ini)} a {fmt_cep(cep_fim)} · {peso}"
