"""0.2: /api/motor/saude responde {"ok": true} sem segredo, para conferir o deploy da Python Function."""
import json
import threading
import urllib.request
from http.server import HTTPServer

from api.motor.saude import handler


def test_saude_responde_ok_sem_segredo():
    servidor = HTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=servidor.handle_request, daemon=True).start()
    with urllib.request.urlopen(f"http://127.0.0.1:{servidor.server_port}/api/motor/saude", timeout=5) as r:
        assert r.status == 200
        assert r.headers["Content-Type"].startswith("application/json")
        assert json.loads(r.read()) == {"ok": True}
    servidor.server_close()
