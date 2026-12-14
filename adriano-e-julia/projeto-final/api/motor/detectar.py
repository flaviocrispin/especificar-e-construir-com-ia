"""POST /api/motor/detectar: adaptador HTTP fino do motor (Vercel Python Function).

A lógica fica em `processar`, testável sem rede. O `handler` chama `processar` passando uma função que lê
o corpo, escreve a resposta e imprime uma linha de log em JSON. O corpo só é lido depois de conferidos o
segredo, o método e o Content-Length: quem não tem o segredo não faz a função ler nada.
Códigos de resposta e ordem das checagens: docs/contrato-motor.md.
"""
import hmac
import json
import os
import re
import time
import uuid
from collections import Counter
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler

from motor import analisar
from motor.contrato import VERSAO, escrever_resposta, ler_requisicao

LIMITE_BYTES = 1024 * 1024  # 1 MiB, abaixo dos 4,5 MB da Vercel
_MALFORMADO = -1
_CORRELATION_ID = re.compile(r"[A-Za-z0-9-]{1,64}")


@dataclass
class Resposta:
    status: int
    corpo: dict
    cabecalhos: dict = field(default_factory=dict)
    log: dict = field(default_factory=dict)


def _tamanho(cabecalhos: dict) -> int | None:
    """None se o header não veio; _MALFORMADO se não for um inteiro ASCII de até 10 dígitos."""
    valor = cabecalhos.get("content-length")
    if valor is None:
        return None
    if not re.fullmatch(r"[0-9]{1,10}", valor.strip()):
        return _MALFORMADO
    return int(valor)


def processar(metodo: str, cabecalhos: dict, corpo, segredo_servidor: str | None) -> Resposta:
    """`corpo` são os bytes já lidos ou uma função `ler(tamanho) -> bytes`, chamada só depois das checagens."""
    inicio = time.perf_counter()
    h = {str(k).lower(): str(v) for k, v in cabecalhos.items()}
    recebido_id = h.get("x-correlation-id", "")
    correlation_id = recebido_id if _CORRELATION_ID.fullmatch(recebido_id) else uuid.uuid4().hex
    log = {"evento": "motor.detectar", "correlation_id": correlation_id,
           "versao": None, "n_cotacoes": None, "alertas_por_regra": None}

    def responder(status: int, conteudo: dict) -> Resposta:
        log["status"] = status
        log["duracao_ms"] = int((time.perf_counter() - inicio) * 1000)
        return Resposta(status, conteudo, {"X-Correlation-Id": correlation_id, "Cache-Control": "no-store"}, log)

    try:
        return _validar_e_analisar(metodo, h, corpo, segredo_servidor, responder, log)
    except Exception:  # nunca deixa a requisição sem resposta nem sem log
        return responder(500, {"erro": "erro interno"})


def _validar_e_analisar(metodo, h, corpo, segredo_servidor, responder, log) -> Resposta:
    if not segredo_servidor:
        return responder(500, {"erro": "motor sem segredo configurado"})
    recebido = h.get("x-motor-secret", "")
    if not hmac.compare_digest(recebido.encode(), segredo_servidor.encode()):
        return responder(401, {"erro": "não autorizado"})
    if metodo != "POST":
        return responder(405, {"erro": "use POST"})
    tamanho = _tamanho(h)
    if tamanho is None:
        return responder(411, {"erro": "Content-Length obrigatório"})
    if tamanho == _MALFORMADO:
        return responder(400, {"erro": "Content-Length inválido"})
    if tamanho > LIMITE_BYTES:
        return responder(413, {"erro": f"corpo acima de {LIMITE_BYTES} bytes"})
    if callable(corpo):
        try:
            corpo = corpo(tamanho)
        except (TimeoutError, OSError):
            return responder(408, {"erro": "corpo incompleto"})
        if len(corpo) < tamanho:
            return responder(400, {"erro": "corpo menor que o Content-Length"})
    if len(corpo) > LIMITE_BYTES:
        return responder(413, {"erro": f"corpo acima de {LIMITE_BYTES} bytes"})
    try:
        dados = json.loads(corpo.decode("utf-8"))
    except (ValueError, RecursionError):  # inclui UnicodeDecodeError e JSONDecodeError
        return responder(400, {"erro": "corpo não é um JSON válido"})
    if not isinstance(dados, dict):
        return responder(400, {"erro": "corpo precisa ser um objeto JSON"})
    try:
        cotacoes = ler_requisicao(dados)
        resultado = analisar(cotacoes)
    except ValueError as erro:
        return responder(422, {"erro": str(erro)})

    log["versao"] = VERSAO
    log["n_cotacoes"] = len(cotacoes)
    log["alertas_por_regra"] = dict(Counter(a.regra for a in resultado.alertas))
    return responder(200, escrever_resposta(resultado))


class handler(BaseHTTPRequestHandler):
    timeout = 10  # segundos; um Content-Length maior que o corpo não prende o processo
    def _atender(self):
        cabecalhos = dict(self.headers.items())
        resposta = processar(self.command, cabecalhos, self.rfile.read, os.environ.get("MOTOR_SECRET"))

        conteudo = json.dumps(resposta.corpo, ensure_ascii=False).encode("utf-8")
        self.send_response(resposta.status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(conteudo)))
        for nome, valor in resposta.cabecalhos.items():
            self.send_header(nome, valor)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(conteudo)
        print(json.dumps(resposta.log, ensure_ascii=False), flush=True)

    # Todo método passa pelas mesmas checagens (segredo primeiro), sem cair no 501 em HTML do Python.
    do_POST = do_GET = do_PUT = do_PATCH = do_DELETE = do_HEAD = do_OPTIONS = _atender

    def log_message(self, formato, *args):
        """Silencia o log padrão, que traz o IP do cliente; o log estruturado já é impresso."""
