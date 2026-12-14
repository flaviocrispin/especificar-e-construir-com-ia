"""Serve localmente o mesmo handler do motor que roda na Vercel (api/motor/detectar.py).

Uso: MOTOR_SECRET=... npm run motor:local   (porta 8001, ou MOTOR_PORTA)
No app local, aponte MOTOR_URL para http://127.0.0.1:8001/api/motor/detectar.
"""
import os
import sys
from http.server import ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from api.motor.detectar import handler  # noqa: E402

if __name__ == "__main__":
    porta = int(os.environ.get("MOTOR_PORTA", "8001"))
    servidor = ThreadingHTTPServer(("127.0.0.1", porta), handler)
    print(f"motor local em http://127.0.0.1:{porta}/api/motor/detectar", flush=True)
    servidor.serve_forever()
