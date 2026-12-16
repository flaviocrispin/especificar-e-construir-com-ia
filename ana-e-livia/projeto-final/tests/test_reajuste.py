import pytest
from ajudantes import AGORA, cadastra, dia

from frete.cadastro import editar
from frete.calculo import calcular
from frete.modelo import Conflito, Operacao
from frete.reajuste import ReajusteNegativo, Regra, TipoRegra, aplicar, previsualizar
from frete.sobreposicao import etiquetas_da_tabela
from frete.vigencia import faixas_vigentes, filtrar

DEZ_POR_CENTO = Regra(TipoRegra.PERCENTUAL, 1000)


def duas_faixas(repo, relogio):
    """Econômico: 01000-000 a 09999-999 até 1 kg (R$ 15,90, 3 dias) e de 1 a 2 kg (R$ 22,00, 4 dias)."""
    leve = cadastra(repo, relogio, peso_ini="0", peso_fim="1", valor="15,90", prazo="3")
    pesada = cadastra(repo, relogio, peso_ini="1", peso_fim="2", valor="22,00", prazo="4")
    return leve, pesada


def test_cs_2_5_previa_lista_antes_e_depois_sem_gravar(eco_exp, relogio):
    # CS-2.5: Dado que preenchi um reajuste para várias faixas, quando peço para
    # aplicar, então vejo, antes de confirmar, a lista das faixas afetadas com o
    # valor e o prazo atuais e os novos; e, se eu cancelar, nada é alterado.
    leve, pesada = duas_faixas(eco_exp, relogio)
    antes = eco_exp.caminho.read_bytes()

    previa = previsualizar(
        eco_exp, relogio, "ECO", [leve.faixa_chave, pesada.faixa_chave], DEZ_POR_CENTO
    )

    assert [
        (i.faixa.faixa_chave, i.valor_antes, i.prazo_antes, i.valor_depois, i.prazo_depois)
        for i in previa.itens
    ] == [
        (leve.faixa_chave, 1590, 3, 1749, 3),
        (pesada.faixa_chave, 2200, 4, 2420, 4),
    ]
    assert previa.negativas == []
    # A prévia não grava nada: cancelar é simplesmente não aplicar.
    assert eco_exp.caminho.read_bytes() == antes


@pytest.mark.parametrize(
    "regra",
    [Regra(TipoRegra.VALOR, -2000), Regra(TipoRegra.PRAZO, -4)],
    ids=["valor_negativo", "prazo_negativo"],
)
def test_cs_2_6_negativo_bloqueia(eco_exp, relogio, regra):
    # CS-2.6: Dado que o reajuste deixaria o valor ou o prazo de alguma faixa
    # negativo, quando peço para aplicar, então vejo as faixas afetadas.
    # −R$ 20,00 deixa só a de R$ 15,90 negativa; −4 dias deixa só a de 3 dias.
    leve, pesada = duas_faixas(eco_exp, relogio)

    previa = previsualizar(
        eco_exp, relogio, "ECO", [leve.faixa_chave, pesada.faixa_chave], regra
    )

    assert [i.faixa.faixa_chave for i in previa.negativas] == [leve.faixa_chave]


def test_previa_devolve_marcador(eco_exp, relogio):
    leve, pesada = duas_faixas(eco_exp, relogio)
    cadastra(eco_exp, relogio, "EXP")  # escrita em outra modalidade, depois

    previa = previsualizar(eco_exp, relogio, "ECO", [leve.faixa_chave], DEZ_POR_CENTO)

    # O marcador é o maior seq da modalidade: só escritas nela contam.
    assert previa.marcador == pesada.seq


