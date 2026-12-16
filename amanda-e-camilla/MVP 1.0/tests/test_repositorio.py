"""Leitura do arquivo de anúncios (T09). O repositório não guarda cache."""

from datetime import datetime, timezone

from conftest import gravar, registro
from desapega.dados.repositorio_json import RepositorioJSON


def test_lista_anuncios_do_arquivo(arquivo_anuncios):
    """Preço em centavos (int), data com fuso e fotos como lista."""
    anuncios = RepositorioJSON(arquivo_anuncios).listar()

    assert [a.id for a in anuncios] == ["a-0001", "a-0002"]
    primeiro = anuncios[0]
    assert primeiro.preco_centavos == 8900
    assert primeiro.preco_anterior_centavos == 12000
    assert primeiro.publicado_em == datetime(2026, 12, 13, 14, 5, tzinfo=timezone.utc)
    assert primeiro.fotos == ["fotos/a-0001-1.svg"]


def test_cs18_excluido_nao_aparece(arquivo_anuncios):
    """CS18: depois de regravar o arquivo sem o anúncio, ele some na próxima leitura.

    O mesmo objeto do repositório é usado nas duas chamadas: se houvesse cache,
    o anúncio excluído continuaria aparecendo.
    """
    repositorio = RepositorioJSON(arquivo_anuncios)
    assert len(repositorio.listar()) == 2

    gravar(arquivo_anuncios, [registro("a-0002")])

    assert [a.id for a in repositorio.listar()] == ["a-0002"]
