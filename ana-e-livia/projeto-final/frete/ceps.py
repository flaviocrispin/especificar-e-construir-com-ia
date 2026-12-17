"""Base local de CEPs existentes, consultada sem serviço externo.

O arquivo é uma lista JSON de faixas [inicial, final], como
[["01000-000", "09999-999"], ...]. A origem dos dados reais ainda está em
aberto (decisão 3 do plano): o código não depende dela.
"""

import json
from pathlib import Path

from frete.unidades import ler_cep


class BaseCeps:
    def __init__(self, faixas):
        """faixas: pares (inicial, final) de CEPs como inteiros, limites inclusos."""
        self.faixas = [(ini, fim) for ini, fim in faixas]

    @classmethod
    def carregar(cls, caminho):
        dados = json.loads(Path(caminho).read_text(encoding="utf-8"))
        return cls(
            (ler_cep(ini, campo="ceps"), ler_cep(fim, campo="ceps")) for ini, fim in dados
        )

    def existe(self, cep):
        return any(ini <= cep <= fim for ini, fim in self.faixas)
