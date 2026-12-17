"""Roteiro da demonstração (objetivo O1 do PRD).

Os gabaritos abaixo foram escritos à mão, a partir da jornada da SPEC-002 (seção 2),
antes de o roteiro rodar pela primeira vez.
"""

import json
from pathlib import Path

from prazos.cli import main

ROTEIRO = Path(__file__).resolve().parent.parent / "demo" / "roteiro.json"
ARGUMENTOS = ["--agora", "08/12/2026 10:00"]

GABARITO_INICIO = (
    "2 atrasadas, 1 para hoje\n"
    "\n"
    "ATRASADAS\n"
    "  #1 [Cálculo II] Lista 3, 07/12 às 23:59, venceu há 1 dia\n"
    "  #2 [Física I] Relatório 1, 08/12 às 09:00, venceu há 1 hora\n"
    "\n"
    "HOJE\n"
    "  #3 [Português] Resumo, até 18:00\n"
    "\n"
    "PRÓXIMOS 7 DIAS\n"
    "  #4 [Algoritmos] Seminário, 12/12 às 23:59, em 4 dias\n"
)

# Passo 3 da jornada: a Lista 3 (#1) foi concluída.
GABARITO_DEPOIS_DE_CONCLUIR_A_1 = (
    "1 atrasada, 1 para hoje\n"
    "\n"
    "ATRASADAS\n"
    "  #2 [Física I] Relatório 1, 08/12 às 09:00, venceu há 1 hora\n"
    "\n"
    "HOJE\n"
    "  #3 [Português] Resumo, até 18:00\n"
    "\n"
    "PRÓXIMOS 7 DIAS\n"
    "  #4 [Algoritmos] Seminário, 12/12 às 23:59, em 4 dias\n"
)


def test_roteiro_da_demonstracao_bate_com_o_gabarito(capsys):
    codigo = main([*ARGUMENTOS, "--arquivo", str(ROTEIRO)])

    assert codigo == 0
    assert capsys.readouterr().out == GABARITO_INICIO


def test_roteiro_depois_de_concluir_a_lista_3_bate_com_o_gabarito(tmp_path, capsys):
    # Simula a edição feita à mão na demonstração ("done": true na #1),
    # sem tocar no roteiro original.
    conteudo = json.loads(ROTEIRO.read_text(encoding="utf-8"))
    for entrega in conteudo["entregas"]:
        if entrega["id"] == 1:
            entrega["done"] = True
    copia = tmp_path / "roteiro.json"
    copia.write_text(json.dumps(conteudo, ensure_ascii=False), encoding="utf-8")

    codigo = main([*ARGUMENTOS, "--arquivo", str(copia)])

    assert codigo == 0
    assert capsys.readouterr().out == GABARITO_DEPOIS_DE_CONCLUIR_A_1


def test_jornada_passos_2_e_3_concluir_a_lista_3_pelo_terminal(tmp_path, capsys):
    copia = tmp_path / "roteiro.json"
    copia.write_bytes(ROTEIRO.read_bytes())  # o roteiro original não muda

    assert main([*ARGUMENTOS, "--arquivo", str(copia), "concluir", "1"]) == 0
    assert capsys.readouterr().out == "Entrega #1 concluída: [Cálculo II] Lista 3\n"

    assert main([*ARGUMENTOS, "--arquivo", str(copia)]) == 0
    assert capsys.readouterr().out == GABARITO_DEPOIS_DE_CONCLUIR_A_1


def test_jornada_completa_passos_1_a_5(tmp_path, capsys):
    copia = tmp_path / "roteiro.json"
    copia.write_bytes(ROTEIRO.read_bytes())  # o roteiro original não muda
    com_copia = [*ARGUMENTOS, "--arquivo", str(copia)]

    # Passo 1: a visão inicial.
    assert main(com_copia) == 0
    assert capsys.readouterr().out == GABARITO_INICIO

    # Passos 2 e 3: concluir a Lista 3 e ver a visão de novo.
    assert main([*com_copia, "concluir", "1"]) == 0
    capsys.readouterr()
    assert main(com_copia) == 0
    assert capsys.readouterr().out == GABARITO_DEPOIS_DE_CONCLUIR_A_1

    # Passo 4: a prova de 20/12 chega pelo WhatsApp. Fica fora da janela: a visão não muda.
    assert main([*com_copia, "registrar", "Cálculo II", "Prova 2", "20/12"]) == 0
    assert capsys.readouterr().out == (
        "Entrega registrada: #7 [Cálculo II] Prova 2, 20/12 às 23:59\n"
        "Vence daqui a 12 dias; aparecerá na visão a partir de 13/12.\n"
    )
    assert main(com_copia) == 0
    assert capsys.readouterr().out == GABARITO_DEPOIS_DE_CONCLUIR_A_1

    # Passo 5: data que não existe. Nada é guardado e não aparece erro técnico.
    antes = copia.read_bytes()
    assert main([*com_copia, "registrar", "Física I", "Lista 5", "30/02/2026"]) == 1
    saida = capsys.readouterr()
    assert saida.out == ""
    assert saida.err == (
        'Data inválida: "30/02/2026". Use DD/MM/AAAA ou DD/MM, por exemplo 12/12/2026.\n'
    )
    assert "Traceback" not in saida.err
    assert copia.read_bytes() == antes
