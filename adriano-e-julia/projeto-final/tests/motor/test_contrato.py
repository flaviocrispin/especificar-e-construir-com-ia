"""Conversão entre o JSON do contrato v1 e os modelos do motor (docs/contrato-motor.md)."""
import copy
from datetime import datetime, timezone
from decimal import Decimal

import pytest

from motor import analisar
from motor.contrato import escrever_resposta, ler_requisicao


def _requisicao(**proposta_extra):
    proposta = {"fornecedor_id": "A", "total_centavos": 100000,
                "atualizada_em": "2026-03-01T10:00:00Z", "avaliacao": "4.50"}
    proposta.update(proposta_extra)
    return {"versao": 1, "cotacoes": [
        {"id": "c1", "encerrada_em": "2026-03-02T15:00:00Z", "vencedor_id": None, "propostas": [proposta]}]}


def test_requisicao_valida_vira_modelos():
    [c] = ler_requisicao(_requisicao())
    assert c.id == "c1"
    assert c.encerrada_em == datetime(2026, 3, 2, 15, tzinfo=timezone.utc)
    assert c.vencedor_id is None
    [p] = c.propostas
    assert (p.fornecedor_id, p.total_centavos, p.avaliacao) == ("A", 100000, Decimal("4.50"))


def test_data_com_mais_zero_tambem_e_aceita():
    [c] = ler_requisicao(_requisicao(atualizada_em="2026-03-01T10:00:00+00:00"))
    assert c.propostas[0].atualizada_em == datetime(2026, 3, 1, 10, tzinfo=timezone.utc)


def test_vencedor_id_ausente_equivale_a_nulo():
    dados = _requisicao()
    del dados["cotacoes"][0]["vencedor_id"]
    assert ler_requisicao(dados)[0].vencedor_id is None


def test_avaliacao_nula_e_aceita():
    assert ler_requisicao(_requisicao(avaliacao=None))[0].propostas[0].avaliacao is None


@pytest.mark.parametrize("campo, valor", [
    ("avaliacao", 4.5),            # número JSON passaria por float
    ("avaliacao", "quatro"),
    ("total_centavos", "100000"),
    ("total_centavos", 1000.0),
    ("atualizada_em", "2026-03-01T10:00:00"),  # sem fuso
    ("atualizada_em", "ontem"),
    ("atualizada_em", "2026-03-01T10:00:00+05:00"),   # contrato: só Z ou +00:00
    ("atualizada_em", "20260301T100000Z"),
    ("atualizada_em", "2026-03-01 10:00:00Z"),
    ("avaliacao", "NaN"),
    ("avaliacao", "sNaN"),
    ("avaliacao", "Infinity"),
    ("avaliacao", " 4.5 "),
    ("avaliacao", "4.5_0"),
    ("avaliacao", "\u0664.\u0665"),              # dígitos árabes
    ("total_centavos", 2 ** 63),                   # acima do bigint do banco
    ("total_centavos", True),
    ("fornecedor_id", 7),
    ("fornecedor_id", ""),
])
def test_tipo_errado_e_recusado_com_o_nome_do_campo(campo, valor):
    with pytest.raises(ValueError, match=campo):
        ler_requisicao(_requisicao(**{campo: valor}))


@pytest.mark.parametrize("versao", [2, True, 1.0, "1", "x" * 5000], ids=["2", "true", "1.0", "texto-1", "texto-longo"])
def test_versao_diferente_de_um_e_recusada_sem_repetir_o_valor(versao):
    dados = _requisicao()
    dados["versao"] = versao
    with pytest.raises(ValueError, match="versao") as erro:
        ler_requisicao(dados)
    assert len(str(erro.value)) < 100


def test_id_da_cotacao_precisa_ser_texto():
    dados = _requisicao()
    dados["cotacoes"][0]["id"] = 7
    with pytest.raises(ValueError, match="id"):
        ler_requisicao(dados)


def test_avaliacao_ausente_e_recusada():
    dados = _requisicao()
    del dados["cotacoes"][0]["propostas"][0]["avaliacao"]
    with pytest.raises(ValueError, match="avaliacao"):
        ler_requisicao(dados)


def test_mensagem_traz_o_caminho_uma_vez_so():
    with pytest.raises(ValueError) as erro:
        ler_requisicao(_requisicao(avaliacao="NaN"))
    assert str(erro.value).count("cotacoes[0].propostas[0]") == 1


@pytest.mark.parametrize("caminho", [("versao",), ("cotacoes",), ("cotacoes", 0, "id"),
                                     ("cotacoes", 0, "propostas", 0, "total_centavos")])
def test_campo_obrigatorio_ausente_e_recusado(caminho):
    dados = copy.deepcopy(_requisicao())
    alvo = dados
    for chave in caminho[:-1]:
        alvo = alvo[chave]
    del alvo[caminho[-1]]
    with pytest.raises(ValueError, match=str(caminho[-1])):
        ler_requisicao(dados)


def test_cotacoes_precisa_ser_lista():
    with pytest.raises(ValueError, match="cotacoes"):
        ler_requisicao({"versao": 1, "cotacoes": {}})


def test_erro_dos_modelos_chega_como_value_error():
    dados = _requisicao(total_centavos=0)
    with pytest.raises(ValueError, match="total_centavos"):
        ler_requisicao(dados)


def test_resposta_serializa_vencedores_e_alertas():
    dados = _requisicao()
    dados["cotacoes"][0]["propostas"] = [
        {"fornecedor_id": f, "total_centavos": 5000, "atualizada_em": "2026-03-01T10:00:00Z", "avaliacao": None}
        for f in ("A", "B", "C")]
    resposta = escrever_resposta(analisar(ler_requisicao(dados)))
    assert resposta["versao"] == 1
    assert resposta["vencedores"] == {"c1": "A"}
    [alerta] = resposta["alertas"]
    assert alerta["regra"] == "R3"
    assert alerta["fornecedores"] == ["A", "B", "C"]
    assert alerta["cotacoes"] == ["c1"]
    assert len(alerta["fingerprint"]) == 64
    assert alerta["evidencias"]["cv"] == "0.000000"
