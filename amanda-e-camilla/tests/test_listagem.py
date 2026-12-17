"""Testes da listagem de produtos (spec: docs/spec.md).

Escritos ANTES do código (TDD). Enquanto `desapega/dominio/` não existir,
todos falham com ImportError: essa é a fase vermelha.

Cada teste cobre um erro de lógica que pode acontecer de verdade. Os valores
esperados foram calculados à mão a partir da spec, e não copiados da saída
da função. A docstring de cada teste diz o que a dupla deve conferir.

Como rodar, dentro de `amanda-e-camilla/`:  python -m pytest -q
"""

from dataclasses import fields
from datetime import datetime, timedelta, timezone

import pytest

from desapega.dominio.listagem import achados, formatar_preco, para_card
from desapega.dominio.modelos import Anuncio, Card

AGORA = datetime(2026, 12, 16, 12, 0, tzinfo=timezone.utc)


def anuncio(id, dias_atras=0, **mudancas):
    """Cria um anúncio de teste publicado há `dias_atras` dias.

    Só é preciso informar o que importa para o teste; o resto tem valor padrão.
    """
    dados = dict(
        id=id,
        titulo=f"Produto {id}",
        descricao="Descrição de teste",
        categoria="Casa",
        condicao="Seminovo",
        modalidade="venda",
        preco_centavos=8900,
        preco_anterior_centavos=None,
        local="Pinheiros, SP",
        fotos=[f"fotos/{id}-1.jpg"],
        disponivel=True,
        publicado_em=AGORA - timedelta(days=dias_atras),
        anunciante_id="u-0001",
    )
    dados.update(mudancas)
    return Anuncio(**dados)


def ids(cards):
    return [card.id for card in cards]


# ---------------------------------------------------------------------------
# Preço (CS12, CS13, CS14, CS15)
# ---------------------------------------------------------------------------

# Caso: CS12 (produto à venda) e CS13 (produto para doação).
# O preço aparece em reais no padrão brasileiro: "R$ 89" sem centavos, "R$ 89,90"
# com centavos, "R$ 1.250" com ponto no milhar. Sem preço, aparece "Doação".
@pytest.mark.parametrize(
    "centavos, esperado",
    [
        (8900, "R$ 89"),          # valor inteiro: sem ",00"
        (8990, "R$ 89,90"),       # centavos com zero no fim
        (8905, "R$ 89,05"),       # centavos com zero na frente
        (125000, "R$ 1.250"),     # milhar com ponto, no padrão brasileiro
        (None, "Doação"),         # doação não tem preço
    ],
)
def test_cs12_cs13_formatar_preco(centavos, esperado):
    """Confira: 8905 vira "89,05" (não "89,5") e o milhar usa ponto, não vírgula."""
    assert formatar_preco(centavos) == esperado


# Caso: CS14 (produto que baixou de preço) e CS15 (produto sem redução de preço).
# Só aparece o preço anterior riscado quando ele é MAIOR que o atual. Se o preço
# nunca mudou, ficou igual ou subiu, o card mostra só o preço atual.
@pytest.mark.parametrize(
    "anterior, esperado",
    [
        (12000, "R$ 120"),  # baixou de 120 para 89: mostra o anterior riscado
        (8900, None),       # mesmo preço: não é redução
        (5000, None),       # preço subiu: não mostra
        (None, None),       # nunca mudou
    ],
)
def test_cs14_cs15_preco_anterior_so_quando_baixou(anterior, esperado):
    """O preço atual é R$ 89. Só um preço anterior MAIOR aparece no card."""
    card = para_card(anuncio("a1", preco_centavos=8900, preco_anterior_centavos=anterior))
    assert card.preco_anterior == esperado


# Caso: CS13 (produto para doação).
# Dado um produto para doação, o card mostra "Doação" no lugar do preço.
def test_cs13_doacao_mostra_doacao_no_lugar_do_preco():
    """CS13: o card de uma doação mostra "Doação" no lugar do preço.

    Uma doação com preço anterior não existe em dados válidos (INV-04): os
    dois campos de preço são null (ver docs/revisao.md, seção Rejeitado).
    """
    card = para_card(anuncio("a1", modalidade="doacao", preco_centavos=None))
    assert card.preco == "Doação"


# ---------------------------------------------------------------------------
# Dados privados (CS16, INV-09)
# ---------------------------------------------------------------------------

# Caso: CS16 (dados privados) e INV-09 (e-mail, WhatsApp e CEP não aparecem).
# Em nenhuma lista, com ou sem login, aparecem dados de contato de quem anunciou.
# O teste confere que o Card nem tem campos para esses dados.
def test_inv09_cs16_card_sem_dados_do_anunciante():
    """O card não tem como carregar contato: nenhum campo privado existe nele."""
    proibidos = {"email", "whatsapp", "cep", "anunciante_id", "descricao"}
    campos_do_card = {campo.name for campo in fields(Card)}
    assert campos_do_card.isdisjoint(proibidos)


