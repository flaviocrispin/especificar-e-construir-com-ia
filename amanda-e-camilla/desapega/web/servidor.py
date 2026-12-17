"""Servidor HTTP da listagem: http.server da biblioteca padrão e um roteador simples."""

import logging
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from desapega.dados.repositorio_json import ErroDeArmazenamento
from desapega.dominio.mensagens import FALHA
from desapega.web import api
from desapega.web.arquivos import nao_encontrado, servir_arquivo
from desapega.web.protocolo import Requisicao, Resposta, resposta_json
from desapega.web.sessao import ninguem_logado


log = logging.getLogger("desapega.web")

PASTA_ESTATICO = Path(__file__).resolve().parent / "estatico"
PASTA_FOTOS = Path(__file__).resolve().parents[2] / "dados" / "fotos"
# Única cópia dos tokens: a do design system do protótipo (feedback da Aula 04).
PASTA_DS = Path(__file__).resolve().parents[2] / "prototipo" / "artefatos" / "ds" / "desapegaai"


def _health(requisicao: Requisicao) -> Resposta:
    return resposta_json(200, {"ok": True})


def _tokens(requisicao: Requisicao) -> Resposta:
    """GET /estatico/tokens.css — servido do protótipo, sem cópia no app."""
    return servir_arquivo(PASTA_DS, "tokens.css")


def _pagina_achados(usuario_atual):
    """GET /achados — sem login, redireciona para o login (CS02)."""

    def handler(requisicao: Requisicao) -> Resposta:
        if usuario_atual(requisicao) is None:
            return Resposta(303, cabecalhos={"Location": "/entrar"})
        return servir_arquivo(PASTA_ESTATICO, "achados.html")

    return handler


def _pagina_inicial(usuario_atual):
    """GET / — "Achados" é a página principal; sem login, vai para o login (CS02)."""

    def handler(requisicao: Requisicao) -> Resposta:
        destino = "/achados" if usuario_atual(requisicao) is not None else "/entrar"
        return Resposta(303, cabecalhos={"Location": destino})

    return handler


def criar_servidor(
    repositorio,
    usuario_atual=ninguem_logado,
    host: str = "127.0.0.1",
    porta: int = 8000,
    pasta_fotos: Path = PASTA_FOTOS,
) -> ThreadingHTTPServer:
    """Monta o servidor com as rotas. `porta=0` escolhe uma porta livre (testes).

    `usuario_atual(requisicao)` vem de fora, sem variável global: nos testes,
    uma função falsa faz o papel de quem fez login.
    """
    rotas = {
        "/health": _health,
        "/api/achados": api.rota_achados(repositorio, usuario_atual),
        "/": _pagina_inicial(usuario_atual),
        "/achados": _pagina_achados(usuario_atual),
        "/estatico/tokens.css": _tokens,
    }
    prefixos = {
        "/estatico/": PASTA_ESTATICO,
        "/fotos/": pasta_fotos,
    }

    def encontrar(caminho: str):
        if caminho in rotas:
            return rotas[caminho]
        for prefixo, pasta in prefixos.items():
            if caminho.startswith(prefixo):
                relativo = caminho[len(prefixo):]
                return lambda requisicao: servir_arquivo(pasta, relativo)
        return None

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            partes = urlsplit(self.path)
            requisicao = Requisicao(partes.path, parse_qs(partes.query), self.headers)
            handler = encontrar(partes.path)
            if handler is None:
                resposta = nao_encontrado()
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
