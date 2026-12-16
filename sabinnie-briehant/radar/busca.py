"""Busca por filtros sobre a lista de demonstração (docs/spec.md, 2.8)."""
import unicodedata

# Tabela fixa das macrorregiões (spec 2.8).
MACRORREGIOES: dict[str, tuple[str, ...]] = {
    "Norte": ("AC", "AM", "AP", "PA", "RO", "RR", "TO"),
    "Nordeste": ("AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"),
    "Centro-Oeste": ("DF", "GO", "MS", "MT"),
    "Sudeste": ("ES", "MG", "RJ", "SP"),
    "Sul": ("PR", "RS", "SC"),
}
_REGIAO_DA_UF = {uf: regiao for regiao, ufs in MACRORREGIOES.items() for uf in ufs}


def normalizar(texto: str | None) -> str:
    """R11: sem acentos, minúsculas e espaços colapsados."""
    sem_acento = "".join(
        c for c in unicodedata.normalize("NFKD", texto or "") if not unicodedata.combining(c)
    )
    return " ".join(sem_acento.lower().split())


def macrorregiao_da_uf(uf: str | None) -> str | None:
    """Macrorregião de uma sigla de UF, ou None se a sigla não existe."""
    return _REGIAO_DA_UF.get(normalizar(uf).upper())
