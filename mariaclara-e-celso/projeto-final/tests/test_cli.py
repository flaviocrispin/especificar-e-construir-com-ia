import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

import pytest

from prazos import armazenamento
from prazos.cli import main
from prazos.datas import FUSO
from prazos.modelo import Entrega, para_dict

RAIZ = Path(__file__).resolve().parent.parent  # projeto-final/


def relogio_fixo(momento):
    return lambda: momento


# Um relógio bem longe de 08/12/2026: se ele for usado no lugar do --agora, o teste falha.
RELOGIO_DE_OUTRO_DIA = relogio_fixo(datetime(2030, 1, 1, 12, 0, tzinfo=timezone.utc))


def gravar(caminho, *entregas):
    conteudo = {"versao": 1, "entregas": [para_dict(e) for e in entregas]}
    caminho.write_text(json.dumps(conteudo, ensure_ascii=False), encoding="utf-8")
    return caminho


def em(dia, hora, minuto, id, curso, titulo):
    prazo = datetime(2026, 12, dia, hora, minuto, tzinfo=FUSO)
    return Entrega(id=id, title=titulo, dueAt=prazo, courseName=curso)


def test_ca39_agora_e_arquivo_de_roteiro_dao_a_visao_em_qualquer_data_real(tmp_path, capsys):
    roteiro = gravar(tmp_path / "roteiro.json", em(8, 9, 0, 1, "Física I", "Relatório 1"))

    codigo = main(
        ["--agora", "08/12/2026 10:00", "--arquivo", str(roteiro)],
        relogio=RELOGIO_DE_OUTRO_DIA,
    )

    assert codigo == 0
    assert capsys.readouterr().out == (
        "1 atrasada, 0 para hoje\n"
        "\n"
        "ATRASADAS\n"
        "  #1 [Física I] Relatório 1, 08/12 às 09:00, venceu há 1 hora\n"
    )


def test_ca_a2_sem_agora_usa_o_relogio_do_computador_no_horario_da_bahia(tmp_path, capsys):
    arquivo = gravar(
        tmp_path / "prazos.json",
        em(8, 9, 0, 1, "Física I", "Relatório 1"),
        em(8, 18, 0, 2, "Português", "Resumo"),
        em(12, 23, 59, 3, "Cálculo II", "Lista 3"),
    )
    treze_horas_utc = relogio_fixo(datetime(2026, 12, 8, 13, 0, tzinfo=timezone.utc))

    assert main(["--arquivo", str(arquivo)], relogio=treze_horas_utc) == 0
    pelo_relogio = capsys.readouterr().out
    assert main(["--agora", "08/12/2026 10:00", "--arquivo", str(arquivo)]) == 0
    pelo_agora = capsys.readouterr().out

    assert pelo_relogio == pelo_agora
    assert "venceu há 1 hora" in pelo_relogio  # 10:00 na Bahia, e não 13:00


def test_ca14_arquivo_inexistente_mostra_mensagem_sem_erro(tmp_path, capsys):
    caminho = tmp_path / "nao_existe.json"

    codigo = main(["--agora", "08/12/2026 10:00", "--arquivo", str(caminho)])

    saida = capsys.readouterr()
    assert codigo == 0
    assert saida.out == "Nenhuma entrega pendente nos próximos 7 dias.\n"
    assert saida.err == ""
    assert not caminho.exists()


def test_python_m_prazos_funciona_no_terminal(tmp_path):
    caminho = tmp_path / "nao_existe.json"
    ambiente = {**os.environ, "PYTHONIOENCODING": "utf-8"}

    resultado = subprocess.run(
        [sys.executable, "-m", "prazos", "--agora", "08/12/2026 10:00", "--arquivo", str(caminho)],
        cwd=RAIZ,
        capture_output=True,
        env=ambiente,
    )

    assert resultado.returncode == 0
    assert resultado.stdout.decode("utf-8").strip() == (
        "Nenhuma entrega pendente nos próximos 7 dias."
    )


MENSAGEM_ARQUIVO_ILEGIVEL = (
    "Não foi possível ler o arquivo de entregas:\n"
    "  {caminho}\n"
    "Ele não foi alterado. Abra-o num editor de texto para corrigir, "
    "ou peça ajuda mostrando este arquivo.\n"
)


