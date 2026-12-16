"""Comando que roda a aplicação: python -m desapega.web"""

from pathlib import Path

from desapega.web.__main__ import opcoes

SEED = Path(__file__).resolve().parent.parent / "dados" / "anuncios.json"


def test_padrao_usa_o_seed_e_ninguem_logado():
    o = opcoes([])

    assert o["repositorio"].caminho.resolve() == SEED
    assert o["porta"] == 8000
    assert o["usuario_atual"](None) is None  # CS08: sem login, Achados fica fechado


def test_demo_logado_simula_um_usuario():
    """[SUPOSIÇÃO - VALIDAR] Só para a demonstração, até existir a spec de login."""
    o = opcoes(["--demo-logado", "--porta", "8123"])

    assert o["porta"] == 8123
    assert o["usuario_atual"](None) is not None
