"""Testes da lista de tipos de compra (SPEC-002 T04 a T06)."""
from validador.config import carregar_tipos
from validador.modelos import TipoCompra


def test_carregar_tipos_le_o_tipo_limpeza_do_toml(tmp_path):
    arquivo = tmp_path / "tipos_compra.toml"
    arquivo.write_text(
        '[limpeza]\nnome = "Limpeza"\ncnaes = ["4649-4/08", "8121-4/00"]\n',
        encoding="utf-8",
    )

    assert carregar_tipos(arquivo)["limpeza"] == TipoCompra(
        "limpeza", "Limpeza", frozenset({"4649408", "8121400"})
    )
