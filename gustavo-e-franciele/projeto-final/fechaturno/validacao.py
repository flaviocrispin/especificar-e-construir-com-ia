"""Conversão e validação dos valores digitados nos formulários."""

import re
from dataclasses import dataclass
from datetime import date, time
from decimal import Decimal

from fechaturno.aplicativos import APLICATIVOS, TAMANHO_MAXIMO_NOME, GanhoApp
from fechaturno.calculos import Perfil
from fechaturno.manutencao import ItemManutencao

# Só dígitos, com sinal de menos opcional e no máximo um separador decimal
# (vírgula ou ponto). Recusa "1.234,56", "NaN", "Infinity" e texto vazio.
_NUMERO = re.compile(r"-?\d+(?:[.,]\d+)?")

# Horário no formato do campo do navegador: "18:30" (aceita "8:05").
_HORARIO = re.compile(r"(\d{1,2}):(\d{2})")

# Data do campo do navegador ("2026-12-11") ou digitada no padrão brasileiro ("11/12/2026").
_DATA_NAVEGADOR = re.compile(r"(\d{4})-(\d{2})-(\d{2})")
_DATA_BRASILEIRA = re.compile(r"(\d{1,2})/(\d{1,2})/(\d{4})")

# Telefone com DDD: 10 dígitos (fixo) ou 11 (celular), depois de tirar ( ) - e espaços.
_TELEFONE = re.compile(r"\d{10,11}")


def para_decimal(texto, campo):
    """Converte "5,89" ou "5.89" em Decimal("5.89").

    Levanta ValueError com o nome do campo quando o texto não é um número.
    O sinal não é checado aqui: quem chama decide se aceita zero ou negativo.
    """
    if texto is None or not _NUMERO.fullmatch(texto.strip()):
        raise ValueError(f"{campo}: informe um número, como 12,50")
    return Decimal(texto.strip().replace(",", "."))


def para_horario(texto, campo):
    """Converte "18:30" em time(18, 30); levanta ValueError citando o campo."""
    encontrado = _HORARIO.fullmatch((texto or "").strip())
    if encontrado:
        hora, minuto = int(encontrado[1]), int(encontrado[2])
        if hora < 24 and minuto < 60:
            return time(hora, minuto)
    raise ValueError(f"{campo}: informe o horário como 18:30")


def para_data(texto, campo):
    """Converte "2026-12-11" ou "11/12/2026" em date(2026, 12, 11); erro cita o campo."""
    texto = (texto or "").strip()
    if encontrado := _DATA_NAVEGADOR.fullmatch(texto):
        ano, mes, dia = encontrado.groups()
    elif encontrado := _DATA_BRASILEIRA.fullmatch(texto):
        dia, mes, ano = encontrado.groups()
    else:
        raise ValueError(f"{campo}: informe uma data, como 11/12/2026")
    try:
        return date(int(ano), int(mes), int(dia))  # recusa 30/02, 31/04 etc.
    except ValueError:
        raise ValueError(f"{campo}: informe uma data, como 11/12/2026") from None


def validar_nome(texto):
    """Nome obrigatório, sem os espaços das pontas (CA1.6)."""
    nome = (texto or "").strip()
    if not nome:
        raise ValueError("Nome: informe seu nome")
    return nome


def para_telefone(texto):
    """Telefone opcional (CA1.7): "(11) 91234-5678" vira "11912345678"; vazio vira "".

    Aceita o código do Brasil na frente, como o preenchimento automático do navegador
    coloca ("+5511985893420"), e guarda só DDD e número. Com "+", só +55.
    (revisão, "O que a IA errou": no N2 o +55 era recusado.)
    """
    digitos = re.sub(r"[\s()\-]", "", texto or "")
    if digitos == "":
        return ""
    if digitos.startswith("+"):
        if not digitos.startswith("+55"):
            raise ValueError("Telefone: informe com DDD, como (11) 91234-5678")
        digitos = digitos[3:]
    elif len(digitos) in (12, 13) and digitos.startswith("55"):
        digitos = digitos[2:]  # 55 + DDD + número; com 10 ou 11 dígitos, 55 é o DDD do RS
    if not _TELEFONE.fullmatch(digitos):
        raise ValueError("Telefone: informe com DDD, como (11) 91234-5678")
    return digitos


def _positivo(texto, campo):
    """Converte e exige um número maior que zero."""
    valor = para_decimal(texto, campo)
    if valor <= 0:
        raise ValueError(f"{campo}: precisa ser maior que zero")
    return valor


def _positivo_opcional(texto, campo):
    """Como _positivo, mas campo em branco vira None."""
    if texto is None or texto.strip() == "":
        return None
    return _positivo(texto, campo)


def validar_combustivel(consumo, preco_combustivel):
    """Tela do combustível (CA2.1, CA2.2, D25): os dois são obrigatórios e maiores que zero."""
    return _positivo(consumo, "Consumo (km/l)"), _positivo(preco_combustivel, "Preço do combustível")


def validar_metas(minimo_km, meta_hora, meta_semana):
    """Tela das metas (CA2.3, CA2.4, CA12.1, D25): todas opcionais; em branco vira None."""
    return (
        _positivo_opcional(minimo_km, "Mínimo por km"),
        _positivo_opcional(meta_hora, "Meta por hora"),
        validar_meta_semana(meta_semana),
    )


def validar_meta_semana(texto):
    """Meta da semana, sobre o líquido (CA12.1, revisão D25): opcional; em branco vira None."""
    return _positivo_opcional(texto, "Meta da semana")


TIPOS_DE_VEICULO = ("moto", "carro")
TAMANHO_MAXIMO_APELIDO = 40


