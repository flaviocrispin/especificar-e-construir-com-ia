from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class Entrega:
    id: int
    title: str
    dueAt: datetime  # com fuso UTC−3; entrega sem horário guarda 23:59
    courseName: str
    type: str | None = None
    url: str | None = None
    done: bool = False
