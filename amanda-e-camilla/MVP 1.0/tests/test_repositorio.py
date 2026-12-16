from datetime import datetime, timezone
from pathlib import Path

import pytest

from conftest import gravar, registro
from desapega.dados.repositorio_json import ErroDeArmazenamento, RepositorioJSON
from desapega.dominio.catalogo import CATEGORIAS, CONDICOES


# Leitura do arquivo de anúncios

# Caso: leitura de dois anúncios do JSON.
# O primeiro deve conservar os preços em centavos, a data em UTC e a lista de fotos.
def test_lista_anuncios_do_arquivo(arquivo_anuncios):
    """Preço em centavos (int), data com fuso e fotos como lista."""
    anuncios = RepositorioJSON(arquivo_anuncios).listar()

    assert [a.id for a in anuncios] == ["a-0001", "a-0002"]
    primeiro = anuncios[0]
    assert primeiro.preco_centavos == 8900
    assert primeiro.preco_anterior_centavos == 12000
    assert primeiro.publicado_em == datetime(2026, 12, 13, 14, 5, tzinfo=timezone.utc)
    assert primeiro.fotos == ["fotos/a-0001-1.svg"]


# Caso: CS18 (anúncio excluído).
# Depois de apagar um dos dois anúncios do arquivo, a próxima leitura deve trazer só o outro.
def test_cs18_excluido_nao_aparece(arquivo_anuncios):
    """CS18: depois de regravar o arquivo sem o anúncio, ele some na próxima leitura.

    O mesmo objeto do repositório é usado nas duas chamadas: se houvesse cache,
    o anúncio excluído continuaria aparecendo.
    """
    repositorio = RepositorioJSON(arquivo_anuncios)
    assert len(repositorio.listar()) == 2

    gravar(arquivo_anuncios, [registro("a-0002")])

    assert [a.id for a in repositorio.listar()] == ["a-0002"]


# Falhas de armazenamento

def _ausente(caminho):
    pass  # não cria o arquivo


def _json_invalido(caminho):
    caminho.write_text('{"versao": 1, "anuncios": [', encoding="utf-8")


def _sem_titulo(caminho):
    sem_titulo = registro("a-0001")
    del sem_titulo["titulo"]
    gravar(caminho, [registro("a-0002"), sem_titulo])


def _versao_2(caminho):
    gravar(caminho, [registro("a-0001")], versao=2)


# Caso: CS21 (falha na leitura).
# Arquivo ausente, JSON incompleto, anúncio sem título ou versão desconhecida devem gerar erro.
# A mensagem deve ocultar o caminho do arquivo e preservar a causa para diagnóstico.
@pytest.mark.parametrize(
    "preparar",
    [_ausente, _json_invalido, _sem_titulo, _versao_2],
    ids=["arquivo-ausente", "json-invalido", "anuncio-sem-titulo", "versao-2"],
)
def test_cs21_erro_de_armazenamento(tmp_path, preparar):
    """Qualquer falha vira ErroDeArmazenamento, sem lista pela metade.

    A mensagem não pode mostrar o caminho do arquivo (vai parar na tela ou no
    log público). A causa original fica em __cause__ para o log interno.
    """
    caminho = tmp_path / "anuncios.json"
    preparar(caminho)

    with pytest.raises(ErroDeArmazenamento) as erro:
        RepositorioJSON(caminho).listar()

    assert str(tmp_path) not in str(erro.value)
    assert "anuncios.json" not in str(erro.value)
    assert erro.value.__cause__ is not None


# Dados de exemplo

PASTA_DADOS = Path(__file__).resolve().parent.parent / "dados"
SEED = PASTA_DADOS / "anuncios.json"


# Caso: dados da demonstração (CS12, CS13, CS16; INV-03, INV-04, INV-05 e INV-09).
# O arquivo dados/anuncios.json precisa ter os 12 anúncios do protótipo, válidos,
# com os casos que a demonstração mostra e sem dados de contato.
def test_seed_da_demonstracao():
    anuncios = RepositorioJSON(SEED).listar()
    assert len(anuncios) == 12

    # Casos mostrados na demonstração: indisponível, doação e preço que baixou.
    assert any(not a.disponivel for a in anuncios)  # CS16
    assert sum(a.modalidade == "doacao" for a in anuncios) >= 2  # CS12
    assert any(
        a.preco_centavos and a.preco_anterior_centavos
        and a.preco_anterior_centavos > a.preco_centavos
        for a in anuncios
    )  # CS13

    for a in anuncios:
        assert a.titulo.strip(), a.id
        assert 1 <= len(a.fotos) <= 5, a.id  # INV-03
        assert all((PASTA_DADOS / foto).is_file() for foto in a.fotos), a.id
        if a.modalidade == "doacao":  # INV-04
            assert a.preco_centavos is None and a.preco_anterior_centavos is None, a.id
        else:
            assert a.modalidade == "venda" and a.preco_centavos > 0, a.id
        assert a.categoria in CATEGORIAS and a.condicao in CONDICOES, a.id  # INV-05

    # INV-09: os dados de contato não ficam no arquivo de anúncios.
    texto = SEED.read_text(encoding="utf-8")
    assert "@" not in texto
    for chave in ("email", "whatsapp", "cep", "telefone"):
        assert f'"{chave}"' not in texto
