"""M7: POST /api/motor/detectar (docs/contrato-motor.md, seção "Respostas do endpoint")."""
import json
import socket
import threading
import time
import urllib.error
import urllib.request
from http.server import HTTPServer
from pathlib import Path

import pytest

from api.motor import detectar
from api.motor.detectar import LIMITE_BYTES, processar

SEGREDO = "segredo-de-teste"
EXEMPLO = json.loads((Path(__file__).parents[1] / "contrato" / "exemplo_v1.json").read_text())


def _chamar(corpo=None, segredo=SEGREDO, cabecalhos=None, segredo_servidor=SEGREDO, metodo="POST"):
    bruto = corpo if isinstance(corpo, bytes) else json.dumps(EXEMPLO["requisicao"] if corpo is None else corpo).encode()
    h = {"Content-Length": str(len(bruto))}
    if segredo is not None:
        h["X-Motor-Secret"] = segredo
    h.update(cabecalhos or {})
    return processar(metodo, h, bruto, segredo_servidor)


def test_exemplo_do_contrato_devolve_a_resposta_esperada():
    r = _chamar()
    assert r.status == 200
    assert r.corpo == EXEMPLO["resposta"]


def test_sem_segredo_configurado_falha_fechado():
    for segredo_servidor in (None, ""):
        r = _chamar(segredo_servidor=segredo_servidor)
        assert r.status == 500
        assert r.corpo == {"erro": "motor sem segredo configurado"}


@pytest.mark.parametrize("segredo", [None, "", "errado", SEGREDO + "x"])
def test_segredo_ausente_ou_errado_da_401(segredo):
    r = _chamar(segredo=segredo)
    assert r.status == 401
    assert r.corpo == {"erro": "não autorizado"}


def test_segredo_e_checado_antes_do_formato():
    assert _chamar(corpo=b"isto nao e json", segredo="errado").status == 401


@pytest.mark.parametrize("metodo, cabecalhos", [
    ("GET", {"Content-Length": "2"}),
    ("POST", {}),                                        # sem Content-Length
    ("POST", {"Content-Length": str(2 * 1024 * 1024)}),  # acima do limite
    ("POST", {"Content-Length": "abc"}),
])
def test_sem_segredo_nada_sobre_o_formato_e_revelado(metodo, cabecalhos):
    r = processar(metodo, {**cabecalhos, "X-Motor-Secret": "errado"}, b"{}", SEGREDO)
    assert r.status == 401


def test_cabecalhos_sao_lidos_sem_diferenciar_maiusculas():
    bruto = json.dumps(EXEMPLO["requisicao"]).encode()
    r = processar("POST", {"content-length": str(len(bruto)), "x-motor-secret": SEGREDO}, bruto, SEGREDO)
    assert r.status == 200


def test_sem_content_length_da_411():
    r = processar("POST", {"X-Motor-Secret": SEGREDO}, b"{}", SEGREDO)
    assert r.status == 411


def test_corpo_acima_do_limite_da_413():
    assert LIMITE_BYTES == 1024 * 1024
    r = processar("POST", {"X-Motor-Secret": SEGREDO, "Content-Length": str(LIMITE_BYTES + 1)}, b"", SEGREDO)
    assert r.status == 413


def test_corpo_exatamente_no_limite_nao_da_413():
    corpo = b" " * LIMITE_BYTES
    r = processar("POST", {"X-Motor-Secret": SEGREDO, "Content-Length": str(LIMITE_BYTES)}, corpo, SEGREDO)
    assert r.status == 400  # passou do tamanho e parou no JSON vazio


def test_corpo_maior_que_o_declarado_tambem_da_413():
    r = processar("POST", {"X-Motor-Secret": SEGREDO, "Content-Length": "2"}, b" " * (LIMITE_BYTES + 1), SEGREDO)
    assert r.status == 413


@pytest.mark.parametrize("valor", ["abc", "-1", "\u00b2", "9" * 5000, "1.5"], ids=["abc", "negativo", "sobrescrito", "5000-digitos", "decimal"])
def test_content_length_malformado_da_400(valor):
    r = processar("POST", {"X-Motor-Secret": SEGREDO, "Content-Length": valor}, b"{}", SEGREDO)
    assert r.status == 400


@pytest.mark.parametrize("corpo", [b"isto nao e json", b"[1, 2]", b"\xff\xfe",
                                   b'{"versao":1,"cotacoes":' + b"[" * 100000],
                         ids=["texto", "lista", "nao-utf8", "aninhado-demais"])
def test_json_invalido_ou_que_nao_e_objeto_da_400(corpo):
    assert _chamar(corpo=corpo).status == 400


def test_versao_errada_da_422():
    r = _chamar(corpo={**EXEMPLO["requisicao"], "versao": 2})
    assert r.status == 422
    assert "versao" in r.corpo["erro"]


def test_dado_recusado_pelos_modelos_da_422():
    requisicao = json.loads(json.dumps(EXEMPLO["requisicao"]))
    requisicao["cotacoes"][0]["propostas"][0]["total_centavos"] = 0
    assert _chamar(corpo=requisicao).status == 422


def test_metodo_diferente_de_post_da_405():
    assert _chamar(metodo="GET").status == 405


