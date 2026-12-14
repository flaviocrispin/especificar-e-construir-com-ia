"""Regressões da varredura de bugs de 2026-12-14 no endpoint e no contrato do motor."""
import json
import socket
import threading
import time
from http.server import HTTPServer

import pytest

from api.motor.detectar import handler
from motor.contrato import ler_requisicao

SEGREDO = "segredo-de-teste"


@pytest.fixture
def servidor(monkeypatch):
    monkeypatch.setenv("MOTOR_SECRET", SEGREDO)
    srv = HTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield srv.server_port
    srv.shutdown()
    srv.server_close()


def _bruto(porta, requisicao: bytes, espera=5.0) -> str:
    with socket.create_connection(("127.0.0.1", porta), timeout=espera) as s:
        s.sendall(requisicao)
        s.shutdown(socket.SHUT_WR) if b"Content-Length: 100" not in requisicao else None
        partes = []
        while True:
            pedaco = s.recv(65536)
            if not pedaco:
                break
            partes.append(pedaco)
            if b"\r\n\r\n" in b"".join(partes) and b"}" in pedaco:
                break
        return b"".join(partes).decode("utf-8", "replace")


def test_sem_segredo_responde_401_sem_esperar_o_corpo(servidor):
    """Content-Length mentiroso e sem segredo: 401 na hora, sem ler o corpo (antes travava 10 s sem resposta)."""
    inicio = time.monotonic()
    resposta = _bruto(servidor, b"POST /api/motor/detectar HTTP/1.1\r\nHost: x\r\nContent-Length: 100\r\n\r\n{}")
    assert resposta.startswith("HTTP/1.0 401") or resposta.startswith("HTTP/1.1 401")
    assert time.monotonic() - inicio < 2


@pytest.mark.parametrize("metodo", ["HEAD", "OPTIONS"])
def test_metodos_sem_handler_tambem_passam_pela_checagem_do_segredo(servidor, metodo):
    resposta = _bruto(servidor, f"{metodo} /api/motor/detectar HTTP/1.1\r\nHost: x\r\n\r\n".encode())
    assert " 401 " in resposta.split("\r\n")[0]
    assert "application/json" in resposta


def test_resposta_do_detectar_nao_e_cacheavel(servidor):
    resposta = _bruto(servidor, b"POST /api/motor/detectar HTTP/1.1\r\nHost: x\r\nContent-Length: 2\r\n\r\n{}")
    assert "Cache-Control: no-store" in resposta


def test_hora_24_e_recusada():
    req = {"versao": 1, "cotacoes": [{
        "id": "c1", "encerrada_em": "2026-01-01T24:00:00Z", "vencedor_id": None, "propostas": [],
    }]}
    with pytest.raises(ValueError, match="encerrada_em"):
        ler_requisicao(req)
