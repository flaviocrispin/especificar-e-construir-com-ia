"""Regras da listagem de produtos: funções puras, sem I/O."""

from desapega.dominio.catalogo import CATEGORIAS
from desapega.dominio.modelos import Anuncio, Card

def formatar_preco(centavos: int | None) -> str:
    """8900 -> "R$ 89", 8905 -> "R$ 89,05", 125000 -> "R$ 1.250", None -> "Doação"."""
    if centavos is None:
        return "Doação"
    reais, resto = divmod(centavos, 100)
    texto = f"R$ {reais:,}".replace(",", ".")
    if resto:
        texto += f",{resto:02d}"
    return texto


def para_card(anuncio: Anuncio) -> Card:
    """Monta o card campo a campo, sem copiar o anúncio inteiro (INV-09)."""
    atual = anuncio.preco_centavos
    anterior = anuncio.preco_anterior_centavos
    baixou = atual is not None and anterior is not None and anterior > atual
    return Card(
        id=anuncio.id,
        titulo=anuncio.titulo,
        foto=anuncio.fotos[0],
        preco=formatar_preco(atual),
        preco_anterior=formatar_preco(anterior) if baixou else None,
        condicao=anuncio.condicao,
        local=anuncio.local,
        categoria=anuncio.categoria,
    )


def disponiveis(anuncios: list[Anuncio]) -> list[Anuncio]:
    """Só os anúncios disponíveis (INV-07, CS17)."""
    return [a for a in anuncios if a.disponivel]


def ordenar_recentes(anuncios: list[Anuncio]) -> list[Anuncio]:
    """Do mais novo ao mais antigo; em empate, id maior primeiro (INV-14)."""
    return sorted(anuncios, key=lambda a: (a.publicado_em, a.id), reverse=True)


def achados(anuncios: list[Anuncio], categoria: str | None = None) -> list[Card]:
    """Todos os disponíveis, sem limite (CS01); só da categoria, se houver (CS08)."""
    if categoria is not None and categoria not in CATEGORIAS:
        raise ValueError("Categoria inválida.")
    lista = disponiveis(anuncios)
    if categoria is not None:
        lista = [a for a in lista if a.categoria == categoria]
    return [para_card(a) for a in ordenar_recentes(lista)]
