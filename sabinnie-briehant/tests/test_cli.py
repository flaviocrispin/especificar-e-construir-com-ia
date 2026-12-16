"""Teste da demonstração em texto (R9 e jornada principal da spec)."""
import pytest

from radar.__main__ import main


def test_cli_mostra_ranking_contadores_e_composicao(capsys):
    assert main(["--data-referencia", "2026-12-16"]) == 0
    saida = capsys.readouterr().out
    linhas_ranking = [l for l in saida.splitlines() if l.lstrip().startswith("1.")]
    assert "Plásticos Horizonte" in linhas_ranking[0]
    assert "2 empresas descartadas (situação cadastral diferente de ATIVA)" in saida
    assert "3 empresas em dados incompletos a revisar" in saida
    assert "análise da IA pendente" in saida
    assert "Gráfica Aurora: porte não informado pela Receita; data de abertura inválida" in saida
    assert "Score objetivo (Receita)" in saida
    assert ("Calculado por regra fixa com dados públicos da Receita Federal. "
            "Mesmos dados, mesmo resultado.") in saida
    assert "Score contextual (IA)" in saida
    assert "Score de aderência" in saida


def test_cli_sem_data_de_referencia_encerra_com_erro(capsys):
    with pytest.raises(SystemExit) as erro:
        main([])
    assert erro.value.code != 0
    assert "data de referência é obrigatória" in capsys.readouterr().err


def test_cli_data_invalida_encerra_com_erro(capsys):
    with pytest.raises(SystemExit) as erro:
        main(["--data-referencia", "16/12/2026"])
    assert erro.value.code != 0
