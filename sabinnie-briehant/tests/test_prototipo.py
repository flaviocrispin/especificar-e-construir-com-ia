"""O protótipo (docs/prototipo/Main.dc.html) usa os mesmos dados e a mesma busca do código.

A busca do protótipo é JavaScript. O segundo teste executa essa busca com o Node.js
e compara o resultado com radar.busca.buscar, filtro por filtro.
"""
import itertools
import json
import re
import shutil
import subprocess
from datetime import date
from decimal import Decimal
from pathlib import Path

import pytest

from radar.busca import MACRORREGIOES, Filtros, buscar
from radar.dados_prospects import EMPRESAS_DEMO
from radar.regras import SEGMENTOS

RAIZ = Path(__file__).resolve().parent.parent
PROTOTIPO = RAIZ / "docs" / "prototipo" / "Main.dc.html"
EXECUTOR = RAIZ / "tests" / "prototipo" / "executar_busca.mjs"
REFERENCIA = date(2026, 12, 16)


def _base_do_prototipo() -> list[dict]:
    html = PROTOTIPO.read_text(encoding="utf-8")
    achado = re.search(r"const BASE=(\[\n.*?\n\]);", html, re.S)
    assert achado, "const BASE=[...] não encontrado no protótipo"
    return json.loads(achado.group(1))


def _node() -> str | None:
    return shutil.which("node") or next(
        (p for p in ("C:/Program Files/nodejs/node.exe",) if Path(p).exists()), None
    )


def test_base_do_prototipo_e_a_lista_de_demonstracao():
    base = _base_do_prototipo()
    assert len(base) == len(EMPRESAS_DEMO) == 30
    for p, e in zip(base, EMPRESAS_DEMO):
        assert re.sub(r"\D", "", p["cnpj"]) == e.cnpj
        assert (p["razao"], p["uf"], p["mun"]) == (e.nome, e.uf, e.municipio)
        assert p["porte"] == (e.porte.name if e.porte else None)
        assert p["sit"] == (e.situacao.value if e.situacao else None)
        cap = None if p["cap"] is None else Decimal(str(p["cap"]))
        assert cap == e.capital_social
        assert p["ab"] == (e.data_abertura.isoformat() if e.data_abertura else None)
        assert (p["p"] or {}).get("cod") == e.cnae_principal
        assert tuple(c["cod"] for c in p["s"]) == e.cnaes_secundarios
        if e.analise is None:
            assert p["ia"] is None
        else:
            assert (p["ia"]["pts"], tuple(p["ia"]["top"]), tuple(p["ia"]["al"])) == (
                e.analise.pontos, e.analise.topicos, e.analise.alertas)


def _combinacoes() -> list[dict]:
    regioes = ["", *MACRORREGIOES]
    ufs = ["", "SP", "DF", "ac", "RS"]
    segmentos = ["", *SEGMENTOS, "saude", "6201-5/01", "47", "9999", "Tecnologia", "constructor"]
    portes = [[], ["ME"], ["EPP"], ["DEMAIS"], ["EPP", "DEMAIS"], ["MEI"], ["Médio/Grande"]]
    municipios = ["", "Campinas", "  sao   paulo "]
    combos = [
        {"macrorregiao": r, "ufs": [u] if u else [], "municipio": m, "segmento_ou_cnae": s, "portes": p}
        for r, u, s, p, m in itertools.product(regioes, ufs, segmentos, portes, municipios)
    ]
    combos.append({"macrorregiao": "Todas", "ufs": ["SP", "mg"], "municipio": "Todos",
                   "segmento_ou_cnae": "Todos", "portes": ["Todos"]})
    return combos


@pytest.mark.skipif(_node() is None, reason="Node.js não instalado")
def test_busca_do_prototipo_da_o_mesmo_resultado_do_codigo():
    combos = _combinacoes()
    saida = subprocess.run(
        [_node(), str(EXECUTOR)], input=json.dumps(combos), capture_output=True,
        text=True, encoding="utf-8", check=True, timeout=120,
    )
    resultados_js = json.loads(saida.stdout)
    assert len(resultados_js) == len(combos) > 10_000
    for f, js in zip(combos, resultados_js):
        py = buscar(EMPRESAS_DEMO, Filtros(
            macrorregiao=f["macrorregiao"], ufs=tuple(f["ufs"]), municipio=f["municipio"],
            segmento_ou_cnae=f["segmento_ou_cnae"], portes=tuple(f["portes"])), REFERENCIA)
        esperado = {
            "ranking": [[a.empresa.cnpj, a.score_objetivo, a.score_contextual, a.score_aderencia,
                         a.faixa.value, a.ia_pendente] for a in py.resultado.ranking],
            "descartadas": [a.empresa.cnpj for a in py.resultado.descartadas_situacao],
            "incompletas": [a.empresa.cnpj for a in py.resultado.dados_incompletos],
            "avisos": list(py.avisos),
            "aproximado": py.aproximado,
        }
        assert js == esperado, f
        assert js["ranking"], f
