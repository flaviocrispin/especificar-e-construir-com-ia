"""Identificador estável de um alerta, usado para não duplicá-lo no reprocessamento (H13, TD-10)."""
import hashlib

# Na R1 o fornecedor de cobertura continua participando; incluir as cotações criaria
# um alerta novo a cada cotação perdida. Por isso há um único alerta R1 por fornecedor.
_REGRAS_SEM_COTACOES = {"R1"}


def gerar_fingerprint(regra: str, fornecedores, cotacoes) -> str:
    """sha256 de "regra|fornecedores ordenados|cotações ordenadas" (cotações vazias na R1)."""
    chave_cotacoes = () if regra in _REGRAS_SEM_COTACOES else cotacoes
    texto = f"{regra}|{','.join(sorted(fornecedores))}|{','.join(sorted(chave_cotacoes))}"
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()
