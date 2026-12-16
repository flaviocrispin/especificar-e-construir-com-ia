"""Requisição e resposta HTTP no formato que os handlers usam."""

import json

TIPO_JSON = "application/json; charset=utf-8"


class Resposta:
    """O que um handler devolve: status, cabeçalhos e corpo em bytes."""

    def __init__(self, status: int, corpo: bytes = b"", cabecalhos: dict | None = None):
        self.status = status
        self.corpo = corpo
        self.cabecalhos = cabecalhos or {}


def resposta_json(status: int, dados) -> Resposta:
    corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
    return Resposta(status, corpo, {"Content-Type": TIPO_JSON})


class Requisicao:
    """Só o que os handlers precisam: caminho, query e cabeçalhos."""

    def __init__(self, caminho: str, query: dict[str, list[str]], cabecalhos):
        self.caminho = caminho
        self.query = query
        self.cabecalhos = cabecalhos

    def parametro(self, nome: str) -> str | None:
        valores = self.query.get(nome)
        return valores[0] if valores else None