def test_ca41_agora_invalido_mostra_mensagem_e_sai_com_codigo_2(tmp_path, capsys):
    arquivo = gravar(tmp_path / "prazos.json", em(8, 9, 0, 1, "Física I", "Relatório 1"))
    antes = arquivo.read_bytes()

    codigo = main(["--agora", "30/02/2026 10:00", "--arquivo", str(arquivo)])

    saida = capsys.readouterr()
    assert codigo == 2
    assert saida.out == ""
    assert saida.err == (
        'Opção --agora: data inválida "30/02/2026 10:00". '
        'Use "DD/MM/AAAA HH:MM", por exemplo "08/12/2026 10:00".\n'
    )
    assert arquivo.read_bytes() == antes


def test_ca35_arquivo_corrompido_mostra_mensagem_sem_traceback(tmp_path, capsys):
    arquivo = tmp_path / "prazos.json"
    arquivo.write_bytes(b'{"versao": 1, "entregas": [')

    codigo = main(["--agora", "08/12/2026 10:00", "--arquivo", str(arquivo)])

    saida = capsys.readouterr()
    assert codigo == 1
    assert saida.out == ""
    assert saida.err == MENSAGEM_ARQUIVO_ILEGIVEL.format(caminho=arquivo)
    assert "Traceback" not in saida.err
    assert arquivo.read_bytes() == b'{"versao": 1, "entregas": ['


def test_ca42_com_debug_mostra_a_mensagem_e_depois_o_traceback(tmp_path, capsys):
    arquivo = tmp_path / "prazos.json"
    arquivo.write_bytes(b'{"versao": 1, "entregas": [')

    codigo = main(["--debug", "--agora", "08/12/2026 10:00", "--arquivo", str(arquivo)])

    erro = capsys.readouterr().err
    mensagem = MENSAGEM_ARQUIVO_ILEGIVEL.format(caminho=arquivo)
    assert codigo == 1
    assert erro.startswith(mensagem + "\nTraceback (most recent call last):")
    assert "JSONDecodeError" in erro  # a causa real aparece para quem investiga


def test_ca38_comando_desconhecido_mostra_mensagem_em_portugues(tmp_path, capsys):
    codigo = main(["apagar", "3", "--arquivo", str(tmp_path / "prazos.json")])

    saida = capsys.readouterr()
    assert codigo == 2
    assert saida.out == ""
    assert saida.err == (
        'Comando desconhecido: "apagar". Os comandos são registrar e concluir. '
        "Exemplos no README.\n"
    )
    assert "usage:" not in saida.err
    assert "error:" not in saida.err


def _tres_entregas(tmp_path, terceira_concluida=False):
    lista_3 = em(12, 23, 59, 3, "Cálculo II", "Lista 3")
    if terceira_concluida:
        lista_3 = Entrega(**{**vars(lista_3), "done": True})
    return gravar(
        tmp_path / "prazos.json",
        em(8, 9, 0, 1, "Física I", "Relatório 1"),
        em(8, 18, 0, 2, "Português", "Resumo"),
        lista_3,
    )


def test_ca29_concluir_mostra_confirmacao_e_grava_a_entrega_como_concluida(tmp_path, capsys):
    arquivo = _tres_entregas(tmp_path)

    codigo = main(["--arquivo", str(arquivo), "concluir", "3"])

    saida = capsys.readouterr()
    assert codigo == 0
    assert saida.out == "Entrega #3 concluída: [Cálculo II] Lista 3\n"
    entregas = armazenamento.ler(arquivo)
    assert [e.id for e in entregas] == [1, 2, 3]  # concluir não apaga
    assert [e.done for e in entregas] == [False, False, True]


def test_ca30_concluir_numero_inexistente_nao_altera_nada(tmp_path, capsys):
    arquivo = _tres_entregas(tmp_path)
    antes = arquivo.read_bytes()

    codigo = main(["--arquivo", str(arquivo), "concluir", "9"])

    saida = capsys.readouterr()
    assert codigo == 1
    assert saida.out == ""
    assert saida.err == "Entrega #9 não encontrada. Veja os números na visão: python -m prazos\n"
    assert arquivo.read_bytes() == antes


def test_ca31_concluir_de_novo_nao_altera_nada(tmp_path, capsys):
    arquivo = _tres_entregas(tmp_path, terceira_concluida=True)
    antes = arquivo.read_bytes()

    codigo = main(["--arquivo", str(arquivo), "concluir", "3"])

    saida = capsys.readouterr()
    assert codigo == 1
    assert saida.err == "Entrega #3 já está concluída.\n"
    assert arquivo.read_bytes() == antes


