"""Linha de comando: a única parte que lê o relógio e imprime."""

import argparse
import re
import shlex
import sys
import traceback
from datetime import datetime, timezone
from pathlib import Path

from prazos import armazenamento
from prazos.agrupamento import agrupar, formatar
from prazos.datas import FUSO, ler_agora
from prazos.modelo import ArquivoIlegivel, EntradaInvalida
from prazos.operacoes import concluir, registrar
from prazos.tela import TELA

COMANDOS = ("registrar", "concluir")
COMANDOS_DO_PROMPT = ("ver", "concluir", "registrar", "sair")
PROMPT = "prazos> "

# Nome do argumento no argparse -> como a mensagem de "Faltou informar ..." fala dele (CA38).
O_QUE_FALTOU = {
    "materia": "a matéria",
    "titulo": "o título",
    "data": "a data",
    "numero": "o número da entrega",
}

MENSAGEM_ARQUIVO_ILEGIVEL = (
    "Não foi possível ler o arquivo de entregas:\n"
    "  {caminho}\n"
    "Ele não foi alterado. Abra-o num editor de texto para corrigir, "
    "ou peça ajuda mostrando este arquivo."
)


class ErroDeUso(Exception):
    """Comando digitado de um jeito que a aplicação não entende (código de saída 2)."""

    def __init__(self, mensagem: str):
        super().__init__(mensagem)
        self.mensagem = mensagem


class ParserEmPortugues(argparse.ArgumentParser):
    """ArgumentParser que troca o "usage: ... error: ..." em inglês por mensagens em português."""

    def error(self, message: str):
        comando = re.search(r"invalid choice: '([^']*)'", message)
        if comando:
            raise ErroDeUso(
                f'Comando desconhecido: "{comando.group(1)}". '
                f"Os comandos são {' e '.join(COMANDOS)}. Exemplos no README."
            )
        faltou = re.search(r"the following arguments are required: ([^,\s]+)", message)
        if faltou and faltou.group(1) in O_QUE_FALTOU:
            raise ErroDeUso(f"Faltou informar {O_QUE_FALTOU[faltou.group(1)]}. Exemplos no README.")
        raise ErroDeUso("Não entendi o comando. Exemplos no README.")


def _relogio_do_computador() -> datetime:
    return datetime.now(timezone.utc)  # a agrupar converte para o horário da Bahia


def _opcoes_globais() -> argparse.ArgumentParser:
    """Opções que valem antes ou depois do comando.

    Ficam num parser-pai, usado pelo principal e pelos subcomandos. Com default=SUPPRESS,
    uma opção só entra no resultado se for digitada, e a digitada antes do comando não é
    apagada pelo subcomando. Os valores padrão são preenchidos em main.
    """
    opcoes = argparse.ArgumentParser(add_help=False)
    opcoes.add_argument(
        "-h", "--help", action="help", default=argparse.SUPPRESS, help="mostra esta ajuda"
    )
    opcoes.add_argument(
        "--arquivo",
        metavar="CAMINHO",
        type=Path,
        default=argparse.SUPPRESS,
        help="usa outro arquivo de entregas no lugar do prazos.json",
    )
    opcoes.add_argument(
        "--agora",
        metavar='"DD/MM/AAAA HH:MM"',
        default=argparse.SUPPRESS,
        help="finge que agora é esta data e hora (para a demonstração)",
    )
    opcoes.add_argument(
        "--debug",
        action="store_true",
        default=argparse.SUPPRESS,
        help="mostra o erro técnico completo",
    )
    return opcoes


def _criar_parser() -> ParserEmPortugues:
    opcoes = _opcoes_globais()
    parser = ParserEmPortugues(
        prog="prazos",
        description=(
            "Organizador de prazos da faculdade. Sem comando, mostra o que está atrasado, "
            "o que vence hoje e o que vence nos próximos 7 dias."
        ),
        parents=[opcoes],
        add_help=False,
    )

    comandos = parser.add_subparsers(dest="comando")  # os subcomandos herdam ParserEmPortugues
    registrar = comandos.add_parser(
        "registrar",
        parents=[opcoes],
        add_help=False,
        help="registra uma entrega: matéria, título, data e, se quiser, --hora",
    )
    registrar.add_argument("materia", help='nome da matéria; use aspas se tiver espaço, ex.: "Cálculo II"')
    registrar.add_argument("titulo", help='nome da entrega; use aspas se tiver espaço, ex.: "Lista 3"')
    registrar.add_argument("data", help="DD/MM/AAAA ou DD/MM")
    registrar.add_argument("--hora", metavar="HH:MM", help="horário-limite; sem ele, vale até 23:59")
    parser_concluir = comandos.add_parser(
        "concluir",
        parents=[opcoes],
        add_help=False,
        help="marca uma entrega como concluída pelo número (#)",
    )
    parser_concluir.add_argument(
        "numero", type=int, help="o número da entrega, como aparece na visão"
    )
    comandos.add_parser(
        "interativo",
        parents=[opcoes],
        add_help=False,
        help="abre a tela de abertura e um prompt para ver, concluir e registrar",
    )
    return parser


