"""Busca por filtros sobre a lista de demonstração (docs/spec.md, 2.8).

A busca só SELECIONA empresas e chama gerar_resultado. Ela nunca cria nem altera
uma Empresa (invariante 10).
"""
import unicodedata
from collections.abc import Iterable
from dataclasses import dataclass, replace
from datetime import date

from radar.modelos import Empresa, Porte, Resultado
from radar.regras import SEGMENTOS, digitos_cnae, segmento_do_cnae
from radar.score import gerar_resultado

# Tabela fixa das macrorregiões (spec 2.8).
MACRORREGIOES: dict[str, tuple[str, ...]] = {
    "Norte": ("AC", "AM", "AP", "PA", "RO", "RR", "TO"),
    "Nordeste": ("AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"),
    "Centro-Oeste": ("DF", "GO", "MS", "MT"),
    "Sudeste": ("ES", "MG", "RJ", "SP"),
    "Sul": ("PR", "RS", "SC"),
}
_REGIAO_DA_UF = {uf: regiao for regiao, ufs in MACRORREGIOES.items() for uf in ufs}
_TODOS = {"", "todos", "todas"}


def normalizar(texto: str | None) -> str:
    """R11: sem acentos, minúsculas e espaços colapsados."""
    sem_acento = "".join(
        c for c in unicodedata.normalize("NFKD", texto or "") if not unicodedata.combining(c)
    )
    return " ".join(sem_acento.lower().split())


def macrorregiao_da_uf(uf: str | None) -> str | None:
    """Macrorregião de uma sigla de UF, ou None se a sigla não existe."""
    return _REGIAO_DA_UF.get(normalizar(uf).upper())


# R11: nomes aceitos para macrorregião, segmento e porte, já normalizados.
_REGIOES = {normalizar(r): r for r in MACRORREGIOES} | {"centro oeste": "Centro-Oeste"}
_SEGMENTOS = {normalizar(s): s for s in SEGMENTOS} | {
    normalizar(s.split(" (")[0]): s for s in SEGMENTOS if " (" in s
}
_PORTES = {
    "mei": Porte.ME, "me": Porte.ME, "micro": Porte.ME, "microempresa": Porte.ME,
    "epp": Porte.EPP, "pequena": Porte.EPP,
    "demais": Porte.DEMAIS, "medio": Porte.DEMAIS, "grande": Porte.DEMAIS,
    "medio e grande": Porte.DEMAIS, "medio/grande": Porte.DEMAIS, "media": Porte.DEMAIS,
}


@dataclass(frozen=True)
class Filtros:
    """Filtros de busca (R10). Todos opcionais; vazio ou "Todos/Todas" não restringe."""
    macrorregiao: str | None = None
    ufs: tuple[str, ...] = ()
    municipio: str | None = None
    segmento_ou_cnae: str | None = None
    portes: tuple[str, ...] = ()


@dataclass(frozen=True)
class ResultadoBusca:
    resultado: Resultado
    filtros_usados: Filtros
    avisos: tuple[str, ...] = ()
    aproximado: bool = False


def _vazio(valor: str | None) -> bool:
    return normalizar(valor) in _TODOS


def _limpar(f: Filtros) -> Filtros:
    """Tira "Todos/Todas" e vazios, para que só sobrem filtros que restringem."""
    return Filtros(
        macrorregiao=None if _vazio(f.macrorregiao) else f.macrorregiao,
        ufs=tuple(u for u in f.ufs if not _vazio(u)),
        municipio=None if _vazio(f.municipio) else f.municipio,
        segmento_ou_cnae=None if _vazio(f.segmento_ou_cnae) else f.segmento_ou_cnae,
        portes=tuple(p for p in f.portes if not _vazio(p)),
    )


def _e_codigo_cnae(valor: str) -> bool:
    return digitos_cnae(valor) != "" and all(c.isdigit() or c in ".-/ " for c in valor.strip())


def _atende(e: Empresa, f: Filtros) -> bool:
    """R10: a empresa atende a TODOS os filtros informados."""
    if f.macrorregiao and macrorregiao_da_uf(e.uf) != _REGIOES.get(normalizar(f.macrorregiao)):
        return False
    if f.ufs and normalizar(e.uf).upper() not in {normalizar(u).upper() for u in f.ufs}:
        return False
    if f.municipio and normalizar(e.municipio) != normalizar(f.municipio):
        return False
    if f.portes and e.porte not in {_PORTES.get(normalizar(p)) for p in f.portes}:
        return False
    if f.segmento_ou_cnae:
        cnaes = [c for c in (e.cnae_principal, *e.cnaes_secundarios) if c]
        if _e_codigo_cnae(f.segmento_ou_cnae):
            prefixo = digitos_cnae(f.segmento_ou_cnae)
            if not any(digitos_cnae(c).startswith(prefixo) for c in cnaes):
                return False
        else:
            alvo = _SEGMENTOS.get(normalizar(f.segmento_ou_cnae))
            if alvo is None or alvo not in {segmento_do_cnae(c) for c in cnaes}:
                return False
    return True


