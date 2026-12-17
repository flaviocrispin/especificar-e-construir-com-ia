import re
from datetime import date, datetime, time, timedelta, timezone

from prazos.modelo import EntradaInvalida

# Horário da Bahia: deslocamento fixo, sem zoneinfo (no Windows exigiria tzdata).
FUSO = timezone(timedelta(hours=-3))

JANELA_DIAS = 7  # Próximos 7 dias: de amanhã até hoje + 7, contando o 7º dia

_FORMATO_AGORA = re.compile(r"(\d{2})/(\d{2})/(\d{4}) (\d{2}):(\d{2})")


def ler_agora(texto: str) -> datetime:
    """Lê a opção --agora ("DD/MM/AAAA HH:MM") como um momento no horário da Bahia."""
    partes = _FORMATO_AGORA.fullmatch(texto)
    try:
        if partes is None:
            raise ValueError(texto)
        dia, mes, ano, hora, minuto = (int(p) for p in partes.groups())
        return datetime(ano, mes, dia, hora, minuto, tzinfo=FUSO)
    except ValueError:  # formato errado ou data/hora que não existe
        raise EntradaInvalida(
            f'Opção --agora: data inválida "{texto}". '
            'Use "DD/MM/AAAA HH:MM", por exemplo "08/12/2026 10:00".'
        ) from None


_FORMATO_DATA = re.compile(r"(\d{2})/(\d{2})(?:/(\d{4}))?")


def ler_data(texto: str, agora: datetime) -> date:
    """Lê "DD/MM/AAAA" ou "DD/MM". Sem ano, vale a próxima vez que a data chegar.

    O ano é escolhido antes de validar a data: "29/02" em 2026 vira 29/02/2027, que não existe.
    """
    partes = _FORMATO_DATA.fullmatch(texto)
    if partes is None:
        raise EntradaInvalida(_data_invalida(texto))
    dia, mes = int(partes.group(1)), int(partes.group(2))

    if partes.group(3) is not None:
        try:
            return date(int(partes.group(3)), mes, dia)
        except ValueError:
            raise EntradaInvalida(_data_invalida(texto)) from None

    hoje = agora.astimezone(FUSO).date()
    ja_passou = (mes, dia) < (hoje.month, hoje.day)  # hoje conta como "não passou"
    ano = hoje.year + 1 if ja_passou else hoje.year
    try:
        return date(ano, mes, dia)
    except ValueError:
        raise EntradaInvalida(
            f'Data inválida: "{texto}" seria {dia:02d}/{mes:02d}/{ano}, que não existe. '
            "Use DD/MM/AAAA ou DD/MM."
        ) from None


def _data_invalida(texto: str) -> str:
    return f'Data inválida: "{texto}". Use DD/MM/AAAA ou DD/MM, por exemplo 12/12/2026.'


_FORMATO_HORARIO = re.compile(r"(\d{2}):(\d{2})")


def ler_horario(texto: str | None) -> time:
    """Lê "HH:MM", de 00:00 a 23:59. Sem horário, a entrega vale até 23:59."""
    if texto is None:
        return time(23, 59)
    partes = _FORMATO_HORARIO.fullmatch(texto)
    try:
        if partes is None:
            raise ValueError(texto)
        return time(int(partes.group(1)), int(partes.group(2)))
    except ValueError:  # formato errado, hora 24 ou minuto 60
        raise EntradaInvalida(
            f'Horário inválido: "{texto}". Use HH:MM, de 00:00 a 23:59, por exemplo 18:00.'
        ) from None
