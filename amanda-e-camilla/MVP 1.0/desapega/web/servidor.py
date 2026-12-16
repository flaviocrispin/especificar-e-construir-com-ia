"""Servidor HTTP da listagem: http.server da biblioteca padrão e um roteador simples."""

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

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


def _health(requisicao: Requisicao) -> Resposta:
    return resposta_json(200, {"ok": True})


def criar_servidor(repositorio, host: str = "127.0.0.1", porta: int = 8000) -> ThreadingHTTPServer:
    """Monta o servidor com as rotas. `porta=0` escolhe uma porta livre (testes)."""
    rotas = {
        "/health": _health,
    }

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            partes = urlsplit(self.path)
            requisicao = Requisicao(partes.path, parse_qs(partes.query), self.headers)
            handler = rotas.get(partes.path)
            if handler is None:
                resposta = resposta_json(404, {"erro": "Não encontrado."})
            else:
                resposta = handler(requisicao)
            self._enviar(resposta)

        def _enviar(self, resposta: Resposta):
            self.send_response(resposta.status)
            for nome, valor in resposta.cabecalhos.items():
                self.send_header(nome, valor)
            self.send_header("Content-Length", str(len(resposta.corpo)))
            self.end_headers()
            self.wfile.write(resposta.corpo)

    return ThreadingHTTPServer((host, porta), Handler)