def main(argv: list[str] | None = None, relogio=None, entrada=input) -> int:
    """Roda um comando e devolve o código de saída: 0 deu certo, 1 erro de entrada ou de
    arquivo, 2 erro de uso. Sem --debug, nenhum erro mostra traceback."""
    argumentos = sys.argv[1:] if argv is None else argv
    debug = "--debug" in argumentos  # lido antes, porque o erro pode vir da própria leitura
    try:
        args = _criar_parser().parse_args(argumentos)
        arquivo = getattr(args, "arquivo", armazenamento.CAMINHO_PADRAO)
        agora = _agora(getattr(args, "agora", None), relogio or _relogio_do_computador)
        if args.comando == "interativo":
            return _modo_interativo(_opcoes_de_abertura(args, debug), relogio, entrada)
        entregas = armazenamento.ler(arquivo)  # arquivo ilegível: nada é gravado
        if args.comando == "registrar":
            novas, nova, avisos = registrar(
                entregas, args.materia, args.titulo, args.data, args.hora, agora
            )
            armazenamento.salvar(arquivo, novas)
            print(f"Entrega registrada: #{nova.id} [{nova.courseName}] {nova.title}, "
                  f"{_data_da_confirmacao(nova.dueAt, agora)}")
            for aviso in avisos:
                print(aviso)
            return 0
        if args.comando == "concluir":
            novas, concluida = concluir(entregas, args.numero)
            armazenamento.salvar(arquivo, novas)
            print(f"Entrega #{concluida.id} concluída: [{concluida.courseName}] {concluida.title}")
            return 0
        print(formatar(agrupar(entregas, agora), agora))
        return 0
    except ErroDeUso as erro:
        _mostrar_erro(erro.mensagem, debug)
        return 2
    except EntradaInvalida as erro:  # entrada que a regra de negócio recusa: nada é gravado
        _mostrar_erro(erro.mensagem, debug)
        return 1
    except ArquivoIlegivel as erro:
        _mostrar_erro(MENSAGEM_ARQUIVO_ILEGIVEL.format(caminho=erro.caminho), debug)
        return 1


def _opcoes_de_abertura(args: argparse.Namespace, debug: bool) -> list[str]:
    """As opções digitadas ao abrir o modo interativo, para repetir em cada comando do prompt."""
    opcoes = []
    if hasattr(args, "arquivo"):
        opcoes += ["--arquivo", str(args.arquivo)]
    if hasattr(args, "agora"):
        opcoes += ["--agora", args.agora]
    if debug:
        opcoes.append("--debug")
    return opcoes


def _modo_interativo(opcoes: list[str], relogio, entrada) -> int:
    """Lê comandos no prompt até "sair". Cada linha roda pelo main, como um comando avulso."""
    print(TELA)
    while True:
        try:
            linha = entrada(PROMPT)
        except (EOFError, KeyboardInterrupt):  # Ctrl+Z/Ctrl+D ou Ctrl+C
            print()
            return 0
        try:
            palavras = shlex.split(linha)
        except ValueError:  # aspas sem fechar
            print("Não entendi o comando: faltou fechar as aspas.", file=sys.stderr)
            print()
            continue
        if not palavras:
            continue
        comando = palavras[0].casefold()
        if comando == "sair":
            return 0
        if comando not in COMANDOS_DO_PROMPT:
            print(
                f'Comando desconhecido: "{palavras[0]}". '
                "No modo interativo, os comandos são ver, concluir, registrar e sair.",
                file=sys.stderr,
            )
            print()
            continue
        palavras = [] if comando == "ver" else [comando, *palavras[1:]]
        try:
            main([*opcoes, *palavras], relogio)
        except SystemExit:  # o -h do argparse encerra; no prompt, só mostra a ajuda
            pass
        print()  # linha em branco antes do próximo prompt


def _data_da_confirmacao(prazo: datetime, agora: datetime) -> str:
    """DD/MM às HH:MM, com o ano só quando é diferente do ano do "agora" (protótipo, seção 5)."""
    mesmo_ano = prazo.year == agora.astimezone(FUSO).year
    return prazo.strftime("%d/%m às %H:%M" if mesmo_ano else "%d/%m/%Y às %H:%M")


def _agora(texto: str | None, relogio) -> datetime:
    if texto is None:
        return relogio()
    try:
        return ler_agora(texto)
    except EntradaInvalida as erro:  # opção mal digitada é erro de uso (código 2)
        raise ErroDeUso(erro.mensagem) from erro


def _mostrar_erro(mensagem: str, debug: bool) -> None:
    print(mensagem, file=sys.stderr)
    if debug:
        print(file=sys.stderr)
        traceback.print_exc()  # chamado dentro do except: mostra o erro que está sendo tratado
