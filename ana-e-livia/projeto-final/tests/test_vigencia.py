from ajudantes import AGORA, dia, versao

from frete.modelo import Operacao
from frete.repositorio import Estado
from frete.vigencia import faixas_vigentes


def test_vigente_e_a_maior_seq_ate_a_data():
    estado = Estado(
        versoes=[
            # f1: R$ 15,90 hoje, R$ 18,00 agendado para 2027-01-01.
            versao(1, "f1", valor_centavos=1590),
            versao(
                2,
                "f1",
                valor_centavos=1800,
                vigente_desde=dia("2027-01-01"),
                prioridade=1,
                operacao=Operacao.ALTERACAO,
            ),
            # f2: criada e depois excluída.
            versao(3, "f2", cep_ini=20000000, cep_fim=28999999),
            versao(4, "f2", excluida=True, prioridade=3, operacao=Operacao.EXCLUSAO),
            # f3: de outra modalidade.
            versao(5, "f3", modalidade="EXP"),
        ]
    )

    # Antes da data agendada vale a versão atual; a partir dela, a agendada.
    hoje = faixas_vigentes(estado, "ECO", AGORA)
    assert [(v.faixa_chave, v.valor_centavos) for v in hoje] == [("f1", 1590)]

    depois = faixas_vigentes(estado, "ECO", dia("2027-01-01"))
    assert [(v.faixa_chave, v.valor_centavos) for v in depois] == [("f1", 1800)]

    # A faixa excluída some; a de outra modalidade só aparece na dela.
    assert [v.faixa_chave for v in faixas_vigentes(estado, "EXP", AGORA)] == ["f3"]


def test_faixa_ainda_nao_vigente_nao_aparece():
    estado = Estado(versoes=[versao(1, "f1", vigente_desde=dia("2027-01-01"))])

    assert faixas_vigentes(estado, "ECO", AGORA) == []
    assert [v.faixa_chave for v in faixas_vigentes(estado, "ECO", dia("2027-01-01"))] == [
        "f1"
    ]


def test_vigentes_em_ordem_de_cadastro():
    # A ordem é a da prioridade (ordem de cadastro), não a da última escrita.
    estado = Estado(
        versoes=[
            versao(1, "f1"),
            versao(2, "f2", cep_ini=5000000, cep_fim=5999999),
            versao(3, "f1", valor_centavos=1700, prioridade=1, operacao=Operacao.ALTERACAO),
        ]
    )

    assert [v.faixa_chave for v in faixas_vigentes(estado, "ECO", AGORA)] == ["f1", "f2"]
