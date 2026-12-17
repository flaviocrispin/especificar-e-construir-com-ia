"""Operações sobre a lista de entregas: funções puras, que devolvem uma lista nova."""

import dataclasses
from datetime import datetime, timedelta

from prazos.datas import FUSO, JANELA_DIAS, ler_data, ler_horario
from prazos.modelo import EntradaInvalida, Entrega, chave_texto


def concluir(entregas: list[Entrega], id: int) -> tuple[list[Entrega], Entrega]:
    """Marca a entrega #id como concluída. Ela não é apagada: continua na lista com done=True."""
    for posicao, entrega in enumerate(entregas):
        if entrega.id != id:
            continue
        if entrega.done:
            raise EntradaInvalida(f"Entrega #{id} já está concluída.")
        concluida = dataclasses.replace(entrega, done=True)
        novas = [*entregas[:posicao], concluida, *entregas[posicao + 1 :]]
        return novas, concluida
    raise EntradaInvalida(
        f"Entrega #{id} não encontrada. Veja os números na visão: python -m prazos"
    )


def registrar(
    entregas: list[Entrega],
    materia: str,
    titulo: str,
    data: str,
    hora: str | None,
    agora: datetime,
) -> tuple[list[Entrega], Entrega, list[str]]:
    """Registra uma entrega. Devolve a nova lista, a nova entrega e os avisos da confirmação.

    Confere, nesta ordem, a matéria, o título, a data e o horário; o primeiro erro interrompe.
    """
    materia, titulo = materia.strip(), titulo.strip()
    if not materia:
        raise EntradaInvalida("A matéria não pode ficar em branco.")
    if not titulo:
        raise EntradaInvalida("O título não pode ficar em branco.")
    prazo = datetime.combine(ler_data(data, agora), ler_horario(hora), tzinfo=FUSO)

    for e in entregas:
        if (
            not e.done  # duplicata só conta entre pendentes (CA33)
            and chave_texto(e.courseName) == chave_texto(materia)
            and chave_texto(e.title) == chave_texto(titulo)
            and e.dueAt == prazo
        ):
            raise EntradaInvalida(f"Essa entrega já está registrada (#{e.id}).")

    nova = Entrega(
        id=max((e.id for e in entregas), default=0) + 1,  # nunca reaproveita um número
        title=titulo,
        dueAt=prazo,
        courseName=materia,
    )
    return [*entregas, nova], nova, _avisos(prazo, agora)


def _avisos(prazo: datetime, agora: datetime) -> list[str]:
    """Avisos da confirmação: prazo que já passou, ou prazo depois da janela de 7 dias."""
    if prazo < agora:
        return ["Atenção: este prazo já passou."]
    hoje = agora.astimezone(FUSO).date()
    dias = (prazo.date() - hoje).days  # dias de calendário, como na visão
    if dias <= JANELA_DIAS:
        return []
    entrada = prazo.date() - timedelta(days=JANELA_DIAS)
    quando = entrada.strftime("%d/%m") if entrada.year == hoje.year else entrada.strftime("%d/%m/%Y")
    return [f"Vence daqui a {dias} dias; aparecerá na visão a partir de {quando}."]
