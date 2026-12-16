"""Estrutura das páginas (T18 a T20), lida com html.parser.

Estes testes conferem a PRESENÇA da estrutura acessível, não o comportamento
no navegador. O comportamento é verificado no roteiro manual (tests/roteiro-tela.md).
"""

from html.parser import HTMLParser
from pathlib import Path

from desapega.dominio.catalogo import CATEGORIAS
from desapega.dominio.mensagens import CARREGANDO, FALHA, LISTA_VAZIA, TENTAR_NOVAMENTE

ESTATICO = Path(__file__).resolve().parent.parent / "desapega" / "web" / "estatico"


class Elementos(HTMLParser):
    """Guarda cada tag com seus atributos e o texto que vem logo dentro dela."""

    def __init__(self):
        super().__init__()
        self.elementos = []
        self._abertos = []

    def handle_starttag(self, tag, attrs):
        elemento = {"tag": tag, "attrs": dict(attrs), "texto": ""}
        self.elementos.append(elemento)
        if tag not in {"meta", "link", "img", "br", "input"}:
            self._abertos.append(elemento)

    def handle_endtag(self, tag):
        for i in range(len(self._abertos) - 1, -1, -1):
            if self._abertos[i]["tag"] == tag:
                del self._abertos[i:]
                break

    def handle_data(self, data):
        for elemento in self._abertos:
            elemento["texto"] += data

    def com(self, tag=None, **attrs):
        return [
            e for e in self.elementos
            if (tag is None or e["tag"] == tag)
            and all(e["attrs"].get(k.replace("_", "-")) == v for k, v in attrs.items())
        ]


def ler(nome):
    parser = Elementos()
    parser.feed((ESTATICO / nome).read_text(encoding="utf-8"))
    return parser


def test_cs23_cs24_vitrine_estrutura():
    """Vitrine: região de aviso, 7 botões de categoria com aria-pressed e a lista."""
    pagina = ler("index.html")

    # CS23: os avisos de carregando, vazio e falha são anunciados.
    assert pagina.com(role="status", aria_live="polite")

    # CS01 e CS24: "Tudo" e as 6 categorias, como botões que o teclado aciona.
    botoes = [b for b in pagina.com("button") if "aria-pressed" in b["attrs"]]
    assert [b["texto"].strip() for b in botoes] == ["Tudo", *CATEGORIAS]
    assert botoes[0]["attrs"]["aria-pressed"] == "true"
    assert all(b["attrs"]["aria-pressed"] == "false" for b in botoes[1:])

    # CS01: o título da seção e a lista onde os cards entram.
    assert any(h["texto"].strip() == "Achados da semana" for h in pagina.com("h2"))
    assert pagina.com("ul", id="lista")
    assert pagina.com("script", src="/estatico/listagem.js")


def test_cs19_cs20_cs21_textos_no_script():
    """O script usa os 4 textos exatos da spec e não monta HTML a partir de dados.

    Os cards são montados com textContent: um título como "<img onerror=...>"
    aparece como texto, e não vira HTML (proteção contra injeção).
    """
    script = (ESTATICO / "listagem.js").read_text(encoding="utf-8")

    for texto in (CARREGANDO, LISTA_VAZIA, FALHA, TENTAR_NOVAMENTE):
        assert f'"{texto}"' in script, texto
    assert "innerHTML" not in script
    assert "outerHTML" not in script
    assert "insertAdjacentHTML" not in script
    assert "textContent" in script


def test_cs09_cs24_achados_estrutura():
    """Achados: região de aviso e a lista que o script preenche no modo "achados"."""
    pagina = ler("achados.html")

    assert pagina.com(role="status", aria_live="polite")  # CS23
    assert pagina.com("ul", id="lista", data_modo="achados")
    assert any(h["texto"].strip() == "Tudo o que está disponível" for h in pagina.com("h1"))
    assert pagina.com("script", src="/estatico/listagem.js")
    # Achados não tem filtro de categoria nem ordenação (spec, seção 5; INV-14).
    assert not pagina.com("button")


def test_cs06_cs09_so_achados_tem_cards_com_link():
    """O script só cria link para o detalhe no modo "achados" (CS09).

    Na vitrine, o card não é link e não abre nada (CS06).
    """
    script = (ESTATICO / "listagem.js").read_text(encoding="utf-8")

    assert 'modo === "achados"' in script
    assert '"/produto/" + encodeURIComponent(produto.id)' in script