# ---------------------------------------------------------------------------
# Disponibilidade e ordem (CS17, CS18, INV-07, INV-14)
# ---------------------------------------------------------------------------

# Caso: CS17 (produto indisponível) e INV-07 (indisponível não aparece na listagem).
# Um produto marcado como indisponível não aparece em "Achados", com ou sem categoria.
def test_inv07_cs17_indisponivel_nao_aparece_em_nenhuma_lista():
    """O indisponível é o MAIS recente: se o filtro falhar, ele aparece em primeiro."""
    lista = [
        anuncio("velho", dias_atras=3),
        anuncio("escondido", dias_atras=0, disponivel=False),
        anuncio("medio", dias_atras=1),
    ]
    assert ids(achados(lista, "Casa")) == ["medio", "velho"]
    assert ids(achados(lista)) == ["medio", "velho"]


# Caso: INV-14 (do mais recente para o mais antigo) e CS18 (produto disponível de novo).
# A lista vem do mais novo para o mais antigo. Um produto que voltou a ficar
# disponível aparece na posição da sua data de publicação original.
def test_inv14_cs18_mais_recente_primeiro_e_desempate_por_id():
    """Ordem por data de publicação, do mais novo ao mais antigo.

    - "voltou" foi publicado há 5 dias e ficou disponível de novo: fica entre
      os de 4 e 6 dias, e não vai para o topo (CS18).
    - "a-0002" e "a-0003" têm a mesma data: o id maior vem antes (plano, seção 1).
    - A lista original não pode ser alterada pela função.
    """
    lista = [
        anuncio("seis", dias_atras=6),
        anuncio("a-0002", dias_atras=2),
        anuncio("voltou", dias_atras=5),
        anuncio("a-0003", dias_atras=2),
        anuncio("quatro", dias_atras=4),
    ]
    copia = list(lista)

    assert ids(achados(lista)) == ["a-0003", "a-0002", "quatro", "voltou", "seis"]
    assert lista == copia



# ---------------------------------------------------------------------------
# Achados com login (CS08, CS01, CS21)
# ---------------------------------------------------------------------------

# Caso: CS01 (ver todos os produtos disponíveis).
# "Achados" mostra todos os produtos disponíveis, sem limite de quantidade.
def test_cs01_achados_nao_tem_limite():
    """Com 30 disponíveis, "Achados" mostra os 30."""
    lista = [anuncio(f"a{i:02d}", dias_atras=i) for i in range(30)]
    assert len(achados(lista)) == 30


# Caso: CS08 (filtrar por categoria no botão "Filtros").
# Ao escolher "Livros", aparecem só os livros disponíveis, todos, do mais novo
# ao mais antigo. Sem categoria (opção "Tudo"), aparecem todos.
def test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem():
    """10 livros intercalados com 10 produtos de "Casa", e 1 livro indisponível.

    Em "Livros" voltam os 10 livros disponíveis, sem corte, na ordem de
    publicação. O livro indisponível continua de fora (INV-07).
    """
    lista = []
    for i in range(10):
        lista.append(anuncio(f"casa{i:02d}", dias_atras=2 * i, categoria="Casa"))
        lista.append(anuncio(f"livro{i:02d}", dias_atras=2 * i + 1, categoria="Livros"))
    lista.append(anuncio("livro-vendido", dias_atras=0, categoria="Livros", disponivel=False))

    assert ids(achados(lista, "Livros")) == [f"livro{i:02d}" for i in range(10)]
    assert len(achados(lista, None)) == 20
    assert len(achados(lista)) == 20


# Caso: regra do plano (T07), definida na spec, seção 6 ("Categoria inválida.").
# Ver docs/revisao.md, seção Aceito com ressalva.
# Uma categoria que não existe no PRD, como "Carros", gera erro em vez de lista vazia.
def test_achados_categoria_invalida_gera_erro():
    """Categoria fora do PRD não pode virar lista vazia em silêncio (vira 400 na API)."""
    with pytest.raises(ValueError):
        achados([anuncio("a1")], "Carros")


# Caso: CS21 (nenhum produto) e CS11 (categoria sem produtos).
# Sem produtos disponíveis, ou sem nenhum na categoria escolhida, a lista volta
# vazia e sem erro. A tela então mostra "Ainda não há produtos por aqui." (CS21)
# ou, com filtro, "Nada por aqui com esses filtros" (CS11).
def test_cs21_sem_produtos_devolve_lista_vazia_sem_erro():
    """Sem nada disponível, a função devolve [] e a tela mostra a mensagem de vazio."""
    so_indisponiveis = [anuncio("a1", disponivel=False)]
    assert achados([]) == []
    assert achados(so_indisponiveis) == []
    assert achados([anuncio("a1", categoria="Casa")], "Livros") == []