def test_ca35_concluir_com_arquivo_corrompido_nao_o_sobrescreve(tmp_path, capsys):
    arquivo = tmp_path / "prazos.json"
    arquivo.write_bytes(b'{"versao": 1, "entregas": [')

    codigo = main(["--arquivo", str(arquivo), "concluir", "1"])

    saida = capsys.readouterr()
    assert codigo == 1
    assert saida.err == MENSAGEM_ARQUIVO_ILEGIVEL.format(caminho=arquivo)
    assert arquivo.read_bytes() == b'{"versao": 1, "entregas": ['


def test_ca38_concluir_sem_numero_diz_o_que_faltou(tmp_path, capsys):
    codigo = main(["--arquivo", str(tmp_path / "prazos.json"), "concluir"])

    saida = capsys.readouterr()
    assert codigo == 2
    assert saida.err == "Faltou informar o número da entrega. Exemplos no README.\n"


def test_opcoes_depois_do_comando_funcionam_como_antes(tmp_path, capsys):
    arquivo = _tres_entregas(tmp_path)

    codigo = main(["concluir", "3", "--arquivo", str(arquivo), "--agora", "08/12/2026 10:00"])

    assert codigo == 0
    assert capsys.readouterr().out == "Entrega #3 concluída: [Cálculo II] Lista 3\n"
    assert [e.done for e in armazenamento.ler(arquivo)] == [False, False, True]


def test_opcao_antes_e_outra_depois_do_comando_valem_as_duas(tmp_path, capsys):
    arquivo = _tres_entregas(tmp_path)

    codigo = main(["--arquivo", str(arquivo), "concluir", "3", "--agora", "08/12/2026 10:00"])

    assert codigo == 0  # o --arquivo digitado antes não foi apagado pelo subcomando
    assert [e.done for e in armazenamento.ler(arquivo)] == [False, False, True]


def test_debug_depois_do_comando_mostra_o_traceback(tmp_path, capsys):
    arquivo = tmp_path / "prazos.json"
    arquivo.write_bytes(b'{"versao": 1, "entregas": [')

    codigo = main(["concluir", "1", "--arquivo", str(arquivo), "--debug"])

    assert codigo == 1
    assert "Traceback (most recent call last):" in capsys.readouterr().err


@pytest.mark.parametrize(
    "argumentos",
    [
        pytest.param(["--help"], id="ajuda_geral"),
        pytest.param(["concluir", "--help"], id="ajuda_do_concluir"),
        pytest.param(["registrar", "-h"], id="ajuda_do_registrar"),
    ],
)
def test_ajuda_em_portugues(argumentos, capsys):
    with pytest.raises(SystemExit) as saida:
        main(argumentos)

    texto = capsys.readouterr().out
    assert saida.value.code == 0
    assert "mostra esta ajuda" in texto
    assert "show this help message" not in texto


AGORA_DEMO = ["--agora", "08/12/2026 10:00"]


def test_ca15_ca34_registrar_cria_o_arquivo_e_confirma(tmp_path, capsys):
    arquivo = tmp_path / "prazos.json"  # ainda não existe

    codigo = main(
        [*AGORA_DEMO, "--arquivo", str(arquivo),
         "registrar", "Cálculo II", "Lista 3", "12/12/2026", "--hora", "23:59"]
    )

    saida = capsys.readouterr()
    assert codigo == 0
    assert saida.out == "Entrega registrada: #1 [Cálculo II] Lista 3, 12/12 às 23:59\n"
    assert armazenamento.ler(arquivo) == [em(12, 23, 59, 1, "Cálculo II", "Lista 3")]


def test_ca1_entrega_registrada_aparece_na_visao(tmp_path, capsys):
    arquivo = tmp_path / "prazos.json"
    main([*AGORA_DEMO, "--arquivo", str(arquivo), "registrar", "Cálculo II", "Lista 3", "12/12/2026"])
    capsys.readouterr()

    main([*AGORA_DEMO, "--arquivo", str(arquivo)])

    assert capsys.readouterr().out == (
        "0 atrasadas, 0 para hoje\n"
        "\n"
        "PRÓXIMOS 7 DIAS\n"
        "  #1 [Cálculo II] Lista 3, 12/12 às 23:59, em 4 dias\n"
    )


