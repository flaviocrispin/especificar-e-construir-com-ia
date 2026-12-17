import json
from pathlib import Path

from prazos.modelo import ArquivoIlegivel, Entrega, de_dict

# Na raiz do projeto (prazos/ -> projeto-final/), qualquer que seja a pasta atual.
CAMINHO_PADRAO = Path(__file__).resolve().parent.parent / "prazos.json"

VERSAO = 1


def ler(caminho: Path) -> list[Entrega]:
    """Entregas guardadas no arquivo. Sem arquivo, nenhuma entrega; nunca altera o arquivo."""
    try:
        # utf-8-sig: aceita o BOM que o Bloco de Notas e o PowerShell 5.1 podem gravar.
        texto = caminho.read_text(encoding="utf-8-sig")
    except FileNotFoundError:
        return []
    except (OSError, UnicodeDecodeError) as erro:  # pasta, sem permissão, não é texto
        raise ArquivoIlegivel(caminho) from erro

    try:
        conteudo = json.loads(texto)
        if not isinstance(conteudo, dict) or conteudo.get("versao") != VERSAO:
            raise ValueError("formato desconhecido")
        entregas = conteudo["entregas"]
        if not isinstance(entregas, list):
            raise TypeError("entregas precisa ser uma lista")
        return [de_dict(d) for d in entregas]
    except (ValueError, KeyError, TypeError) as erro:  # JSONDecodeError é ValueError
        raise ArquivoIlegivel(caminho) from erro
