import re
from datetime import datetime, timedelta, timezone

from prazos.modelo import EntradaInvalida

# Horário da Bahia: deslocamento fixo, sem zoneinfo (no Windows exigiria tzdata).
FUSO = timezone(timedelta(hours=-3))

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