def test_log_tem_os_campos_do_design_e_nenhum_preco():
    r = _chamar(cabecalhos={"X-Correlation-Id": "corr-123"})
    assert r.log["evento"] == "motor.detectar"
    assert r.log["correlation_id"] == "corr-123"
    assert r.log["status"] == 200
    assert r.log["versao"] == 1
    assert r.log["n_cotacoes"] == 3
    assert r.log["alertas_por_regra"] == {"R3": 1}
    assert isinstance(r.log["duracao_ms"], int)
    texto = json.dumps(r.log)
    for preco in ("100000", "100200", "50000", "70000", "total_centavos"):
        assert preco not in texto


def test_log_de_erro_422_nao_repete_a_mensagem():
    requisicao = json.loads(json.dumps(EXEMPLO["requisicao"]))
    requisicao["cotacoes"][0]["propostas"][0]["total_centavos"] = -5
    r = _chamar(corpo=requisicao)
    assert r.status == 422
    assert "erro" not in r.log
    assert "total_centavos" not in json.dumps(r.log)


@pytest.mark.parametrize("valor", ["a" * 65, "abc\r\n def", "<script>", ""])
def test_correlation_id_invalido_e_substituido(valor):
    r = _chamar(cabecalhos={"X-Correlation-Id": valor})
    assert r.log["correlation_id"] != valor
    assert len(r.log["correlation_id"]) == 32


def test_erro_inesperado_vira_500_com_log_e_sem_detalhe(monkeypatch):
    def explodir(_):
        raise RuntimeError("detalhe interno com 100000 centavos")
    monkeypatch.setattr(detectar, "analisar", explodir)
    r = _chamar()
    assert r.status == 500
    assert r.corpo == {"erro": "erro interno"}
    assert r.log["status"] == 500
    assert "100000" not in json.dumps(r.log)


def test_correlation_id_e_gerado_quando_nao_vem():
    r = _chamar()
    assert len(r.log["correlation_id"]) >= 32
    assert r.cabecalhos["X-Correlation-Id"] == r.log["correlation_id"]


def test_handler_responde_por_http_de_verdade(monkeypatch, capsys):
    monkeypatch.setenv("MOTOR_SECRET", SEGREDO)
    servidor = HTTPServer(("127.0.0.1", 0), detectar.handler)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{servidor.server_address[1]}/api/motor/detectar"
    try:
        pedido = urllib.request.Request(url, data=json.dumps(EXEMPLO["requisicao"]).encode(), method="POST",
                                        headers={"X-Motor-Secret": SEGREDO, "X-Correlation-Id": "corr-http",
                                                 "Content-Type": "application/json"})
        with urllib.request.urlopen(pedido, timeout=5) as resposta:
            assert resposta.status == 200
            assert resposta.headers["X-Correlation-Id"] == "corr-http"
            assert json.loads(resposta.read()) == EXEMPLO["resposta"]

        sem_segredo = urllib.request.Request(url, data=b"{}", method="POST")
        with pytest.raises(urllib.error.HTTPError) as erro:
            urllib.request.urlopen(sem_segredo, timeout=5)
        assert erro.value.code == 401
    finally:
        servidor.shutdown()
        servidor.server_close()
    linhas = [json.loads(l) for l in capsys.readouterr().out.splitlines() if l.strip()]
    assert [l["status"] for l in linhas] == [200, 401]


def _servidor(monkeypatch):
    monkeypatch.setenv("MOTOR_SECRET", SEGREDO)
    servidor = HTTPServer(("127.0.0.1", 0), detectar.handler)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return servidor


def _bruto(porta, texto: bytes, fechar_envio=True) -> bytes:
    with socket.create_connection(("127.0.0.1", porta), timeout=1) as s:
        s.sendall(texto)
        if fechar_envio:
            s.shutdown(socket.SHUT_WR)
        return s.recv(4096)


def test_handler_nao_le_o_corpo_acima_do_limite(monkeypatch):
    # Declara 2 MB, não manda corpo e mantém a conexão aberta:
    # se o handler tentasse ler, ficaria esperando e o recv estouraria o timeout de 1 s
    servidor = _servidor(monkeypatch)
    try:
        inicio = time.monotonic()
        resposta = _bruto(servidor.server_address[1],
                          b"POST /api/motor/detectar HTTP/1.1\r\nHost: x\r\n"
                          b"X-Motor-Secret: " + SEGREDO.encode() + b"\r\nContent-Length: 2000000\r\n\r\n",
                          fechar_envio=False)
        assert resposta.startswith(b"HTTP/1.0 413")
        assert time.monotonic() - inicio < 1
    finally:
        servidor.shutdown()
        servidor.server_close()


@pytest.mark.parametrize("valor", [b"\xb2", b"9" * 5000], ids=["sobrescrito", "5000-digitos"])
def test_handler_responde_a_content_length_hostil_sem_segredo(monkeypatch, valor):
    servidor = _servidor(monkeypatch)
    try:
        resposta = _bruto(servidor.server_address[1],
                          b"POST /api/motor/detectar HTTP/1.1\r\nHost: x\r\nContent-Length: " + valor + b"\r\n\r\n")
        assert resposta.startswith(b"HTTP/1.0 401")
    finally:
        servidor.shutdown()
        servidor.server_close()


def test_handler_tem_timeout_de_leitura():
    assert detectar.handler.timeout == 10