@dataclass(frozen=True)
class Veiculo:
    """Tipo e apelido do veículo (CA2.6). Não entra nos cálculos, só na tela."""

    tipo: str  # "moto" ou "carro"
    apelido: str = ""  # ex.: "Crosser 150"; vazio = sem apelido


def validar_veiculo(tipo, apelido):
    """Tipo obrigatório (moto ou carro); apelido opcional, até 40 caracteres (CA2.6)."""
    tipo = (tipo or "").strip().lower()
    if tipo not in TIPOS_DE_VEICULO:
        raise ValueError("Tipo de veículo: escolha moto ou carro")
    apelido = (apelido or "").strip()
    if len(apelido) > TAMANHO_MAXIMO_APELIDO:
        raise ValueError("Apelido: use até 40 caracteres")
    return Veiculo(tipo=tipo, apelido=apelido)


def validar_perfil(consumo, preco_combustivel, minimo_km, meta_hora):
    """Valida o formulário do perfil (CA2.1 a CA2.4) e devolve um Perfil."""
    return Perfil(
        consumo=_positivo(consumo, "Consumo (km/l)"),
        preco_combustivel=_positivo(preco_combustivel, "Preço do combustível"),
        minimo_km=_positivo_opcional(minimo_km, "Mínimo por km"),
        meta_hora=_positivo_opcional(meta_hora, "Meta por hora"),
    )


def _nao_negativo(texto, campo):
    """Converte e exige um número maior ou igual a zero."""
    valor = para_decimal(texto, campo)
    if valor < 0:
        raise ValueError(f"{campo}: não pode ser negativo")
    return valor


TAMANHO_MAXIMO_MARCA = 40


def validar_item(nome, custo, km_intervalo, marca=""):
    """Valida o formulário de um item de manutenção (CA7.3); a marca é opcional (revisão D20)."""
    nome = (nome or "").strip()
    if not nome:
        raise ValueError("Nome do item: informe o que é trocado, como Óleo e filtro")
    marca = (marca or "").strip()
    if len(marca) > TAMANHO_MAXIMO_MARCA:
        raise ValueError(f"Marca: use até {TAMANHO_MAXIMO_MARCA} caracteres")
    return ItemManutencao(
        nome=nome,
        custo=_nao_negativo(custo, "Custo da troca"),
        km_intervalo=_positivo(km_intervalo, "Km entre trocas"),
        marca=marca,
    )


def validar_ganhos_app(apps, valores, corridas):
    """Linhas "aplicativo, ganho, corridas" do formulário viram GanhoApp (revisão D18).

    Linha sem ganho e sem corridas é ignorada, mesmo com o nome do app: a tela já traz
    os apps do perfil, e quem não rodou num deles deixa a linha assim.
    Corridas em branco valem 0 (não informado).
    Os erros dizem a linha: "Aplicativo 2: escolha o aplicativo".
    """
    ganhos, vistos = [], {}  # nome em minúsculas -> nome como apareceu primeiro
    for numero, (app, valor, qtd) in enumerate(zip(apps, valores, corridas), start=1):
        app, valor, qtd = (app or "").strip(), (valor or "").strip(), (qtd or "").strip()
        if not (valor or qtd):
            continue  # linha em branco ou app do perfil em que a pessoa não rodou hoje
        prefixo = f"Aplicativo {numero}"
        if not app:
            raise ValueError(f"{prefixo}: escolha o aplicativo")
        if len(app) > TAMANHO_MAXIMO_NOME:
            raise ValueError(f"{prefixo}: use até {TAMANHO_MAXIMO_NOME} caracteres no nome")
        if app.lower() in vistos:
            raise ValueError(f"{prefixo}: {vistos[app.lower()]} já está na lista")
        ganho = _nao_negativo(valor, f"{prefixo}: Ganho")
        if qtd and not qtd.isdigit():
            raise ValueError(f"{prefixo}: corridas precisa ser um número inteiro")
        vistos[app.lower()] = app
        ganhos.append(GanhoApp(app, ganho, int(qtd) if qtd else 0))
    return ganhos


def validar_lista_apps(marcados, outro):
    """Aplicativos em que a pessoa trabalha: os marcados da lista e um "Outro" livre."""
    lista = []
    for app in marcados:
        if app not in APLICATIVOS:
            raise ValueError("Aplicativos: escolha da lista ou use o campo Outro")
        if app not in lista:
            lista.append(app)
    outro = (outro or "").strip()
    if len(outro) > TAMANHO_MAXIMO_NOME:
        raise ValueError(f"Aplicativos: use até {TAMANHO_MAXIMO_NOME} caracteres no Outro")
    if outro and outro not in lista:
        lista.append(outro)
    return lista


# Turnos do dia (revisão D19): nome no formulário -> rótulo na tela, na ordem do dia.
PERIODOS = (("manha", "Manhã"), ("almoco", "Almoço"), ("janta", "Janta"), ("madrugada", "Madrugada"))


def validar_periodos(textos):
    """{"manha_inicio": "06:00", "manha_fim": "11:00", ...} vira {"manha": (time, time), ...}.

    O fim pode ser antes do início (a madrugada passa da meia-noite), mas não igual.
    """
    periodos = {}
    for nome, rotulo in PERIODOS:
        inicio = para_horario(textos.get(f"{nome}_inicio", ""), f"{rotulo}, início")
        fim = para_horario(textos.get(f"{nome}_fim", ""), f"{rotulo}, fim")
        if inicio == fim:
            raise ValueError(f"{rotulo}: o fim precisa ser diferente do início")
        periodos[nome] = (inicio, fim)
    return periodos