def test_previa_parte_do_valor_vigente_na_data_de_inicio(eco_exp, relogio):
    faixa = cadastra(eco_exp, relogio, valor="15,90")
    editar(
        eco_exp,
        relogio,
        faixa.faixa_chave,
        {"valor": "18,00", "prazo": "3", "data_inicio": "2027-01-01"},
        autor_id="u2",
    )

    previa = previsualizar(
        eco_exp, relogio, "ECO", [faixa.faixa_chave], DEZ_POR_CENTO, data_inicio="2027-02-01"
    )

    [item] = previa.itens
    assert (item.valor_antes, item.valor_depois) == (1800, 1980)
    assert previa.vigente_desde == dia("2027-02-01")


def reajustar(repo, relogio, modalidade, chaves, regra, data_inicio="", filtro=None):
    """Prévia e aplicação em seguida, como na tela: confirma o que a prévia mostrou."""
    previa = previsualizar(repo, relogio, modalidade, chaves, regra, data_inicio=data_inicio)
    return aplicar(
        repo,
        relogio,
        modalidade,
        chaves,
        regra,
        autor_id="u2",
        marcador=previa.marcador,
        data_inicio=data_inicio,
        filtro=filtro,
    )


def valores(repo, modalidade, data=AGORA):
    return [
        (f.valor_centavos, f.prazo_dias)
        for f in faixas_vigentes(repo.carregar(), modalidade, data)
    ]


def test_cs_2_1_reajuste_nao_afeta_outra_modalidade(eco_exp, relogio):
    # CS-2.1: Dado que seleciono todas as faixas do Econômico, quando aplico um
    # reajuste de 10% no valor e confirmo, então o valor de cada faixa aumenta
    # 10%, arredondado para o centavo, e as das outras modalidades não mudam.
    leve, pesada = duas_faixas(eco_exp, relogio)
    cadastra(eco_exp, relogio, "EXP", valor="29,90", prazo="2")

    reajustar(eco_exp, relogio, "ECO", [leve.faixa_chave, pesada.faixa_chave], DEZ_POR_CENTO)

    assert valores(eco_exp, "ECO") == [(1749, 3), (2420, 4)]
    assert valores(eco_exp, "EXP") == [(2990, 2)]


def test_cs_2_2_so_as_selecionadas(eco_exp, relogio):
    # CS-2.2: Dado que filtro as faixas por faixa de peso, quando seleciono as
    # filtradas e aplico um reajuste, então só as selecionadas são alteradas.
    duas_faixas(eco_exp, relogio)
    tabela = faixas_vigentes(eco_exp.carregar(), "ECO", AGORA)
    filtro = {"peso_ini_g": 1000, "peso_fim_g": 2000}
    selecionadas = [f.faixa_chave for f in filtrar(tabela, **filtro)]

    lote = reajustar(eco_exp, relogio, "ECO", selecionadas, DEZ_POR_CENTO, filtro=filtro)

    assert valores(eco_exp, "ECO") == [(1590, 3), (2420, 4)]
    assert lote.filtro == filtro


def test_cs_2_6_aplicar_com_negativo_nao_grava(eco_exp, relogio):
    # CS-2.6: ... vejo uma mensagem de erro indicando as faixas afetadas, e
    # nenhuma faixa é alterada.
    leve, pesada = duas_faixas(eco_exp, relogio)
    antes = eco_exp.caminho.read_bytes()

    with pytest.raises(ReajusteNegativo) as erro:
        reajustar(
            eco_exp,
            relogio,
            "ECO",
            [leve.faixa_chave, pesada.faixa_chave],
            Regra(TipoRegra.VALOR, -2000),
        )

    assert [f.faixa_chave for f in erro.value.faixas] == [leve.faixa_chave]
    assert eco_exp.caminho.read_bytes() == antes


