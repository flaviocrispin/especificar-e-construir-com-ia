from datetime import datetime

import pytest
from ajudantes import AGORA, cadastra, dia, formulario, versao

from frete.cadastro import Conflito, FaixaIgual, ResultadoCadastro, cadastrar, editar
from frete.calculo import calcular
from frete.modelo import Modalidade, Operacao
from frete.relogio import FUSO
from frete.repositorio import Estado
from frete.sobreposicao import etiquetas_da_tabela
from frete.vigencia import faixas_vigentes


def test_cs_1_8_aviso_de_faixa_igual(eco_exp, relogio):
    # CS-1.8: Dado que já existe no Econômico a faixa 01000-000 a 09999-999 até
    # 1 kg, de R$ 15,90 e 3 dias úteis, quando cadastro outra igual de R$ 18,00
    # e 3 dias úteis, então, antes de salvar, vejo um aviso de que já existe uma
    # faixa igual, com o valor e o prazo dela; e, se eu não confirmar, nada é salvo.
    existente = cadastra(eco_exp, relogio, valor="15,90", prazo="3")
    antes = eco_exp.caminho.read_bytes()

    aviso = cadastrar(eco_exp, relogio, "ECO", formulario(valor="18,00"), autor_id="u2")

    assert aviso == FaixaIgual(
        seq=existente.seq,
        faixa_chave=existente.faixa_chave,
        valor_centavos=1590,
        prazo_dias=3,
        vigente_desde=AGORA,
    )
    assert eco_exp.caminho.read_bytes() == antes


def test_faixa_igual_compara_valores_normalizados(eco_exp, relogio):
    cadastra(eco_exp, relogio, cep_ini="01000-000", cep_fim="09999-999", peso_fim="1")

    aviso = cadastrar(
        eco_exp,
        relogio,
        "ECO",
        formulario(cep_ini="01000000", cep_fim="09999999", peso_fim="1,0"),
        autor_id="u1",
    )

    assert isinstance(aviso, FaixaIgual)


def test_faixa_igual_agendada_conta(eco_exp, relogio):
    agendada = cadastra(eco_exp, relogio, data_inicio="2027-01-01")

    aviso = cadastrar(eco_exp, relogio, "ECO", formulario(valor="18,00"), autor_id="u1")

    assert isinstance(aviso, FaixaIgual)
    assert aviso.faixa_chave == agendada.faixa_chave
    assert aviso.vigente_desde == dia("2027-01-01")


def test_faixa_com_outro_peso_nao_e_igual(eco_exp, relogio):
    cadastra(eco_exp, relogio, peso_ini="0", peso_fim="1")

    resultado = cadastrar(
        eco_exp, relogio, "ECO", formulario(peso_ini="1", peso_fim="2"), autor_id="u1"
    )

    assert isinstance(resultado, ResultadoCadastro)


def test_faixa_excluida_nao_conta(repo, relogio):
    repo.salvar(
        Estado(
            proximo_seq=3,
            modalidades=[Modalidade("ECO", "Econômico", 6000, True)],
            versoes=[
                versao(1, "f1"),
                versao(2, "f1", excluida=True, prioridade=1, operacao=Operacao.EXCLUSAO),
            ],
        )
    )

    resultado = cadastrar(repo, relogio, "ECO", formulario(), autor_id="u1")

    assert isinstance(resultado, ResultadoCadastro)
    assert faixas_vigentes(repo.carregar(), "ECO", AGORA) == [resultado.faixa]


def substituir(repo, relogio, **campos):
    """Cadastra uma faixa igual a uma existente e confirma a substituição."""
    aviso = cadastrar(repo, relogio, "ECO", formulario(**campos), autor_id="u2")
    assert isinstance(aviso, FaixaIgual)
    return cadastrar(
        repo,
        relogio,
        "ECO",
        formulario(**campos),
        autor_id="u2",
        confirma_substituicao=aviso.seq,
    )


def test_cs_1_9_substituicao_imediata(eco_exp, relogio):
    # CS-1.9: Dado o aviso de faixa igual do CS-1.8, sem data de início, quando
    # confirmo a substituição, então a faixa antiga sai da tabela e a nova passa
    # a valer imediatamente.
    # (O registro no histórico, a outra parte do CS-1.9, é testado na T34.)
    antiga = cadastra(eco_exp, relogio, valor="15,90")

    nova = substituir(eco_exp, relogio, valor="18,00").faixa

    tabela = faixas_vigentes(eco_exp.carregar(), "ECO", AGORA)
    assert tabela == [nova]
    assert nova.valor_centavos == 1800
    assert nova.operacao == Operacao.SUBSTITUICAO
    assert nova.faixa_chave == antiga.faixa_chave
    assert nova.prioridade == nova.seq


