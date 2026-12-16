"""Testes da busca por filtros (spec 2.8). Valores esperados do docs/plano.md, seção 10."""
import pytest

from radar.busca import MACRORREGIOES, macrorregiao_da_uf


# --- UF -> macrorregião --------------------------------------------------------

@pytest.mark.parametrize(
    "uf, regiao",
    [("DF", "Centro-Oeste"), ("sp", "Sudeste"), (" ba ", "Nordeste"),
     ("AM", "Norte"), ("RS", "Sul"), ("XX", None), ("", None), (None, None)],
)
def test_macrorregiao_da_uf(uf, regiao):
    assert macrorregiao_da_uf(uf) == regiao


def test_as_27_ufs_estao_em_exatamente_uma_macrorregiao():
    todas = [uf for ufs in MACRORREGIOES.values() for uf in ufs]
    assert len(todas) == 27
    assert len(set(todas)) == 27
    assert set(MACRORREGIOES) == {"Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"}