def test_aplicar_grava_lote_e_versoes(eco_exp, relogio):
    leve, pesada = duas_faixas(eco_exp, relogio)

    lote = reajustar(eco_exp, relogio, "ECO", [leve.faixa_chave, pesada.faixa_chave], DEZ_POR_CENTO)

    estado = eco_exp.carregar()
    assert estado.lotes == [lote]
    assert lote.modalidade == "ECO"
    assert lote.autor_id == "u2"
    assert lote.regra == {"tipo": "PERCENTUAL", "quantidade": 1000}
    assert lote.faixas_alteradas == 2
    assert lote.vigente_desde == AGORA
    assert lote.criado_em == AGORA

    do_lote = [v for v in estado.versoes if v.lote_id == lote.id]
    assert [v.faixa_chave for v in do_lote] == [leve.faixa_chave, pesada.faixa_chave]
    assert all(v.operacao == Operacao.ALTERACAO for v in do_lote)
    assert [v.prioridade for v in do_lote] == [leve.prioridade, pesada.prioridade]


def test_cs_3_4_reajuste_agendado(eco_exp, relogio):
    # CS-3.4: Dado que aplico um reajuste em várias faixas e informo uma data de
    # início futura, quando confirmo, então os valores atuais continuam valendo
    # até a data e os novos de todas as faixas reajustadas valem a partir dela.
    leve, pesada = duas_faixas(eco_exp, relogio)

    lote = reajustar(
        eco_exp,
        relogio,
        "ECO",
        [leve.faixa_chave, pesada.faixa_chave],
        DEZ_POR_CENTO,
        data_inicio="2027-01-01",
    )

    assert lote.vigente_desde == dia("2027-01-01")
    assert valores(eco_exp, "ECO", AGORA) == [(1590, 3), (2200, 4)]
    assert valores(eco_exp, "ECO", dia("2027-01-01")) == [(1749, 3), (2420, 4)]


def test_cs_2_7_reajuste_nao_muda_qual_vale(eco_exp, relogio, ceps):
    # CS-2.7: Dado que 01000-000 a 09999-999 foi cadastrada antes de 05000-000 a
    # 05999-999, quando aplico um reajuste em lote que inclui 01000-000 a
    # 09999-999, então, para um CEP entre 05000-000 e 05999-999, continua sendo
    # usada 05000-000 a 05999-999, e as etiquetas das duas não mudam.
    ampla = cadastra(eco_exp, relogio, cep_ini="01000-000", cep_fim="09999-999")
    especifica = cadastra(
        eco_exp, relogio, cep_ini="05000-000", cep_fim="05999-999", valor="12,00"
    )
    etiquetas_antes = etiquetas_da_tabela(eco_exp.carregar(), "ECO", AGORA)

    reajustar(eco_exp, relogio, "ECO", [ampla.faixa_chave], DEZ_POR_CENTO)

    [cotacao] = calcular(eco_exp, ceps, "05500-000", 800, (1, 1, 1), data=AGORA).cotacoes
    assert cotacao.faixa.faixa_chave == especifica.faixa_chave
    assert cotacao.valor_centavos == 1200
    assert etiquetas_da_tabela(eco_exp.carregar(), "ECO", AGORA) == etiquetas_antes


def test_aplicar_recusa_se_modalidade_mudou(eco_exp, relogio):
    leve, pesada = duas_faixas(eco_exp, relogio)
    chaves = [leve.faixa_chave, pesada.faixa_chave]
    previa = previsualizar(eco_exp, relogio, "ECO", chaves, DEZ_POR_CENTO)

    # Entre a prévia e a aplicação, alguém edita uma das faixas.
    editar(
        eco_exp,
        relogio,
        leve.faixa_chave,
        {"valor": "16,50", "prazo": "3", "data_inicio": ""},
        autor_id="u3",
    )
    antes = eco_exp.caminho.read_bytes()

    with pytest.raises(Conflito):
        aplicar(
            eco_exp,
            relogio,
            "ECO",
            chaves,
            DEZ_POR_CENTO,
            autor_id="u2",
            marcador=previa.marcador,
        )

    assert eco_exp.caminho.read_bytes() == antes


def test_previa_com_faixa_de_outra_modalidade_falha(eco_exp, relogio):
    expressa = cadastra(eco_exp, relogio, "EXP")

    with pytest.raises(ValueError):
        previsualizar(eco_exp, relogio, "ECO", [expressa.faixa_chave], DEZ_POR_CENTO)
