"""Limites fixos das regras, idênticos aos de docs/prd.md (Premissas).

Mudar um valor aqui exige mudar o PRD e a cópia no AGENTS.md no mesmo commit (TD-08).
"""
from decimal import Decimal

# R1: proposta de cobertura
R1_MIN_PARTICIPACOES = 5
R1_PROPORCAO_MINIMA = Decimal("0.80")
R1_FAIXA_MIN = Decimal("0.05")  # inclusivo
R1_FAIXA_MAX = Decimal("0.20")  # inclusivo

# R2: rodízio de vencedores
R2_MIN_COTACOES = 6
R2_MIN_FORNECEDORES = 3

# R3: preços próximos demais
R3_MIN_PROPOSTAS = 3
R3_CV_MAXIMO = Decimal("0.01")  # o alerta exige CV estritamente menor
