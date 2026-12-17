"""Linha de comando: a única parte que lê o relógio e imprime."""

import argparse
from datetime import datetime, timezone
from pathlib import Path

from prazos import armazenamento
from prazos.agrupamento import agrupar, formatar
from prazos.datas import ler_agora


def _relogio_do_computador() -> datetime:
    return datetime.now(timezone.utc)  # a agrupar converte para o horário da Bahia


class ParserEmPortugues(argparse.ArgumentParser):
    """ArgumentParser do organizador. Os erros de uso em português chegam na T18."""


def _criar_parser() -> ParserEmPortugues:
    parser = ParserEmPortugues(
        prog="prazos",
        description=(
            "Organizador de prazos da faculdade. Sem comando, mostra o que está atrasado, "
            "o que vence hoje e o que vence nos próximos 7 dias."
        ),
    )
    parser.add_argument(
        "--arquivo",
        metavar="CAMINHO",
        type=Path,
        default=armazenamento.CAMINHO_PADRAO,
        help="usa outro arquivo de entregas no lugar do prazos.json",
    )
    parser.add_argument(
        "--agora",
        metavar='"DD/MM/AAAA HH:MM"',
        help="finge que agora é esta data e hora (para a demonstração)",
    )
    parser.add_argument("--debug", action="store_true", help="mostra o erro técnico completo")
    return parser


def main(argv: list[str] | None = None, relogio=None) -> int:
    """Roda um comando e devolve o código de saída (0 deu certo)."""
    args = _criar_parser().parse_args(argv)
    relogio = relogio or _relogio_do_computador
    agora = ler_agora(args.agora) if args.agora else relogio()

    entregas = armazenamento.ler(args.arquivo)
    print(formatar(agrupar(entregas, agora), agora))
    return 0
