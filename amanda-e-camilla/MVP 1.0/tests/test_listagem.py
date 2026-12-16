"""Testes da listagem de produtos (spec: MVP 1.0/docs/specs/listagem-produtos).

Escritos ANTES do código (TDD). Enquanto `desapega/dominio/` não existir,
todos falham com ImportError: essa é a fase vermelha.

Cada teste cobre um erro de lógica que pode acontecer de verdade. Os valores
esperados foram calculados à mão a partir da spec, e não copiados da saída
da função. A docstring de cada teste diz o que a dupla deve conferir.

Como rodar, dentro de `MVP 1.0/`:  python -m pytest -q
"""

from dataclasses import fields
from datetime import datetime, timedelta, timezone

import pytest

from desapega.dominio.listagem import achados, formatar_preco, para_card, vitrine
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
# Preço (CS11, CS12, CS13, CS14)
# ---------------------------------------------------------------------------

# Caso: CS11 (produto à venda) e CS12 (produto para doação).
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
def test_cs11_cs12_formatar_preco(centavos, esperado):
    """Confira: 8905 vira "89,05" (não "89,5") e o milhar usa ponto, não vírgula."""
    assert formatar_preco(centavos) == esperado


# Caso: CS13 (produto que baixou de preço) e CS14 (produto sem redução de preço).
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
def test_cs13_cs14_preco_anterior_so_quando_baixou(anterior, esperado):
    """O preço atual é R$ 89. Só um preço anterior MAIOR aparece no card."""
    card = para_card(anuncio("a1", preco_centavos=8900, preco_anterior_centavos=anterior))
    assert card.preco_anterior == esperado


# Caso: CS12 (produto para doação).
# Dado um produto para doação, o card mostra "Doação" no lugar do preço.
def test_cs12_doacao_mostra_doacao_no_lugar_do_preco():
    """CS12: o card de uma doação mostra "Doação" no lugar do preço.

    A doação que já teve preço anterior fica de fora até a dupla decidir
    como esse histórico aparece (ver docs/revisao.md, seção Rejeitado).
    """
    card = para_card(anuncio("a1", modalidade="doacao", preco_centavos=None))
    assert card.preco == "Doação"


# ---------------------------------------------------------------------------
# Dados privados (CS15, INV-09)
# ---------------------------------------------------------------------------

# Caso: CS15 (dados privados) e INV-09 (e-mail, WhatsApp e CEP não aparecem).
# Em nenhuma lista, com ou sem login, aparecem dados de contato de quem anunciou.
# O teste confere que o Card nem tem campos para esses dados.
def test_inv09_cs15_card_sem_dados_do_anunciante():
    """O card não tem como carregar contato: nenhum campo privado existe nele."""
    proibidos = {"email", "whatsapp", "cep", "anunciante_id", "descricao"}
    campos_do_card = {campo.name for campo in fields(Card)}
    assert campos_do_card.isdisjoint(proibidos)


# ---------------------------------------------------------------------------
# Disponibilidade e ordem (CS16, CS17, INV-07, INV-14)
# ---------------------------------------------------------------------------

# Caso: CS16 (produto indisponível) e INV-07 (indisponível não aparece na listagem).
# Um produto marcado como indisponível não aparece na vitrine nem em "Achados".
def test_inv07_cs16_indisponivel_nao_aparece_em_nenhuma_lista():
    """O indisponível é o MAIS recente: se o filtro falhar, ele aparece em primeiro."""
    lista = [
        anuncio("velho", dias_atras=3),
        anuncio("escondido", dias_atras=0, disponivel=False),
        anuncio("medio", dias_atras=1),
    ]
    assert ids(vitrine(lista, None)) == ["medio", "velho"]
    assert ids(achados(lista)) == ["medio", "velho"]


