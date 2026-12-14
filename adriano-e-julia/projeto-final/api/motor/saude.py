"""Vercel Python Function: /api/motor/saude. Só confirma que a função está no ar; não expõe nada do motor."""
import json
from http.server import BaseHTTPRequestHandler


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        conteudo = json.dumps({"ok": True}).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(conteudo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(conteudo)

    def log_message(self, formato, *args):
        """Silencia o log padrão, que traz o IP do cliente."""
