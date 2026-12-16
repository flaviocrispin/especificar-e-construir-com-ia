"""Servidor HTTP da listagem: http.server da biblioteca padrão e um roteador simples."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

from desapega.web import api
from desapega.web.protocolo import Requisicao, Resposta, resposta_json


def _health(requisicao: Requisicao) -> Resposta:
    return resposta_json(200, {"ok": True})


def criar_servidor(repositorio, host: str = "127.0.0.1", porta: int = 8000) -> ThreadingHTTPServer:
    """Monta o servidor com as rotas. `porta=0` escolhe uma porta livre (testes)."""
    rotas = {
        "/health": _health,
        "/api/vitrine": api.rota_vitrine(repositorio),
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