# Caso: INV-14 (do mais recente para o mais antigo) e CS17 (produto disponível de novo).
# A lista vem do mais novo para o mais antigo. Um produto que voltou a ficar
# disponível aparece na posição da sua data de publicação original.
def test_inv14_cs17_mais_recente_primeiro_e_desempate_por_id():
    """Ordem por data de publicação, do mais novo ao mais antigo.

    - "voltou" foi publicado há 5 dias e ficou disponível de novo: fica entre
      os de 4 e 6 dias, e não vai para o topo (CS17).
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
# Vitrine sem login (CS01 a CS05)
# ---------------------------------------------------------------------------

# Caso: CS01 (ver os mais recentes sem login) e CS03 (produtos com mais de uma semana).
# Sem login, a página inicial mostra os 8 produtos mais recentes, mesmo que
# todos tenham sido publicados há mais de 7 dias.
def test_cs01_cs03_vitrine_mostra_os_8_mais_recentes_de_qualquer_data():
    """10 anúncios publicados há 10 a 19 dias (mais de uma semana).

    Voltam os 8 mais novos: dias 10 a 17. Os de 18 e 19 dias ficam de fora.
    """
    lista = [anuncio(f"d{d}", dias_atras=d) for d in range(19, 9, -1)]
    assert ids(vitrine(lista, None)) == [f"d{d}" for d in range(10, 18)]


# Caso: CS02 (menos de 8 produtos).
# Com só 3 produtos disponíveis, a vitrine mostra os 3.
def test_cs02_vitrine_com_menos_de_8():
    lista = [anuncio(f"a{i}", dias_atras=i) for i in range(3)]
    assert ids(vitrine(lista, None)) == ["a0", "a1", "a2"]


# Caso: CS04 (filtrar por categoria).
# Ao escolher "Livros", aparecem os livros mais recentes, mesmo os que não estavam
# entre os 8 de "Tudo". Em "Tudo" (categoria None), o livro antigo fica de fora.
def test_cs04_categoria_filtra_antes_de_cortar_em_8():
    """O erro clássico: cortar em 8 e DEPOIS filtrar a categoria.

    8 produtos de "Casa" recentes e 1 livro mais antigo (o 9º em "Tudo").
    Em "Livros", o livro precisa aparecer. Se o corte vier antes, a lista
    volta vazia.
    """
    lista = [anuncio(f"casa{i}", dias_atras=i, categoria="Casa") for i in range(8)]
    lista.append(anuncio("livro", dias_atras=30, categoria="Livros"))

    assert "livro" not in ids(vitrine(lista, None))
    assert ids(vitrine(lista, "Livros")) == ["livro"]


# Caso: regra do plano (T07), definida na spec 1.2, seção 6 ("Categoria inválida.").
# Ver docs/revisao.md, seção Aceito com ressalva.
# Uma categoria que não existe no PRD, como "Carros", gera erro em vez de lista vazia.
def test_vitrine_categoria_invalida_gera_erro():
    """Categoria fora do PRD não pode virar lista vazia em silêncio (vira 400 na API)."""
    with pytest.raises(ValueError):
        vitrine([anuncio("a1")], "Carros")


# ---------------------------------------------------------------------------
# Achados com login (CS07, CS20)
# ---------------------------------------------------------------------------

# Caso: CS07 (ver todos os produtos disponíveis).
# Com login, "Achados" mostra todos os produtos disponíveis, sem o limite de 8.
def test_cs07_achados_nao_tem_limite_de_8():
    """O limite de 8 é só da vitrine. Com 30 disponíveis, "Achados" mostra 30."""
    lista = [anuncio(f"a{i:02d}", dias_atras=i) for i in range(30)]
    assert len(achados(lista)) == 30


# Caso: CS20 (nenhum produto).
# Sem produtos disponíveis, ou sem nenhum na categoria escolhida, a lista volta
# vazia e sem erro. A tela então mostra "Ainda não há produtos por aqui."
def test_cs20_sem_produtos_devolve_lista_vazia_sem_erro():
    """Sem nada disponível, as funções devolvem [] e a tela mostra a mensagem de vazio."""
    so_indisponiveis = [anuncio("a1", disponivel=False)]
    assert achados([]) == []
    assert achados(so_indisponiveis) == []
    assert vitrine(so_indisponiveis, None) == []
    assert vitrine([anuncio("a1", categoria="Casa")], "Livros") == []
