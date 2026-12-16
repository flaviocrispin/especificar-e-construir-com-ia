"""O "agora" do sistema, injetável para os testes.

Nenhum outro módulo chama datetime.now(): todos recebem um relógio.
"""

from datetime import datetime
from zoneinfo import ZoneInfo

FUSO = ZoneInfo("America/Sao_Paulo")


class Relogio:
    """Relógio de verdade, no fuso de São Paulo."""

    def agora(self):
        return datetime.now(FUSO)


class RelogioFixo:
    """Relógio parado num momento, para testes determinísticos."""

    def __init__(self, momento):
        self._momento = momento

    def agora(self):
        return self._momento
