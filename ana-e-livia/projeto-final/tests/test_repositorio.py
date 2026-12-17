import dataclasses
import json
import os
import subprocess
import sys
from datetime import datetime
from pathlib import Path

import pytest

from frete.modelo import Lote, Modalidade, Operacao, Versao
from frete.relogio import FUSO
from frete.repositorio import EsquemaDesconhecido, Estado, Repositorio

AGORA = datetime(2026, 12, 10, 9, 0, tzinfo=FUSO)


def estado_de_exemplo():
    """Uma modalidade, uma versão e um lote, como no JSON da variação A."""
    return Estado(
        versao_esquema=1,
        proximo_seq=2,
        modalidades=[
            Modalidade(id="ECO", nome="Econômico", fator_cubagem=6000, ativa=True)
        ],
        versoes=[
            Versao(
                seq=1,
                faixa_chave="f1",
                modalidade="ECO",
                cep_ini=1000000,
                cep_fim=9999999,
                peso_ini_g=0,
                peso_fim_g=1000,
                valor_centavos=1590,
                prazo_dias=3,
                vigente_desde=AGORA,
                registrado_em=AGORA,
                prioridade=1,
                excluida=False,
                operacao=Operacao.CRIACAO,
                autor_id="u1",
                lote_id=None,
            )
        ],
        lotes=[
            Lote(
                id="l1",
                autor_id="u1",
                modalidade="ECO",
                regra={"tipo": "PERCENTUAL", "quantidade": 1000},
                filtro=None,
                vigente_desde=AGORA,
                faixas_alteradas=1,
                criado_em=AGORA,
            )
        ],
    )


def test_arquivo_inexistente_vira_estado_vazio(tmp_path):
    caminho = tmp_path / "frete.json"

    estado = Repositorio(caminho).carregar()

    assert estado == Estado(
        versao_esquema=1, proximo_seq=1, modalidades=[], versoes=[], lotes=[]
    )
    # Só ler não cria o arquivo.
    assert not caminho.exists()


def test_salvar_e_carregar(tmp_path):
    caminho = tmp_path / "frete.json"
    estado = estado_de_exemplo()

    Repositorio(caminho).salvar(estado)

    # Outra instância, como outro processo faria, lê o mesmo estado.
    assert Repositorio(caminho).carregar() == estado

    # O arquivo fica legível: UTF-8 com acentos, e indentado com 2 espaços.
    texto = caminho.read_text(encoding="utf-8")
    assert '"Econômico"' in texto
    assert '\n  "versao_esquema": 1' in texto


def test_primeira_escrita_cria_a_pasta_dos_dados(tmp_path):
    caminho = tmp_path / "dados" / "frete.json"
    repo = Repositorio(caminho)

    # Só ler não cria nem a pasta.
    repo.carregar()
    assert not caminho.parent.exists()

    with repo.transacao() as estado:
        estado.modalidades.append(Modalidade("ECO", "Econômico", 6000, True))

    assert repo.carregar().modalidades == [Modalidade("ECO", "Econômico", 6000, True)]


def test_salvar_cria_a_pasta_dos_dados(tmp_path):
    caminho = tmp_path / "dados" / "frete.json"

    Repositorio(caminho).salvar(Estado())

    assert caminho.exists()


def test_versao_de_esquema_desconhecida_falha(tmp_path):
    caminho = tmp_path / "frete.json"
    caminho.write_text(
        json.dumps(
            {
                "versao_esquema": 2,
                "proximo_seq": 1,
                "modalidades": [],
                "versoes": [],
                "lotes": [],
            }
        ),
        encoding="utf-8",
    )

    with pytest.raises(EsquemaDesconhecido):
        Repositorio(caminho).carregar()


def test_falha_na_gravacao_preserva_arquivo(tmp_path, monkeypatch):
    caminho = tmp_path / "frete.json"
    repositorio = Repositorio(caminho)
    repositorio.salvar(estado_de_exemplo())
    original = caminho.read_bytes()

    # Simula uma queda no meio da gravação: a troca do arquivo temporário pelo
    # final não acontece.
    def replace_que_falha(origem, destino):
        raise OSError("falha simulada na troca do arquivo")

    monkeypatch.setattr(os, "replace", replace_que_falha)

    novo = dataclasses.replace(estado_de_exemplo(), proximo_seq=99)
    with pytest.raises(OSError):
        repositorio.salvar(novo)

    # O arquivo final continua exatamente como antes, e nenhum .tmp fica para trás.
    assert caminho.read_bytes() == original
    assert sorted(p.name for p in tmp_path.iterdir()) == ["frete.json"]


def test_transacao_com_erro_nao_grava(tmp_path):
    caminho = tmp_path / "frete.json"
    repositorio = Repositorio(caminho)
    repositorio.salvar(estado_de_exemplo())
    original = caminho.read_bytes()

    with pytest.raises(RuntimeError):
        with repositorio.transacao() as estado:
            estado.proximo_seq = 99
            raise RuntimeError("erro no meio da operação")

    assert caminho.read_bytes() == original


def test_transacao_rele_o_arquivo(tmp_path):
    caminho = tmp_path / "frete.json"
    primeiro, segundo = Repositorio(caminho), Repositorio(caminho)

    with primeiro.transacao() as estado:
        estado.proximo_seq = 5

    with segundo.transacao() as estado:
        assert estado.proximo_seq == 5


OUTRA_ESCRITA = """
import sys
from frete.repositorio import Repositorio

with Repositorio(sys.argv[1]).transacao() as estado:
    estado.proximo_seq = 9
"""


def test_transacao_trava_as_outras_escritas(tmp_path):
    # Outro processo, e não o mecanismo do lock direto, para valer em qualquer
    # sistema: com fcntl (Linux e macOS) ou msvcrt (Windows).
    caminho = tmp_path / "frete.json"
    raiz = Path(__file__).resolve().parent.parent

    with Repositorio(caminho).transacao():
        outro = subprocess.Popen(
            [sys.executable, "-c", OUTRA_ESCRITA, str(caminho)], cwd=raiz
        )
        try:
            # Enquanto a transação está aberta, a outra escrita espera.
            with pytest.raises(subprocess.TimeoutExpired):
                outro.wait(timeout=0.5)
        except BaseException:
            outro.kill()
            raise

    # Fechada a transação, a outra escrita pega o lock e grava.
    assert outro.wait(timeout=10) == 0
    assert Repositorio(caminho).carregar().proximo_seq == 9
