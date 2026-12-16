"""Demonstração no terminal: python -m radar --data-referencia AAAA-MM-DD."""
import argparse
import sys
from datetime import date

from radar.dados_prospects import EMPRESAS_DEMO
from radar.modelos import Avaliacao
from radar.score import gerar_resultado

# R9: nomes e descrições exibidos ao usuário.
DESCRICOES = (
    ("Score objetivo (Receita)",
     "Calculado por regra fixa com dados públicos da Receita Federal. Mesmos dados, mesmo resultado."),
    ("Score contextual (IA)",
     "Avaliado pela IA comparando a atividade da empresa com a solução ofertada. "
     "Veja os tópicos e alertas."),
    ("Score de aderência", "Objetivo + contextual."),
)


def _data(texto: str) -> date:
    try:
        return date.fromisoformat(texto)
    except ValueError:
        raise argparse.ArgumentTypeError(f"data inválida: {texto!r} (use AAAA-MM-DD)")


def _linha_ranking(posicao: int, a: Avaliacao) -> str:
    selo = "  [análise da IA pendente]" if a.ia_pendente else ""
    return (f"{posicao:>3}. {a.empresa.nome:<24} {a.faixa.value:<6} "
            f"objetivo {a.score_objetivo:>2} + contextual {a.score_contextual:>2} "
            f"= {a.score_aderencia:>3}{selo}")


def _composicao(a: Avaliacao) -> list[str]:
    linhas = [f"Composição — {a.empresa.nome} (CNPJ {a.empresa.cnpj})"]
    for item in a.itens:
        linhas.append(f"  {item.criterio:<18} {item.pontos:>2}/{item.maximo:<2}  fonte: {item.fonte}")
    linhas += [f"  Tópicos: {'; '.join(a.topicos) or '—'}",
               f"  Alertas: {'; '.join(a.alertas) or '—'}"]
    valores = (a.score_objetivo, a.score_contextual, a.score_aderencia)
    for (nome, descricao), valor in zip(DESCRICOES, valores):
        linhas.append(f"  {nome}: {valor} — {descricao}")
    linhas.append(f"  Faixa: {a.faixa.value}")
    return linhas


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m radar",
                                     description="Ranking de aderência da lista de demonstração.")
    parser.add_argument("--data-referencia", type=_data,
                        help="data de referência do cálculo, AAAA-MM-DD (obrigatória)")
    args = parser.parse_args(argv)
    if args.data_referencia is None:
        parser.error("A data de referência é obrigatória. Use --data-referencia AAAA-MM-DD.")

    r = gerar_resultado(EMPRESAS_DEMO, args.data_referencia)
    saida = [f"Radar de Aderência — referência {args.data_referencia:%d/%m/%Y}",
             f"{len(r.descartadas_situacao)} empresas descartadas (situação cadastral diferente de ATIVA)",
             f"{len(r.dados_incompletos)} empresas em dados incompletos a revisar", ""]
    if r.mensagem:
        saida.append(r.mensagem)
    saida.append("Ranking")
    saida += [_linha_ranking(i, a) for i, a in enumerate(r.ranking, start=1)]
    saida += ["", "Dados incompletos a revisar"]
    saida += [f"  {a.empresa.nome}: {'; '.join(a.motivos)}" for a in r.dados_incompletos]
    if r.ranking:
        saida += [""] + _composicao(r.ranking[0])
    print("\n".join(saida))
    return 0


if __name__ == "__main__":
    sys.exit(main())
