"""Roda a listagem: `python -m desapega.web`, dentro de MVP 1.0/.

Abra http://localhost:8000/ no navegador. Ctrl+C encerra.
"""

import argparse
import logging
from pathlib import Path

from desapega.dados.repositorio_json import RepositorioJSON
from desapega.web.servidor import criar_servidor
from desapega.web.sessao import UsuarioAtual, ninguem_logado

SEED = Path(__file__).resolve().parents[2] / "dados" / "anuncios.json"
USUARIO_DEMO = UsuarioAtual(id="u-demo")


def opcoes(argv: list[str]) -> dict:
    parser = argparse.ArgumentParser(prog="python -m desapega.web", description=__doc__)
    parser.add_argument("--porta", type=int, default=8000)
    parser.add_argument("--dados", type=Path, default=SEED, help="arquivo de anúncios")
    parser.add_argument(
        "--demo-logado",
        action="store_true",
        help="[SUPOSIÇÃO - VALIDAR] simula uma pessoa logada, só para a demonstração; "
             "o login é de outra spec",
    )
    args = parser.parse_args(argv)
    if args.demo_logado:
        def usuario_atual(requisicao):
            return USUARIO_DEMO
    else:
        usuario_atual = ninguem_logado
    return {
        "repositorio": RepositorioJSON(args.dados),
        "usuario_atual": usuario_atual,
        "porta": args.porta,
    }


def main(argv: list[str] | None = None) -> None:
    import sys

    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    o = opcoes(sys.argv[1:] if argv is None else argv)
    servidor = criar_servidor(o["repositorio"], usuario_atual=o["usuario_atual"], porta=o["porta"])
    print(f"Desapega Aí rodando em http://localhost:{o['porta']}/  (Ctrl+C encerra)")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        servidor.server_close()


if __name__ == "__main__":
    main()
