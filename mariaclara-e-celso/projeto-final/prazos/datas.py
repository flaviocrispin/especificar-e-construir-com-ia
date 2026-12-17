from datetime import timedelta, timezone

# Horário da Bahia: deslocamento fixo, sem zoneinfo (no Windows exigiria tzdata).
FUSO = timezone(timedelta(hours=-3))
