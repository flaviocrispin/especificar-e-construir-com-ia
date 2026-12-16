from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote

import pytest

from conftest import gravar, registro
from desapega.dados.repositorio_json import RepositorioJSON
from desapega.dominio.catalogo import CATEGORIAS
from desapega.dominio.mensagens import CARREGANDO, FALHA, LISTA_VAZIA, TENTAR_NOVAMENTE
from desapega.web.__main__ import opcoes
from desapega.web.sessao import UsuarioAtual


# Servidor HTTP

# Caso: servidor em funcionamento.
# Ao consultar /health, o cliente deve receber o código 200 e a confirmação em JSON.
def test_health_responde_200(subir_servidor, arquivo_anuncios):
    cliente = subir_servidor(RepositorioJSON(arquivo_anuncios))
    resposta = cliente("/health")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "application/json; charset=utf-8"
    assert resposta.json() == {"ok": True}


# Caso: endereço desconhecido.
# Ao pedir /nao-existe, o cliente deve receber 404 e a mensagem “Não encontrado.” em JSON.
def test_rota_desconhecida_404_em_json(subir_servidor, arquivo_anuncios):
    cliente = subir_servidor(RepositorioJSON(arquivo_anuncios))
    resposta = cliente("/nao-existe")

    assert resposta.status == 404
    assert resposta.json() == {"erro": "Não encontrado."}


# API da vitrine

@pytest.fixture
def cliente(subir_servidor, tmp_path):
    """10 produtos de "Casa" (dias 1 a 10 de dezembro) e 1 livro mais antigo."""
    caminho = tmp_path / "anuncios.json"
    casas = [
        registro(f"c{dia:02d}", publicado_em=f"2026-12-{dia:02d}T10:00:00+00:00")
        for dia in range(1, 11)
    ]
    livro = registro("livro", publicado_em="2026-11-20T10:00:00+00:00", categoria="Livros")
    gravar(caminho, casas + [livro])
    return subir_servidor(RepositorioJSON(caminho))


# Caso: INV-10 (vitrine pública).
# Uma visita sem login deve receber os oito produtos mais recentes, do dia 10 ao dia 3.
def test_inv10_vitrine_publica_sem_login(cliente):
    """Sem login: 200 com os 8 mais recentes, do dia 10 ao dia 3."""
    resposta = cliente("/api/vitrine")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "application/json; charset=utf-8"
    ids = [card["id"] for card in resposta.json()["produtos"]]
    assert ids == [f"c{dia:02d}" for dia in range(10, 2, -1)]


# Caso: CS04 (filtrar a vitrine por categoria).
# Mesmo sendo o 11º na lista geral, o livro deve aparecer sozinho ao escolher “Livros”.
def test_cs04_vitrine_por_categoria(cliente):
    """CS04: o livro é o 11º em "Tudo", mas aparece ao escolher "Livros"."""
    resposta = cliente("/api/vitrine?categoria=Livros")

    assert resposta.status == 200
    assert [card["id"] for card in resposta.json()["produtos"]] == ["livro"]


# Caso: categoria com acento no endereço.
# “Eletrônicos” é válida. Como não há eletrônicos no arquivo, a resposta deve ser 200 com lista vazia.
def test_vitrine_aceita_categoria_com_acento(cliente):
    """ "Eletrônicos" chega codificada na URL e precisa ser reconhecida."""
    resposta = cliente("/api/vitrine?categoria=" + quote("Eletrônicos"))

    assert resposta.status == 200
    assert resposta.json()["produtos"] == []


# Caso: categoria fora do catálogo.
# Ao pedir “Carros”, o cliente deve receber 400 e a mensagem “Categoria inválida.”.
def test_vitrine_categoria_invalida_400(cliente):
    resposta = cliente("/api/vitrine?categoria=Carros")

    assert resposta.status == 400
    assert resposta.json() == {"erro": "Categoria inválida."}


# API de Achados

@pytest.fixture
def repositorio(tmp_path):
    """30 disponíveis (1 a 30 de novembro) e 1 indisponível mais recente."""
    caminho = tmp_path / "anuncios.json"
    anuncios = [
        registro(f"n{dia:02d}", publicado_em=f"2026-11-{dia:02d}T10:00:00+00:00")
        for dia in range(1, 31)
    ]
    anuncios.append(registro("oculto", publicado_em="2026-12-01T10:00:00+00:00",
                             disponivel=False))
    gravar(caminho, anuncios)
    return RepositorioJSON(caminho)


