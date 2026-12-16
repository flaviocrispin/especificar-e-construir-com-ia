"""O arquivo de anúncios de teste usado na demonstração (T11).

Os dados são os do protótipo do MVP 1.0 (Achados.dc.html). Só dados de teste:
nenhum e-mail ou telefone (Constituição, princípio 4).
"""

import json
from pathlib import Path

from desapega.dados.repositorio_json import RepositorioJSON
from desapega.dominio.catalogo import CATEGORIAS, CONDICOES

PASTA_DADOS = Path(__file__).resolve().parent.parent / "dados"
SEED = PASTA_DADOS / "anuncios.json"


def test_seed_carrega():
    """O repositório lê o seed sem erro: 12 anúncios, como no protótipo."""
    assert len(RepositorioJSON(SEED).listar()) == 12


def test_seed_cobre_os_casos():
    """A demonstração precisa mostrar os casos da spec: CS16, CS12 e CS13."""
    anuncios = RepositorioJSON(SEED).listar()
    indisponiveis = [a for a in anuncios if not a.disponivel]
    doacoes = [a for a in anuncios if a.modalidade == "doacao"]
    baixaram = [
        a for a in anuncios
        if a.preco_anterior_centavos is not None
        and a.preco_centavos is not None
        and a.preco_anterior_centavos > a.preco_centavos
    ]
    assert len(indisponiveis) >= 1
    assert len(doacoes) >= 2
    assert len(baixaram) >= 1


def test_inv03_inv04_inv05_seed_valido():
    """Cada anúncio respeita as invariantes do cadastro.

    - INV-03: de 1 a 5 fotos, e cada foto existe em dados/.
    - INV-04: doação sem preço; venda com preço maior que zero.
    - INV-05: categoria e condição das listas do PRD.
    """
    for a in RepositorioJSON(SEED).listar():
        assert 1 <= len(a.fotos) <= 5, a.id
        for foto in a.fotos:
            assert (PASTA_DADOS / foto).is_file(), foto
        if a.modalidade == "doacao":
            assert a.preco_centavos is None and a.preco_anterior_centavos is None, a.id
        else:
            assert a.modalidade == "venda", a.id
            assert a.preco_centavos > 0, a.id
        assert a.categoria in CATEGORIAS, a.id
        assert a.condicao in CONDICOES, a.id
        assert a.titulo.strip(), a.id


def test_inv09_seed_sem_dados_de_contato():
    """Os dados de contato não ficam no arquivo de anúncios (plano, seção 1.1)."""
    texto = SEED.read_text(encoding="utf-8")
    for chave in ("email", "whatsapp", "cep", "telefone"):
        assert f'"{chave}"' not in texto
    assert "@" not in texto
