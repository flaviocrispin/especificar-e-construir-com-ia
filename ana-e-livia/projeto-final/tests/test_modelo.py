import json
from datetime import datetime

from frete.modelo import Lote, Modalidade, Operacao, Versao
from frete.relogio import FUSO

AGORA = datetime(2026, 12, 10, 9, 0, tzinfo=FUSO)


def test_versao_ida_e_volta_em_dict():
    versao = Versao(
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

    dados = versao.para_dict()

    # O dict é o que vai para o arquivo: precisa virar JSON sem conversão extra,
    # com os campos e formatos do JSON da variação A no plano.
    assert json.loads(json.dumps(dados)) == dados
    assert dados["vigente_desde"] == "2026-12-10T09:00:00-03:00"
    assert dados["operacao"] == "CRIACAO"
    assert dados["lote_id"] is None

    volta = Versao.de_dict(dados)

    assert volta == versao
    assert volta.vigente_desde.tzinfo == FUSO
    assert volta.registrado_em.tzinfo == FUSO


def test_modalidade_e_lote_ida_e_volta_em_dict():
    modalidade = Modalidade(id="ECO", nome="Econômico", fator_cubagem=6000, ativa=True)
    lote = Lote(
        id="l1",
        autor_id="u1",
        modalidade="ECO",
        regra={"tipo": "PERCENTUAL", "quantidade": 1000},
        filtro={"cep_ini": 1000000, "cep_fim": 9999999},
        vigente_desde=AGORA,
        faixas_alteradas=3,
        criado_em=AGORA,
    )

    for objeto in (modalidade, lote):
        dados = objeto.para_dict()
        assert json.loads(json.dumps(dados)) == dados
        assert type(objeto).de_dict(dados) == objeto