# Caso: CS08 (acesso à API de Achados sem login).
# A API deve responder 401 com “Não autorizado.” e manter os produtos fora da resposta.
def test_cs08_achados_sem_login_401(subir_servidor, repositorio):
    """Sem login, a lista completa não sai da API. O padrão do servidor é negar."""
    cliente = subir_servidor(repositorio)  # sem usuario_atual: ninguém está logado
    resposta = cliente("/api/achados")

    assert resposta.status == 401
    assert resposta.json() == {"erro": "Não autorizado."}
    assert "n01" not in resposta.corpo


# Caso: CS07 (acesso à API de Achados com login).
# A resposta deve trazer os 30 disponíveis do mais novo ao mais antigo, pulando o indisponível.
def test_cs07_achados_com_login_200(subir_servidor, repositorio):
    """Com login, os 30 disponíveis, do mais novo ao mais antigo, sem o indisponível."""
    def logado(requisicao):
        return UsuarioAtual(id="u-0001")

    cliente = subir_servidor(repositorio, usuario_atual=logado)
    resposta = cliente("/api/achados")

    assert resposta.status == 200
    ids = [card["id"] for card in resposta.json()["produtos"]]
    assert ids == [f"n{dia:02d}" for dia in range(30, 0, -1)]


# Falhas da API

# Caso: CS21 (o arquivo de anúncios foi apagado).
# Vitrine e Achados devem responder 503 com a mensagem de falha e ocultar os detalhes internos.
@pytest.mark.parametrize("rota", ["/api/vitrine", "/api/achados"])
def test_cs21_falha_503_sem_detalhe_interno(subir_servidor, arquivo_anuncios, rota):
    """Com o arquivo apagado, as duas rotas respondem 503 e não mostram o motivo."""
    cliente = subir_servidor(
        RepositorioJSON(arquivo_anuncios),
        usuario_atual=lambda requisicao: UsuarioAtual(id="u-0001"),
    )
    arquivo_anuncios.unlink()

    resposta = cliente(rota)

    assert resposta.status == 503
    assert resposta.json() == {"erro": FALHA}
    assert FALHA == "Não foi possível carregar os produtos."
    for detalhe in ("Traceback", ".json", str(arquivo_anuncios.parent)):
        assert detalhe not in resposta.corpo


# Privacidade nas respostas da API

CHAVES_PROIBIDAS = {"email", "whatsapp", "cep", "anunciante_id", "descricao"}
VALORES_PLANTADOS = {"vendedora@exemplo.com", "11999990000", "05422-000", "u-0042"}


def _percorrer(dado):
    """Todas as chaves e valores de um JSON, em qualquer profundidade."""
    if isinstance(dado, dict):
        for chave, valor in dado.items():
            yield chave
            yield from _percorrer(valor)
    elif isinstance(dado, list):
        for item in dado:
            yield from _percorrer(item)
    else:
        yield dado


# Caso: INV-09 e CS15 (privacidade na vitrine e em Achados).
# Mesmo com contatos gravados no anúncio, as duas rotas devem devolver o card
# sem expor os campos proibidos nem os valores privados preparados para o teste.
@pytest.mark.parametrize("rota", ["/api/vitrine", "/api/achados"])
def test_inv09_cs15_respostas_sem_dados_privados(subir_servidor, tmp_path, rota):
    caminho = tmp_path / "anuncios.json"
    gravar(caminho, [registro(
        "a-0001",
        anunciante_id="u-0042",
        email="vendedora@exemplo.com",
        whatsapp="11999990000",
        cep="05422-000",
    )])
    cliente = subir_servidor(
        RepositorioJSON(caminho),
        usuario_atual=lambda requisicao: UsuarioAtual(id="u-0001"),
    )

    resposta = cliente(rota)

    assert resposta.status == 200
    assert len(resposta.json()["produtos"]) == 1
    encontrados = set(_percorrer(resposta.json()))
    assert encontrados.isdisjoint(CHAVES_PROIBIDAS)
    assert encontrados.isdisjoint(VALORES_PLANTADOS)


# Páginas e arquivos estáticos

@pytest.fixture
def visitante(subir_servidor, arquivo_anuncios):
    return subir_servidor(RepositorioJSON(arquivo_anuncios))


@pytest.fixture
def logado(subir_servidor, arquivo_anuncios):
    return subir_servidor(
        RepositorioJSON(arquivo_anuncios),
        usuario_atual=lambda requisicao: UsuarioAtual(id="u-0001"),
    )


# Caso: INV-10 (página inicial pública).
# Ao abrir a página inicial sem login, o visitante deve receber o HTML com o código 200.
def test_inv10_pagina_inicial_publica(visitante):
    resposta = visitante("/")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "text/html; charset=utf-8"


