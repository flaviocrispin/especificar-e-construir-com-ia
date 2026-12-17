"""Testes da lista de tipos de compra (SPEC-002 T04 a T06)."""
import pytest

from validador.config import ErroConfiguracao, carregar_tipos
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


@pytest.mark.parametrize("cnae", ["4761-0/03", "4761003"])
def test_cnae_com_ou_sem_pontuacao_vira_o_mesmo_cnae(tmp_path, cnae):
    arquivo = tmp_path / "tipos_compra.toml"
    arquivo.write_text(
        f'[material_escritorio]\nnome = "Material de escritório"\ncnaes = ["{cnae}"]\n',
        encoding="utf-8",
    )

    assert carregar_tipos(arquivo)["material_escritorio"].cnaes == frozenset({"4761003"})


def test_arquivo_inexistente_informa_o_nome_do_arquivo(tmp_path):
    arquivo = tmp_path / "nao_existe.toml"

    with pytest.raises(ErroConfiguracao) as erro:
        carregar_tipos(arquivo)

    assert "nao_existe.toml" in str(erro.value)


def test_caminho_que_e_pasta_lanca_erro_configuracao(tmp_path):
    with pytest.raises(ErroConfiguracao):
        carregar_tipos(tmp_path)


def test_toml_mal_formatado_informa_a_linha(tmp_path):
    arquivo = tmp_path / "tipos_compra.toml"
    arquivo.write_text(
        '[limpeza]\nnome = "Limpeza"\ncnaes = [4761-0/03]\n',
        encoding="utf-8",
    )

    with pytest.raises(ErroConfiguracao) as erro:
        carregar_tipos(arquivo)

    assert "line 3" in str(erro.value)


@pytest.mark.parametrize(
    "conteudo",
    [
        '[limpeza]\ncnaes = ["4649-4/08"]\n',  # sem nome
        '[limpeza]\nnome = "Limpeza"\n',  # sem cnaes
        '[limpeza]\nnome = "Limpeza"\ncnaes = ["4761-0"]\n',  # CNAE sem 7 dígitos
    ],
    ids=["sem_nome", "sem_cnaes", "cnae_sem_7_digitos"],
)
def test_tipo_com_problema_lanca_erro_configuracao(tmp_path, conteudo):
    arquivo = tmp_path / "tipos_compra.toml"
    arquivo.write_text(conteudo, encoding="utf-8")

    with pytest.raises(ErroConfiguracao):
        carregar_tipos(arquivo)


def test_tipo_que_nao_e_tabela_informa_o_problema(tmp_path):
    arquivo = tmp_path / "tipos_compra.toml"
    arquivo.write_text('limpeza = "texto"\n', encoding="utf-8")

    with pytest.raises(ErroConfiguracao) as erro:
        carregar_tipos(arquivo)

    assert "não é uma tabela" in str(erro.value)


def test_cnaes_que_nao_e_lista_informa_o_problema(tmp_path):
    arquivo = tmp_path / "tipos_compra.toml"
    arquivo.write_text('[limpeza]\nnome = "Limpeza"\ncnaes = "4649-4/08"\n', encoding="utf-8")

    with pytest.raises(ErroConfiguracao) as erro:
        carregar_tipos(arquivo)

    assert "não é uma lista" in str(erro.value)


def test_cnae_sem_aspas_pede_as_aspas(tmp_path):
    arquivo = tmp_path / "tipos_compra.toml"
    arquivo.write_text('[limpeza]\nnome = "Limpeza"\ncnaes = [4761003]\n', encoding="utf-8")

    with pytest.raises(ErroConfiguracao) as erro:
        carregar_tipos(arquivo)

    assert "precisa estar entre aspas" in str(erro.value)
