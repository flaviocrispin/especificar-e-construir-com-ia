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


# T02 — Lista de tipos só com o nome (CA-01.2)
def test_lista_mostra_so_os_nomes_dos_tipos_na_ordem(client):
    html = pagina(client.get("/"))

    posicoes = [
        html.index('<option value="material_escritorio">Material de escritório</option>'),
        html.index('<option value="informatica">Informática</option>'),
        html.index('<option value="limpeza">Limpeza</option>'),
    ]
    assert posicoes == sorted(posicoes)
    for codigo in ("4761-0/03", "4647-8/01", "4751-2/01", "4651-6/01", "4649-4/08", "8121-4/00",
                   "4761003", "4647801", "4751201", "4651601", "4649408", "8121400"):
        assert codigo not in html