def _coerencia_uf_regiao(f: Filtros) -> tuple[Filtros, tuple[str, ...]]:
    """R12: se alguma UF não pertence à macrorregião informada, vale a UF."""
    if not (f.macrorregiao and f.ufs):
        return f, ()
    regiao = _REGIOES.get(normalizar(f.macrorregiao), f.macrorregiao)
    fora = [u for u in f.ufs if macrorregiao_da_uf(u) not in (None, regiao)]
    if not fora:
        return f, ()
    partes = ", ".join(
        f"UF {normalizar(u).upper()} pertence ao {macrorregiao_da_uf(u)}" for u in fora
    )
    return replace(f, macrorregiao=None), (f"{partes}; macrorregião {regiao} desconsiderada",)


# --- R13: passos de relaxamento, na ordem da spec ------------------------------
# Cada passo devolve (filtros relaxados, aviso) ou None quando não se aplica.

def _sem_municipio(f: Filtros):
    if not f.municipio:
        return None
    return (replace(f, municipio=None),
            f"Nenhuma empresa no ranking para município {f.municipio.strip()}; "
            "filtro de município removido")


def _sem_porte(f: Filtros):
    if not f.portes:
        return None
    desconhecidos = [p for p in f.portes if normalizar(p) not in _PORTES]
    if desconhecidos:
        aviso = f"porte '{desconhecidos[0].strip()}' não reconhecido; filtro de porte removido"
    else:
        aviso = (f"Nenhuma empresa no ranking para porte {', '.join(p.strip() for p in f.portes)}; "
                 "filtro de porte removido")
    return replace(f, portes=()), aviso


def _uf_vira_regiao(f: Filtros):
    if not f.ufs:
        return None
    siglas = [normalizar(u).upper() for u in f.ufs]
    regioes = sorted({macrorregiao_da_uf(u) for u in siglas} - {None})
    if not regioes:
        return (replace(f, ufs=()),
                f"UF '{f.ufs[0].strip()}' não reconhecida; filtro de UF removido")
    aviso = (f"Nenhuma empresa no ranking para UF {', '.join(siglas)}; "
             f"UF trocada pela macrorregião {', '.join(regioes)}")
    if len(regioes) == 1:
        return replace(f, ufs=(), macrorregiao=regioes[0]), aviso
    expandidas = tuple(uf for r in regioes for uf in MACRORREGIOES[r])
    return replace(f, ufs=expandidas, macrorregiao=None), aviso


def _sem_regiao(f: Filtros):
    if f.macrorregiao:
        if normalizar(f.macrorregiao) not in _REGIOES:
            aviso = (f"macrorregião '{f.macrorregiao.strip()}' não reconhecida; "
                     "filtro de macrorregião removido")
        else:
            aviso = (f"Nenhuma empresa no ranking para macrorregião "
                     f"{_REGIOES[normalizar(f.macrorregiao)]}; filtro de macrorregião removido")
        return replace(f, macrorregiao=None, ufs=()), aviso
    if f.ufs:  # UFs que o passo anterior expandiu para várias macrorregiões
        regioes = sorted({macrorregiao_da_uf(u) for u in f.ufs} - {None})
        return (replace(f, ufs=()),
                f"Nenhuma empresa no ranking para macrorregião {', '.join(regioes)}; "
                "filtro de macrorregião removido")
    return None


def _cnae_vira_segmento(f: Filtros):
    if not (f.segmento_ou_cnae and _e_codigo_cnae(f.segmento_ou_cnae)):
        return None
    segmento = segmento_do_cnae(f.segmento_ou_cnae)
    if segmento is None:
        return None
    return (replace(f, segmento_ou_cnae=segmento),
            f"Nenhuma empresa no ranking para CNAE {digitos_cnae(f.segmento_ou_cnae)}; "
            f"CNAE trocado pelo segmento {segmento}")


def _sem_segmento(f: Filtros):
    if not f.segmento_ou_cnae:
        return None
    valor = f.segmento_ou_cnae.strip()
    if _e_codigo_cnae(valor):
        aviso = (f"Nenhuma empresa no ranking para CNAE {digitos_cnae(valor)}; "
                 "filtro de CNAE removido")
    elif normalizar(valor) not in _SEGMENTOS:
        aviso = f"segmento '{valor}' não reconhecido; filtro de segmento removido"
    else:
        aviso = (f"Nenhuma empresa no ranking para segmento {_SEGMENTOS[normalizar(valor)]}; "
                 "filtro de segmento removido")
    return replace(f, segmento_ou_cnae=None), aviso


_PASSOS = (_sem_municipio, _sem_porte, _uf_vira_regiao, _sem_regiao,
           _cnae_vira_segmento, _sem_segmento)


def buscar(empresas: Iterable[Empresa], filtros: Filtros, referencia: date) -> ResultadoBusca:
    """Seleciona as empresas que atendem aos filtros e gera o resultado (R7).

    Se nenhuma empresa chegar ao ranking, relaxa os filtros na ordem da R13,
    com um aviso por passo aplicado (invariante 11).
    """
    lista = tuple(empresas)
    f, avisos = _coerencia_uf_regiao(_limpar(filtros))
    avisos = list(avisos)
    aproximado = False
    resultado = gerar_resultado([e for e in lista if _atende(e, f)], referencia)
    for passo in _PASSOS:
        if resultado.ranking:
            break
        relaxado = passo(f)
        if relaxado is None:
            continue
        f, aviso = relaxado
        avisos.append(aviso)
        aproximado = True
        resultado = gerar_resultado([e for e in lista if _atende(e, f)], referencia)
    return ResultadoBusca(resultado=resultado, filtros_usados=f,
                          avisos=tuple(avisos), aproximado=aproximado)
