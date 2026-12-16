"""Comando que roda a aplicação: python -m desapega.web"""

from pathlib import Path

from desapega.web.__main__ import opcoes

SEED = Path(__file__).resolve().parent.parent / "dados" / "anuncios.json"


def test_padrao_usa_o_seed_e_considera_a_pessoa_logada():
    """Decisão da dupla (16/12/2026): no MVP, a pessoa é considerada logada.

    O login é de outra spec. Assim, o fluxo completo (vitrine e "Achados") pode
    ser usado e demonstrado.
    """
    o = opcoes([])

    assert o["repositorio"].caminho.resolve() == SEED
    assert o["porta"] == 8000
    assert o["usuario_atual"](None) is not None


def test_sem_login_fecha_os_achados():
    """--sem-login mostra o CS08: ninguém logado, "Achados" fica fechado."""
    o = opcoes(["--sem-login", "--porta", "8123"])

    assert o["porta"] == 8123
    assert o["usuario_atual"](None) is None
