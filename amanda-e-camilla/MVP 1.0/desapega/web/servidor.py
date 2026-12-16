"""Servidor HTTP da listagem: http.server da biblioteca padrão e um roteador simples."""

import logging
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

from desapega.dados.repositorio_json import ErroDeArmazenamento
from desapega.dominio.mensagens import FALHA
from desapega.web import api
from desapega.web.protocolo import Requisicao, Resposta, resposta_json
from desapega.web.sessao import ninguem_logado


log = logging.getLogger("desapega.web")


def _health(requisicao: Requisicao) -> Resposta:
    return resposta_json(200, {"ok": True})


def criar_servidor(
    repositorio,
    usuario_atual=ninguem_logado,
    host: str = "127.0.0.1",
    porta: int = 8000,
) -> ThreadingHTTPServer:
    """Monta o servidor com as rotas. `porta=0` escolhe uma porta livre (testes).

    `usuario_atual(requisicao)` vem de fora, sem variável global: nos testes,
    uma função falsa faz o papel de quem fez login.
    """
    rotas = {
        "/health": _health,
        "/api/vitrine": api.rota_vitrine(repositorio),
        "/api/achados": api.rota_achados(repositorio, usuario_atual),
    }

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            partes = urlsplit(self.path)
            requisicao = Requisicao(partes.path, parse_qs(partes.query), self.headers)
            handler = rotas.get(partes.path)
            if handler is None:
                resposta = resposta_json(404, {"erro": "Não encontrado."})
            else:
                resposta = self._executar(handler, requisicao)
            self._enviar(resposta)

        def _executar(self, handler, requisicao: Requisicao) -> Resposta:
            """Erros viram respostas genéricas. O detalhe vai só para o log (stderr)."""
            try:
                return handler(requisicao)
            except ErroDeArmazenamento:
                log.exception("Falha ao ler os anúncios em %s", requisicao.caminho)
                return resposta_json(503, {"erro": FALHA})
            except Exception:
                log.exception("Erro inesperado em %s", requisicao.caminho)
                return resposta_json(500, {"erro": "Erro interno."})

        def _enviar(self, resposta: Resposta):
            self.send_response(resposta.status)
            for nome, valor in resposta.cabecalhos.items():
                self.send_header(nome, valor)
            self.send_header("Content-Length", str(len(resposta.corpo)))
            self.end_headers()
            self.wfile.write(resposta.corpo)

    return ThreadingHTTPServer((host, porta), Handler)