# Caso: CS08 (abrir a página Achados sem login).
# O servidor deve devolver 303 e indicar /entrar como destino do redirecionamento.
def test_cs08_pagina_achados_redireciona_sem_login(visitante):
    resposta = visitante("/achados")

    assert resposta.status == 303
    assert resposta.cabecalhos["Location"] == "/entrar"


# Caso: CS07 (abrir a página Achados com login).
# Uma pessoa logada deve receber o HTML de Achados com o código 200.
def test_cs07_pagina_achados_abre_com_login(logado):
    resposta = logado("/achados")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "text/html; charset=utf-8"


# Caso: foto pública de um anúncio.
# Ao pedir a foto de exemplo, o visitante deve receber o código 200 e o tipo de imagem SVG.
def test_foto_do_anuncio_servida(visitante):
    resposta = visitante("/fotos/a-0001-1.svg")

    assert resposta.status == 200
    assert resposta.cabecalhos["Content-Type"] == "image/svg+xml"


# Caso: acesso a arquivos fora das pastas públicas.
# Para cada caminho testado, o servidor deve responder 404 sem expor dados ou código.
@pytest.mark.parametrize(
    "caminho",
    [
        "/estatico/../../dados/anuncios.json",
        "/estatico/..%2F..%2Fdados%2Fanuncios.json",
        "/estatico/%2e%2e/servidor.py",
        "/fotos/../anuncios.json",
        "/fotos/..%5Canuncios.json",
    ],
)
def test_estatico_bloqueia_caminho_com_ponto_ponto(visitante, caminho):
    """Nenhum arquivo fora de estatico/ e de dados/fotos/ pode ser lido."""
    resposta = visitante(caminho)

    assert resposta.status == 404
    assert "anuncios" not in resposta.corpo
    assert "import" not in resposta.corpo


# Estrutura das telas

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


# Caso: CS01, CS23 e CS24 (estrutura da vitrine).
# O HTML deve conter a área de avisos, o título e a lista de produtos.
# Entre os sete botões de categoria, apenas “Tudo” deve começar selecionado.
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


# Caso: CS19, CS20 e CS21 (mensagens da listagem).
# O teste lê o JavaScript e procura os textos de carregamento, lista vazia, falha e nova tentativa.
# Também confere o uso de textContent para inserir texto na página.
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


# Caso: CS09, CS23 e CS24 (estrutura da página Achados).
# O HTML deve conter o título, a área de avisos e a lista no modo “achados”, sem botões de filtro.
def test_cs09_cs24_achados_estrutura():
    """Achados: região de aviso e a lista que o script preenche no modo "achados"."""
    pagina = ler("achados.html")

    assert pagina.com(role="status", aria_live="polite")  # CS23
    assert pagina.com("ul", id="lista", data_modo="achados")
    assert any(h["texto"].strip() == "Tudo o que está disponível" for h in pagina.com("h1"))
    assert pagina.com("script", src="/estatico/listagem.js")
    # Achados não tem filtro de categoria nem ordenação (spec, seção 5; INV-14).
    assert not pagina.com("button")


# Caso: CS06 e CS09 (link para o detalhe do produto).
# O teste procura no JavaScript a condição do modo “achados” e a montagem do link com o ID do produto.
def test_cs06_cs09_so_achados_tem_cards_com_link():
    """O script só cria link para o detalhe no modo "achados" (CS09).

    Na vitrine, o card não é link e não abre nada (CS06).
    """
    script = (ESTATICO / "listagem.js").read_text(encoding="utf-8")

    assert 'modo === "achados"' in script
    assert '"/produto/" + encodeURIComponent(produto.id)' in script


# Inicialização

SEED = Path(__file__).resolve().parent.parent / "dados" / "anuncios.json"


# Caso: inicialização padrão do MVP.
# Sem opções extras, a configuração deve usar os anúncios de exemplo, a porta 8000 e uma pessoa logada.
def test_padrao_usa_o_seed_e_considera_a_pessoa_logada():
    """Decisão da dupla (16/12/2026): no MVP, a pessoa é considerada logada.

    O login é de outra spec. Assim, o fluxo completo (vitrine e "Achados") pode
    ser usado e demonstrado.
    """
    o = opcoes([])

    assert o["repositorio"].caminho.resolve() == SEED
    assert o["porta"] == 8000
    assert o["usuario_atual"](None) is not None


# Caso: CS08 na configuração de demonstração.
# Com --sem-login e --porta 8123, a configuração deve usar essa porta e indicar que ninguém está logado.
def test_sem_login_fecha_os_achados():
    """--sem-login mostra o CS08: ninguém logado, "Achados" fica fechado."""
    o = opcoes(["--sem-login", "--porta", "8123"])

    assert o["porta"] == 8123
    assert o["usuario_atual"](None) is None
