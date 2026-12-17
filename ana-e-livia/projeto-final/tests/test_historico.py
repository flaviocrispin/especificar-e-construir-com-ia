from datetime import datetime

from ajudantes import AGORA, cadastra, dia, formulario

from frete.cadastro import cadastrar, editar
from frete.historico import EntradaFaixa, EntradaLote, listar
from frete.modelo import Operacao
from frete.reajuste import Regra, TipoRegra, aplicar, previsualizar
from frete.relogio import FUSO, RelogioFixo


def as_(hora, minuto=0):
    """Relógio parado em 2026-12-10, na hora dada: cada operação num momento."""
    return RelogioFixo(datetime(2026, 12, 10, hora, minuto, tzinfo=FUSO))


def substituir(repo, relogio, autor_id, **campos):
    aviso = cadastrar(repo, relogio, "ECO", formulario(**campos), autor_id=autor_id)
    return cadastrar(
        repo,
        relogio,
        "ECO",
        formulario(**campos),
        autor_id=autor_id,
        confirma_substituicao=aviso.seq,
    ).faixa


def test_cs_6_1_registra_autor_data_antes_e_depois(eco_exp):
    # CS-6.1: Dado que uma faixa foi criada, alterada ou substituída, quando
    # consulto o histórico, então vejo quem fez a alteração, quando, a
    # modalidade, os valores anteriores e os novos, e a data de início de vigência.
    faixa = cadastra(eco_exp, as_(9), autor_id="ana", valor="15,90", prazo="3")
    editar(
        eco_exp,
        as_(10),
        faixa.faixa_chave,
        {"valor": "16,50", "prazo": "4", "data_inicio": "2027-01-01"},
        autor_id="livia",
    )
    substituir(eco_exp, as_(11), "marina", valor="18,00", prazo="3")

    entradas = listar(eco_exp)

    # Da mais recente para a mais antiga.
    assert [
        (e.operacao, e.autor_id, e.quando.hour, e.modalidade, e.antes, e.depois, e.vigente_desde)
        for e in entradas
    ] == [
        (Operacao.SUBSTITUICAO, "marina", 11, "ECO", (1650, 4), (1800, 3), as_(11).agora()),
        (Operacao.ALTERACAO, "livia", 10, "ECO", (1590, 3), (1650, 4), dia("2027-01-01")),
        (Operacao.CRIACAO, "ana", 9, "ECO", None, (1590, 3), as_(9).agora()),
    ]
    assert {e.faixa_texto for e in entradas} == {"01000-000 a 09999-999 · até 1 kg"}


def test_cs_1_9_historico_da_substituicao(eco_exp, relogio):
    # CS-1.9: ... o histórico registra a substituição, com o valor e o prazo
    # anteriores e os novos.
    cadastra(eco_exp, relogio, valor="15,90", prazo="3")

    substituir(eco_exp, relogio, "u2", valor="18,00", prazo="3")

    [entrada, _criacao] = listar(eco_exp)
    assert entrada.operacao == Operacao.SUBSTITUICAO
    assert (entrada.antes, entrada.depois) == ((1590, 3), (1800, 3))
    assert entrada.quando == AGORA


def reajustar_dez_por_cento(repo, relogio, chaves, autor_id):
    regra = Regra(TipoRegra.PERCENTUAL, 1000)
    previa = previsualizar(repo, relogio, "ECO", chaves, regra)
    return aplicar(
        repo, relogio, "ECO", chaves, regra, autor_id=autor_id, marcador=previa.marcador
    )


def test_cs_6_2_lote_como_uma_operacao(eco_exp):
    # CS-6.2: Dado que um reajuste foi aplicado a várias faixas de uma vez,
    # quando consulto o histórico, então vejo o reajuste como uma única
    # operação, com quem o fez, quando, a modalidade, a regra aplicada e o número
    # de faixas alteradas, e consigo ver os valores anteriores e os novos de cada uma.
    faixas = [
        cadastra(eco_exp, as_(9), peso_ini="0", peso_fim="1", valor="15,90"),
        cadastra(eco_exp, as_(9), peso_ini="1", peso_fim="2", valor="22,00"),
        cadastra(eco_exp, as_(9), peso_ini="2", peso_fim="5", valor="30,00"),
    ]
    lote = reajustar_dez_por_cento(eco_exp, as_(10), [f.faixa_chave for f in faixas], "livia")

    entradas = listar(eco_exp)

    # 1 entrada para o reajuste, mais as 3 criações.
    assert len(entradas) == 4
    reajuste = entradas[0]
    assert isinstance(reajuste, EntradaLote)
    assert reajuste.lote_id == lote.id
    assert (reajuste.autor_id, reajuste.quando.hour, reajuste.modalidade) == ("livia", 10, "ECO")
    assert reajuste.regra == {"tipo": "PERCENTUAL", "quantidade": 1000}
    assert reajuste.faixas_alteradas == 3
    assert [(i.faixa_chave, i.antes, i.depois) for i in reajuste.itens] == [
        (faixas[0].faixa_chave, (1590, 3), (1749, 3)),
        (faixas[1].faixa_chave, (2200, 3), (2420, 3)),
        (faixas[2].faixa_chave, (3000, 3), (3300, 3)),
    ]
    assert all(isinstance(e, EntradaFaixa) for e in entradas[1:])


def test_cs_6_3_filtros(eco_exp):
    # CS-6.3: Dado que quero investigar uma faixa específica, quando filtro o
    # histórico por modalidade, faixa de CEP ou período, então vejo apenas as
    # alterações correspondentes.
    sp = cadastra(eco_exp, as_(9), "ECO")  # 01000-000 a 09999-999
    cadastra(eco_exp, as_(10), "EXP", cep_ini="20000-000", cep_fim="28999-999")
    rj = cadastra(eco_exp, as_(11), "ECO", cep_ini="20000-000", cep_fim="28999-999")
    editar(
        eco_exp,
        as_(12),
        sp.faixa_chave,
        {"valor": "16,50", "prazo": "3", "data_inicio": ""},
        autor_id="u2",
    )
    reajustar_dez_por_cento(eco_exp, as_(13), [rj.faixa_chave], "u3")

    def resumo(entradas):
        return [(e.modalidade, e.quando.hour) for e in entradas]

    # Por modalidade.
    assert resumo(listar(eco_exp, modalidade="EXP")) == [("EXP", 10)]

    # Por faixa de CEP: as entradas de faixas que cruzam com 05000-000 a 05999-999.
    assert resumo(listar(eco_exp, cep_ini=5000000, cep_fim=5999999)) == [
        ("ECO", 12),
        ("ECO", 9),
    ]

    # Por período, limites inclusos.
    assert resumo(
        listar(eco_exp, desde=as_(10, 30).agora(), ate=as_(12).agora())
    ) == [("ECO", 12), ("ECO", 11)]

    # Filtros juntos: o reajuste entra porque uma faixa dele cruza com o CEP.
    entradas = listar(eco_exp, modalidade="ECO", cep_ini=20000000, cep_fim=21000000)
    assert resumo(entradas) == [("ECO", 13), ("ECO", 11)]
    assert isinstance(entradas[0], EntradaLote)
