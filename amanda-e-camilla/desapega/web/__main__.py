"""Roda a listagem: `python -m desapega.web`, dentro de amanda-e-camilla/.

Abra http://localhost:8000/ no navegador. Ctrl+C encerra.

O login é de outra spec. Por decisão da dupla (16/12/2026), no MVP a pessoa é
considerada logada, para que o fluxo completo funcione. `--sem-login` mostra
como fica sem login: tudo leva para /entrar (CS02).
"""

import argparse
import logging
from pathlib import Path

from desapega.dados.repositorio_json import RepositorioJSON
from desapega.web.servidor import criar_servidor
from desapega.web.sessao import UsuarioAtual, ninguem_logado

SEED = Path(__file__).resolve().parents[2] / "dados" / "anuncios.json"
USUARIO_MVP = UsuarioAtual(id="u-mvp")


def opcoes(argv: list[str]) -> dict:
    parser = argparse.ArgumentParser(prog="python -m desapega.web", description=__doc__)
    parser.add_argument("--porta", type=int, default=8000)
    parser.add_argument("--dados", type=Path, default=SEED, help="arquivo de anúncios")
    parser.add_argument(
        "--sem-login",
        action="store_true",
        help="ninguém logado: \"/\" e \"Achados\" levam para o login (CS02)",
    )
    args = parser.parse_args(argv)
    if args.sem_login:
        usuario_atual = ninguem_logado
    else:
        def usuario_atual(requisicao):
            return USUARIO_MVP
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
