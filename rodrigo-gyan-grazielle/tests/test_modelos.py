"""Testes dos modelos compartilhados (SPEC-002 T01)."""
import dataclasses

import pytest

from validador.modelos import Resultado, Status, TipoCompra


def test_resultado_e_imutavel():
    resultado = Resultado(
        status=Status.APTO,
        cnpj="11.222.333/0001-81",
        tipo_nome="Informática",
        razao_social="Tech Norte Informática Ltda",
        motivos=(),
        cnae_ramo="4751201",
        ramo_principal=True,
    )

    with pytest.raises(dataclasses.FrozenInstanceError):
        resultado.status = Status.INAPTO


def test_status_nao_verificado_e_exibido_com_acento_e_espaco():
    assert Status.NAO_VERIFICADO.value == "NÃO VERIFICADO"
    assert Status.APTO.value == "APTO"
    assert Status.INAPTO.value == "INAPTO"


def test_resultado_tem_campos_opcionais_vazios_por_padrao():
    resultado = Resultado(status=Status.NAO_VERIFICADO, cnpj="22.111.000/0001-00", tipo_nome="Limpeza",
                          causa="A resposta da Receita Federal não pôde ser lida.")

    assert resultado.razao_social is None
    assert resultado.motivos == ()
    assert resultado.cnae_ramo is None
    assert resultado.ramo_principal is None


def test_tipo_compra_e_imutavel():
    tipo = TipoCompra(chave="limpeza", nome="Limpeza", cnaes=frozenset({"4649408", "8121400"}))

    with pytest.raises(dataclasses.FrozenInstanceError):
        tipo.nome = "Outro"
