"""CNPJ: normalização, validação e formatação (SPEC-002)."""

_DIGITOS = "0123456789"
_PESOS_PRIMEIRO = (5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2)
_PESOS_SEGUNDO = (6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2)


def normalizar(texto: str) -> str:
    """Mantém só os dígitos de 0 a 9 do texto digitado."""
    return "".join(c for c in texto if c in _DIGITOS)


def _digito_verificador(digitos: str, pesos: tuple[int, ...]) -> str:
    resto = sum(int(d) * p for d, p in zip(digitos, pesos)) % 11
    return "0" if resto < 2 else str(11 - resto)


def eh_valido(digitos: str) -> bool:
    """Exige 14 dígitos de 0 a 9, recusa sequência repetida e confere os dois dígitos verificadores."""
    if any(c not in _DIGITOS for c in digitos):
        return False
    if len(digitos) != 14:
        return False
    if len(set(digitos)) == 1:
        return False
    base = digitos[:12]
    primeiro = _digito_verificador(base, _PESOS_PRIMEIRO)
    segundo = _digito_verificador(base + primeiro, _PESOS_SEGUNDO)
    return digitos[12:] == primeiro + segundo


def formatar(digitos: str) -> str:
    """Devolve 00.000.000/0000-00 com 14 dígitos; caso contrário, os dígitos como estão."""
    if len(digitos) != 14:
        return digitos
    return f"{digitos[:2]}.{digitos[2:5]}.{digitos[5:8]}/{digitos[8:12]}-{digitos[12:]}"