def test_ca20_confirmacao_com_ano_e_aviso_na_linha_seguinte(tmp_path, capsys):
    arquivo = _tres_entregas(tmp_path)

    codigo = main([*AGORA_DEMO, "--arquivo", str(arquivo), "registrar", "Física I", "Lista 5", "01/12"])

    assert codigo == 0
    assert capsys.readouterr().out == (
        "Entrega registrada: #4 [Física I] Lista 5, 01/12/2027 às 23:59\n"
        "Vence daqui a 358 dias; aparecerá na visão a partir de 24/11/2027.\n"
    )


def test_ca40_registrar_com_arquivo_nao_muda_o_arquivo_padrao(tmp_path, capsys, monkeypatch):
    padrao = gravar(
        tmp_path / "prazos.json",
        em(8, 9, 0, 1, "Física I", "Relatório 1"),
        em(8, 18, 0, 2, "Português", "Resumo"),
    )
    monkeypatch.setattr(armazenamento, "CAMINHO_PADRAO", padrao)
    antes = padrao.read_bytes()
    demo = tmp_path / "demo.json"

    codigo = main([*AGORA_DEMO, "registrar", "Cálculo II", "Prova 2", "20/12", "--arquivo", str(demo)])

    assert codigo == 0
    assert [e.id for e in armazenamento.ler(demo)] == [1]
    assert padrao.read_bytes() == antes


def test_sem_arquivo_registrar_grava_no_arquivo_padrao(tmp_path, capsys, monkeypatch):
    padrao = tmp_path / "prazos.json"
    monkeypatch.setattr(armazenamento, "CAMINHO_PADRAO", padrao)

    codigo = main([*AGORA_DEMO, "registrar", "Cálculo II", "Lista 3", "12/12"])

    assert codigo == 0
    assert [e.title for e in armazenamento.ler(padrao)] == ["Lista 3"]


@pytest.mark.parametrize(
    ("argumentos", "mensagem"),
    [
        pytest.param(
            ["Física I", "Lista 5", "30/02/2026"],
            'Data inválida: "30/02/2026". Use DD/MM/AAAA ou DD/MM, por exemplo 12/12/2026.',
            id="ca12_data",
        ),
        pytest.param(
            ["Física I", "Lista 5", "12/12", "--hora", "18h"],
            'Horário inválido: "18h". Use HH:MM, de 00:00 a 23:59, por exemplo 18:00.',
            id="ca23_horario",
        ),
        pytest.param(["  ", "Lista 5", "12/12"], "A matéria não pode ficar em branco.", id="ca13_materia"),
        pytest.param(
            ["cálculo ii", "Lista 3", "12/12"], "Essa entrega já está registrada (#3).", id="ca24_duplicata"
        ),
    ],
)
def test_registrar_com_entrada_invalida_nao_altera_nada(tmp_path, capsys, argumentos, mensagem):
    arquivo = _tres_entregas(tmp_path)
    antes = arquivo.read_bytes()

    codigo = main([*AGORA_DEMO, "--arquivo", str(arquivo), "registrar", *argumentos])

    saida = capsys.readouterr()
    assert codigo == 1
    assert saida.out == ""
    assert saida.err == mensagem + "\n"
    assert arquivo.read_bytes() == antes


def test_ca35_registrar_com_arquivo_corrompido_nao_o_sobrescreve(tmp_path, capsys):
    arquivo = tmp_path / "prazos.json"
    arquivo.write_bytes(b'{"versao": 1, "entregas": [')

    codigo = main(["--arquivo", str(arquivo), "registrar", "Cálculo II", "Lista 3", "12/12"])

    assert codigo == 1
    assert capsys.readouterr().err == MENSAGEM_ARQUIVO_ILEGIVEL.format(caminho=arquivo)
    assert arquivo.read_bytes() == b'{"versao": 1, "entregas": ['


def test_ca38_registrar_sem_data_diz_o_que_faltou(tmp_path, capsys):
    codigo = main(["--arquivo", str(tmp_path / "prazos.json"), "registrar", "Cálculo II", "Lista 3"])

    assert codigo == 2
    assert capsys.readouterr().err == "Faltou informar a data. Exemplos no README.\n"