def test_cs_1_11_substituicao_conta_como_cadastro_novo(eco_exp, relogio, ceps):
    # CS-1.11: Dado que 05000-000 a 05999-999 foi cadastrada depois de 01000-000
    # a 09999-999, quando substituo 01000-000 a 09999-999 por outra igual, então
    # a substituta passa a valer no trecho de 05000-000 a 05999-999, e o aviso
    # diz que 05000-000 a 05999-999 fica sem efeito.
    cadastra(eco_exp, relogio, cep_ini="01000-000", cep_fim="09999-999", valor="15,90")
    especifica = cadastra(
        eco_exp, relogio, cep_ini="05000-000", cep_fim="05999-999", valor="12,00"
    )

    resultado = substituir(
        eco_exp, relogio, cep_ini="01000-000", cep_fim="09999-999", valor="18,00"
    )

    assert resultado.sobrepostas == [especifica]
    assert resultado.sem_efeito == [especifica]
    [cotacao] = calcular(eco_exp, ceps, "05500-000", 800, (1, 1, 1), data=AGORA).cotacoes
    assert cotacao.valor_centavos == 1800


def test_confirmacao_recusada_se_a_faixa_mudou(eco_exp, relogio):
    existente = cadastra(eco_exp, relogio, valor="15,90")
    aviso = cadastrar(eco_exp, relogio, "ECO", formulario(valor="18,00"), autor_id="u2")

    # Entre o aviso e a confirmação, alguém edita a faixa existente.
    editar(
        eco_exp,
        relogio,
        existente.faixa_chave,
        {"valor": "16,50", "prazo": "3", "data_inicio": ""},
        autor_id="u3",
    )
    antes = eco_exp.caminho.read_bytes()

    with pytest.raises(Conflito):
        cadastrar(
            eco_exp,
            relogio,
            "ECO",
            formulario(valor="18,00"),
            autor_id="u2",
            confirma_substituicao=aviso.seq,
        )

    assert eco_exp.caminho.read_bytes() == antes


def test_cs_1_10_substituicao_agendada(eco_exp, relogio):
    # CS-1.10: Dado que já existe uma faixa igual à que estou cadastrando,
    # quando informo uma data de início futura e confirmo a substituição, então
    # a antiga continua valendo até a data, com a etiqueta "Substituída em"
    # seguida da data, e a nova vale a partir dela, sem nenhum dia sem frete.
    antiga = cadastra(eco_exp, relogio, valor="15,90")

    substituir(eco_exp, relogio, valor="18,00", data_inicio="2027-01-01")

    estado = eco_exp.carregar()
    vespera = datetime(2026, 12, 31, 23, 59, tzinfo=FUSO)
    assert [v.valor_centavos for v in faixas_vigentes(estado, "ECO", vespera)] == [1590]
    assert [v.valor_centavos for v in faixas_vigentes(estado, "ECO", dia("2027-01-01"))] == [
        1800
    ]

    assert etiquetas_da_tabela(estado, "ECO", AGORA) == {
        antiga.faixa_chave: ["Substituída em 01/01/2027"]
    }
    assert etiquetas_da_tabela(estado, "ECO", dia("2027-01-01")) == {antiga.faixa_chave: []}


def test_edicao_agendada_nao_gera_etiqueta_de_substituicao(eco_exp, relogio):
    faixa = cadastra(eco_exp, relogio)
    editar(
        eco_exp,
        relogio,
        faixa.faixa_chave,
        {"valor": "18,00", "prazo": "3", "data_inicio": "2027-01-01"},
        autor_id="u2",
    )

    assert etiquetas_da_tabela(eco_exp.carregar(), "ECO", AGORA) == {faixa.faixa_chave: []}


def test_confirmacao_sem_faixa_igual_e_recusada(eco_exp, relogio):
    with pytest.raises(Conflito):
        cadastrar(
            eco_exp,
            relogio,
            "ECO",
            formulario(),
            autor_id="u1",
            confirma_substituicao=1,
        )

    assert faixas_vigentes(eco_exp.carregar(), "ECO", AGORA) == []
