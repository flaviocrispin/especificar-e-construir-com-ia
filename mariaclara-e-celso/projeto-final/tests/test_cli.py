import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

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
