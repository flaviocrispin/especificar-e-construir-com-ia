"""Testes da SPEC-003 (tela de validação).

Os textos esperados são copiados da spec, nunca da página gerada.
"""
from apoio_web import pagina


# T01 — Página inicial (CA-01.1)
def test_pagina_inicial_mostra_formulario_e_area_de_resultado(client):
    resposta = client.get("/")

    assert resposta.status_code == 200
    html = pagina(resposta)
    assert "Validar fornecedor" in html
    assert "Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal." in html
    assert "Escolha um tipo" in html
    assert ">Validar</button>" in html
    assert "O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos." in html
