"""D27 (CA1.10, S6.1): no computador, menu e conteúdo juntos no centro da tela.

O CSS é a única fonte do layout, então o teste lê a regra de computador
(`@media (min-width: 900px)`) do estilo.css. No celular nada muda: as regras
fora dessa media query não são tocadas.
"""
import re
from pathlib import Path

CSS = (Path(__file__).resolve().parents[1] / "fechaturno" / "static" / "estilo.css").read_text(encoding="utf-8")


def _blocos_de_computador():
    """Devolve o texto de cada bloco `@media (min-width: 900px) { ... }`."""
    blocos = []
    for inicio in [m.end() for m in re.finditer(r"@media \(min-width: 900px\)\s*\{", CSS)]:
        nivel, i = 1, inicio
        while nivel:
            nivel += {"{": 1, "}": -1}.get(CSS[i], 0)
            i += 1
        blocos.append(CSS[inicio:i - 1])
    return blocos


def _regra(seletor):
    for bloco in _blocos_de_computador():
        achou = re.search(re.escape(seletor) + r"\s*\{([^}]*)\}", bloco)
        if achou:
            return achou.group(1)
    raise AssertionError(f"sem regra para {seletor!r} no computador")


def test_menu_e_conteudo_ficam_entre_duas_sobras_iguais():
    grade = _regra("body.com-abas")
    colunas = re.search(r"grid-template-columns:\s*([^;]+);", grade).group(1).strip()
    # sobra à esquerda, menu, conteúdo, sobra à direita: as duas sobras são 1fr, então iguais
    assert colunas == "1fr 240px minmax(0, 760px) 1fr"
    assert '". abas conteudo ."' in grade.replace("'", '"')


def test_conteudo_nao_fica_mais_colado_a_esquerda():
    main = _regra("body.com-abas main")
    assert "margin: 0;" not in main
    assert "max-width: 760px" in main or "760px" in _regra("body.com-abas")


def test_topo_alinha_a_marca_com_o_bloco_central():
    topo = _regra("body.com-abas .topo")
    assert "padding-inline" in topo and "1000px" in topo


def test_celular_continua_igual():
    # Fora da regra de computador, o main segue com 560 px no centro (o layout do celular).
    antes_das_medias = CSS.split("@media")[0]
    assert re.search(r"main \{\s*max-width: 560px;\s*margin: 0 auto;", antes_das_medias)


def test_salvar_e_remover_da_peca_lado_a_lado_e_centralizados():
    # D27: na tela da peça, os dois formulários ficam dentro de um bloco só...
    tela = (Path(__file__).resolve().parents[1] / "fechaturno" / "templates" / "manutencao_item.html").read_text(encoding="utf-8")
    bloco = tela[tela.index('class="acoes-peca"'):]
    assert bloco.index('class="formulario"') < bloco.index("Salvar") < bloco.index("Remover este item")
    # ...e, no computador, viram uma grade: o cartão na linha toda e os botões no meio, lado a lado.
    grade = _regra(".acoes-peca")
    assert "display: grid" in grade
    assert "grid-template-columns: 1fr auto auto 1fr" in grade
    assert "display: contents" in _regra(".acoes-peca > .formulario")
    assert "grid-column: 2" in _regra(".acoes-peca .barra-acao")
    assert "grid-column: 3" in _regra(".acoes-peca > .acoes.gerenciar")


def test_salvar_e_remover_no_celular_continuam_como_antes():
    # Fora da regra de computador não existe nenhuma regra de .acoes-peca.
    fora = re.sub(r"@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}", "", CSS)
    assert ".acoes-peca" not in fora
