import json
from datetime import datetime
from pathlib import Path

import pytest

from prazos.armazenamento import CAMINHO_PADRAO, ler
from prazos.datas import FUSO
from prazos.modelo import ArquivoIlegivel, Entrega, para_dict

LISTA_3 = Entrega(
    id=3,
    title="Lista 3",
    dueAt=datetime(2026, 12, 12, 23, 59, tzinfo=FUSO),
    courseName="Cálculo II",
)
RELATORIO = Entrega(
    id=5,
    title="Relatório 2",
    dueAt=datetime(2026, 12, 5, 23, 59, tzinfo=FUSO),
    courseName="Física I",
    done=True,
)


def _arquivo_valido(entregas):
    conteudo = {"versao": 1, "entregas": [para_dict(e) for e in entregas]}
    return json.dumps(conteudo, ensure_ascii=False).encode("utf-8")


def test_caminho_padrao_fica_na_raiz_do_projeto():
    raiz = Path(__file__).resolve().parent.parent  # tests/ -> projeto-final/

    assert CAMINHO_PADRAO == raiz / "prazos.json"


def test_arquivo_inexistente_e_uma_lista_vazia(tmp_path):
    caminho = tmp_path / "prazos.json"

    assert ler(caminho) == []
    assert not caminho.exists()  # ler nunca cria o arquivo


def test_arquivo_valido_devolve_as_entregas(tmp_path):
    caminho = tmp_path / "prazos.json"
    caminho.write_bytes(_arquivo_valido([LISTA_3, RELATORIO]))

    assert ler(caminho) == [LISTA_3, RELATORIO]


def test_arquivo_com_bom_do_windows_e_lido(tmp_path):
    # O Bloco de Notas e o PowerShell 5.1 podem gravar UTF-8 com BOM.
    caminho = tmp_path / "prazos.json"
    caminho.write_bytes(b"\xef\xbb\xbf" + _arquivo_valido([LISTA_3]))

    assert ler(caminho) == [LISTA_3]


@pytest.mark.parametrize(
    "conteudo",
    [
        pytest.param(b'{"versao": 1, "entregas": [', id="json_quebrado"),
        pytest.param(b"\xff\xfe\x00", id="nao_e_utf8"),
        pytest.param(b'{"versao": 2, "entregas": []}', id="versao_desconhecida"),
        pytest.param(b'{"versao": 1}', id="sem_entregas"),
        pytest.param(b"[]", id="nao_e_objeto"),
        pytest.param(b'{"versao": 1, "entregas": {}}', id="entregas_nao_e_lista"),
        pytest.param(b'{"versao": 1, "entregas": [{"id": "x"}]}', id="entrega_invalida"),
    ],
)
def test_ca35_arquivo_ilegivel_levanta_erro_com_o_caminho_e_nao_muda_o_arquivo(
    tmp_path, conteudo
):
    caminho = tmp_path / "prazos.json"
    caminho.write_bytes(conteudo)

    with pytest.raises(ArquivoIlegivel) as erro:
        ler(caminho)

    assert erro.value.caminho == caminho
    assert caminho.read_bytes() == conteudo


def test_ca35_caminho_que_e_uma_pasta_levanta_arquivo_ilegivel(tmp_path):
    with pytest.raises(ArquivoIlegivel) as erro:
        ler(tmp_path)

    assert erro.value.caminho == tmp_path
