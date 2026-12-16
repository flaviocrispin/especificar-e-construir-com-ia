"""Regras puras de pontuação (docs/spec.md, seção 2)."""
from datetime import date
from decimal import Decimal

from radar.modelos import AnaliseContextual, Faixa, Porte

_PONTOS_PORTE = {Porte.DEMAIS: 15, Porte.EPP: 8, Porte.ME: 3}


def faixa(score: int) -> Faixa:
    """2.5: 0-49 baixa, 50-70 média, 71-100 alta."""
    if score >= 71:
        return Faixa.ALTA
    if score >= 50:
        return Faixa.MEDIA
    return Faixa.BAIXA


def pontos_porte(porte: Porte) -> int:
    """R2: Demais 15, EPP 8, ME 3."""
    return _PONTOS_PORTE[porte]


def pontos_capital(capital: Decimal) -> int:
    """R2: >= 10 mi -> 10; >= 1 mi -> 7; >= 100 mil -> 4; abaixo -> 1."""
    if capital >= Decimal("10000000"):
        return 10
    if capital >= Decimal("1000000"):
        return 7
    if capital >= Decimal("100000"):
        return 4
    return 1


def anos_completos(abertura: date, referencia: date) -> int:
    """R3: anos completos até a data de referência.

    O ano se completa no dia do aniversário da abertura. Quem abriu em 29/02
    completa o ano em 01/03 nos anos não bissextos (docs/plano.md, decisão 2).
    """
    anos = referencia.year - abertura.year
    if (referencia.month, referencia.day) < (abertura.month, abertura.day):
        anos -= 1
    return anos


def pontos_maturidade(anos: int) -> int:
    """R3: 10+ -> 15; 5 a 9 -> 10; 2 a 4 -> 5; 0 a 1 -> 0."""
    if anos >= 10:
        return 15
    if anos >= 5:
        return 10
    if anos >= 2:
        return 5
    return 0


def _divisoes(inicio: int, fim: int) -> tuple[str, ...]:
    return tuple(f"{d:02d}" for d in range(inicio, fim + 1))


# R1: segmentos da tabela, com pontos e prefixos de CNAE (divisão de 2 dígitos;
# Jurídico usa o grupo 691, de 3 dígitos).
SEGMENTOS: dict[str, tuple[int, tuple[str, ...]]] = {
    "Manufatura": (30, _divisoes(10, 33)),
    "Distribuição (atacado)": (30, ("46",)),
    "Varejo": (30, ("47",)),
    "Saúde": (30, ("86", "87")),
    "Serviços": (30, _divisoes(70, 82)),
    "Construção": (22, _divisoes(41, 43)),
    "Agronegócio": (22, _divisoes(1, 3)),
    "Logística": (15, _divisoes(49, 53)),
    "Serviços Financeiros": (15, _divisoes(64, 66)),
    "Jurídico": (15, ("691",)),
    "Educacional": (15, ("85",)),
    "Hotelaria": (15, ("55",)),
}


def digitos_cnae(cnae: str | None) -> str:
    """Só os dígitos do CNAE: "6911-7/01" -> "6911701"."""
    return "".join(c for c in (cnae or "") if c.isdigit())


def segmento_do_cnae(cnae: str | None) -> str | None:
    """Segmento da tabela R1 a que o CNAE pertence, ou None."""
    digitos = digitos_cnae(cnae)
    if len(digitos) < 2:
        return None
    for nome, (_, prefixos) in SEGMENTOS.items():
        if any(digitos.startswith(p) for p in prefixos):
            return nome
    return None


def _pontos_segmento(cnae: str | None) -> int:
    segmento = segmento_do_cnae(cnae)
    return SEGMENTOS[segmento][0] if segmento else 0


def pontos_cnae(principal: str | None, secundarios: tuple[str, ...] = ()) -> int:
    """R1: principal vale o segmento; secundário vale metade (para baixo); usa o maior."""
    candidatos = [_pontos_segmento(principal)]
    candidatos += [_pontos_segmento(s) // 2 for s in secundarios]
    return max(candidatos)


def analise_valida(analise: AnaliseContextual) -> bool:
    """R4: pontos inteiros de 0 a 30, de 2 a 5 tópicos e no máximo 3 alertas."""
    pontos_ok = (
        isinstance(analise.pontos, int)
        and not isinstance(analise.pontos, bool)
        and 0 <= analise.pontos <= 30
    )
    return pontos_ok and 2 <= len(analise.topicos) <= 5 and len(analise.alertas) <= 3
