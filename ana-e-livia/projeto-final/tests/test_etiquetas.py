from ajudantes import AGORA, dia, versao

from frete.repositorio import Estado
from frete.sobreposicao import (
    SEM_EFEITO,
    SUBSTITUIDA_EM_PARTE,
    VALE_NO_TRECHO,
    etiquetas,
)
from frete.vigencia import faixas_vigentes


def faixa(seq, cep_ini, cep_fim, **campos):
    return versao(seq, f"f{seq}", cep_ini=cep_ini, cep_fim=cep_fim, **campos)


def test_cs_1_6_etiquetas():
    # CS-1.6: Dado que duas faixas vigentes da mesma modalidade se sobrepõem,
    # quando vejo a tabela da modalidade, então a que vale no trecho em comum
    # aparece com "Vale no trecho em comum", a que ainda vale fora dele com
    # "Substituída em parte", e a coberta por inteiro por faixas cadastradas
    # depois com "Substituída (sem efeito)".
    assert VALE_NO_TRECHO == "Vale no trecho em comum"
    assert SUBSTITUIDA_EM_PARTE == "Substituída em parte"
    assert SEM_EFEITO == "Substituída (sem efeito)"

    # 05000-000 a 05999-999 cadastrada depois de 01000-000 a 09999-999 (CS-1.4).
    ampla, especifica = faixa(1, 1000000, 9999999), faixa(2, 5000000, 5999999)
    assert etiquetas([ampla, especifica]) == {
        "f1": [SUBSTITUIDA_EM_PARTE],
        "f2": [VALE_NO_TRECHO],
    }

    # 00500-000 a 09999-999 cadastrada depois de 01000-000 a 09999-999 (CS-1.5).
    antiga, maior = faixa(1, 1000000, 9999999), faixa(2, 500000, 9999999)
    assert etiquetas([antiga, maior]) == {
        "f1": [SEM_EFEITO],
        "f2": [VALE_NO_TRECHO],
    }


def test_faixa_do_meio_recebe_as_duas_etiquetas():
    # A faixa do meio vale sobre a ampla e é substituída em parte pela mais nova.
    ampla = faixa(1, 1000000, 9999999)
    meio = faixa(2, 5000000, 5999999)
    nova = faixa(3, 5500000, 6500000)

    assert etiquetas([ampla, meio, nova])["f2"] == [VALE_NO_TRECHO, SUBSTITUIDA_EM_PARTE]


def test_faixa_sem_sobreposicao_nao_tem_etiqueta():
    sozinha, outra = faixa(1, 1000000, 9999999), faixa(2, 20000000, 28999999)

    assert etiquetas([sozinha, outra]) == {"f1": [], "f2": []}


def test_cs_1_7_agendada_nao_substitui_antes_da_data():
    # CS-1.7: Dado que cadastro uma faixa que se sobrepõe a outra, com data de
    # início futura, quando vejo a tabela antes dessa data, então a faixa nova
    # não substitui nenhuma outra.
    estado = Estado(
        versoes=[
            faixa(1, 1000000, 9999999),
            faixa(2, 5000000, 5999999, vigente_desde=dia("2027-01-01")),
        ]
    )

    assert etiquetas(faixas_vigentes(estado, "ECO", AGORA)) == {"f1": []}
    assert etiquetas(faixas_vigentes(estado, "ECO", dia("2027-01-01"))) == {
        "f1": [SUBSTITUIDA_EM_PARTE],
        "f2": [VALE_NO_TRECHO],
    }
