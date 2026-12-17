import unicodedata
from dataclasses import dataclass
from datetime import datetime


class EntradaInvalida(Exception):
    """Entrada da estudante que não pode ser aceita. A mensagem já é o texto que ela lê."""

    def __init__(self, mensagem: str):
        super().__init__(mensagem)
        self.mensagem = mensagem


class ArquivoIlegivel(Exception):
    """O arquivo de entregas existe, mas não pôde ser lido. Ele não é alterado."""

    def __init__(self, caminho):
        super().__init__(f"não foi possível ler o arquivo de entregas: {caminho}")
        self.caminho = caminho


@dataclass(frozen=True)
class Entrega:
    id: int
    title: str
    dueAt: datetime  # com fuso UTC−3; entrega sem horário guarda 23:59
    courseName: str
    type: str | None = None
    url: str | None = None
    done: bool = False


def para_dict(e: Entrega) -> dict:
    """Entrega no formato do arquivo: mesmos nomes de campo e prazo em ISO 8601 com fuso."""
    return {
        "id": e.id,
        "title": e.title,
        "dueAt": e.dueAt.isoformat(),
        "courseName": e.courseName,
        "type": e.type,
        "url": e.url,
        "done": e.done,
    }


def de_dict(d: dict) -> Entrega:
    """Entrega lida do arquivo. Levanta KeyError, TypeError ou ValueError se ela for inválida."""
    if not isinstance(d, dict):
        raise TypeError("a entrega precisa ser um objeto")
    id_ = d["id"]
    if not isinstance(id_, int) or isinstance(id_, bool):  # bool é subclasse de int
        raise TypeError("id precisa ser um número inteiro")
    dueAt = datetime.fromisoformat(_texto(d, "dueAt"))
    if dueAt.tzinfo is None:
        raise ValueError("dueAt precisa ter fuso horário")
    done = d["done"]
    if not isinstance(done, bool):
        raise TypeError("done precisa ser true ou false")
    return Entrega(
        id=id_,
        title=_texto(d, "title"),
        dueAt=dueAt,
        courseName=_texto(d, "courseName"),
        type=_texto_ou_nada(d, "type"),
        url=_texto_ou_nada(d, "url"),
        done=done,
    )


def _texto(d: dict, campo: str) -> str:
    valor = d[campo]
    if not isinstance(valor, str):
        raise TypeError(f"{campo} precisa ser texto")
    return valor


def _texto_ou_nada(d: dict, campo: str) -> str | None:
    """type e url são opcionais no arquivo (compatibilidade com o ufba.app)."""
    valor = d.get(campo)
    if valor is not None and not isinstance(valor, str):
        raise TypeError(f"{campo} precisa ser texto ou null")
    return valor


def chave_texto(texto: str) -> str:
    """Chave para comparar textos sem diferenciar acentos, caixa e espaços nas pontas."""
    decomposto = unicodedata.normalize("NFKD", texto)
    sem_acento = "".join(c for c in decomposto if unicodedata.category(c) != "Mn")
    return sem_acento.casefold().strip()
