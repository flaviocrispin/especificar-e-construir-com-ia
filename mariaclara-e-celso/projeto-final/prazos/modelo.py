import unicodedata
from dataclasses import dataclass
from datetime import datetime


class EntradaInvalida(Exception):
    """Entrada da estudante que não pode ser aceita. A mensagem já é o texto que ela lê."""

    def __init__(self, mensagem: str):
        super().__init__(mensagem)
        self.mensagem = mensagem


@dataclass(frozen=True)
class Entrega:
    id: int
    title: str
    dueAt: datetime  # com fuso UTC−3; entrega sem horário guarda 23:59
    courseName: str
    type: str | None = None
    url: str | None = None
    done: bool = False


def chave_texto(texto: str) -> str:
    """Chave para comparar textos sem diferenciar acentos, caixa e espaços nas pontas."""
    decomposto = unicodedata.normalize("NFKD", texto)
    sem_acento = "".join(c for c in decomposto if unicodedata.category(c) != "Mn")
    return sem_acento.casefold().strip()
