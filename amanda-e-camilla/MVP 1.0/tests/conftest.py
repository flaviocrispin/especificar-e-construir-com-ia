"""Fixtures compartilhadas pelos testes de arquivo, API e tela."""

import json

import pytest


def registro(id, publicado_em="2026-12-13T14:05:00+00:00", **mudancas):
    """Um anúncio no formato do arquivo JSON (plano, seção 1.1)."""
    dados = {
        "id": id,
        "titulo": f"Produto {id}",
        "descricao": "Descrição de teste",
        "categoria": "Casa",
        "condicao": "Seminovo",
        "modalidade": "venda",
        "preco_centavos": 8900,
        "preco_anterior_centavos": None,
        "local": "Pinheiros, SP",
        "fotos": [f"fotos/{id}-1.svg"],
        "disponivel": True,
        "publicado_em": publicado_em,
        "anunciante_id": "u-0001",
    }
    dados.update(mudancas)
    return dados


def gravar(caminho, anuncios, versao=1):
    """Grava o arquivo inteiro, como faria a funcionalidade de edição."""
    conteudo = {"versao": versao, "anuncios": anuncios}
    caminho.write_text(json.dumps(conteudo, ensure_ascii=False), encoding="utf-8")


@pytest.fixture
def arquivo_anuncios(tmp_path):
    """Caminho de um anuncios.json temporário, já com dois anúncios."""
    caminho = tmp_path / "anuncios.json"
    gravar(
        caminho,
        [
            registro("a-0001", publicado_em="2026-12-13T14:05:00+00:00",
                     preco_anterior_centavos=12000),
            registro("a-0002", publicado_em="2026-12-14T09:00:00+00:00"),
        ],
    )
    return caminho


# ---------------------------------------------------------------------------
# Servidor HTTP (T12 em diante)
# ---------------------------------------------------------------------------

class Resposta:
    """Resposta HTTP já lida: status, cabeçalhos e corpo em texto."""

    def __init__(self, status, cabecalhos, corpo):
        self.status = status
        self.cabecalhos = cabecalhos
        self.corpo = corpo

    def json(self):
        return json.loads(self.corpo)


@pytest.fixture
def subir_servidor():
    """Sobe o servidor numa porta livre, numa thread, e o derruba no fim do teste.

    Uso: `cliente = subir_servidor(repositorio, usuario_atual=...)`, e depois
    `cliente("/health")`. O cliente não segue redirecionamentos.
    """
    import http.client
    import threading

    from desapega.web.servidor import criar_servidor

    ligados = []

    def subir(repositorio, **opcoes):
        servidor = criar_servidor(repositorio, porta=0, **opcoes)
        threading.Thread(target=servidor.serve_forever, args=(0.05,), daemon=True).start()
        ligados.append(servidor)
        host, porta = servidor.server_address[:2]

        def cliente(caminho):
            conexao = http.client.HTTPConnection(host, porta, timeout=5)
            try:
                conexao.request("GET", caminho)
                r = conexao.getresponse()
                return Resposta(r.status, dict(r.getheaders()), r.read().decode("utf-8"))
            finally:
                conexao.close()

        return cliente

    yield subir

    for servidor in ligados:
        servidor.shutdown()
        servidor.server_close()
