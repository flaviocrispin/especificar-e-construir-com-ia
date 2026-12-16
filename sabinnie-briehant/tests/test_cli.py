"""Teste da demonstração em texto (R9 e jornada principal da spec)."""
import pytest

from radar.__main__ import main


def test_cli_mostra_ranking_contadores_e_composicao(capsys):
    assert main(["--data-referencia", "2026-12-16"]) == 0
    saida = capsys.readouterr().out
    linhas_ranking = [l for l in saida.splitlines() if l.lstrip().startswith("1.")]
    assert "Hospital Vida Plena" in linhas_ranking[0]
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


def test_cli_mostra_as_tres_descricoes_da_r9(capsys):
    main(["--data-referencia", "2026-12-16"])
    saida = capsys.readouterr().out
    assert ("Score contextual (IA): 27 — Avaliado pela IA comparando a atividade da empresa "
            "com a solução ofertada. Veja os tópicos e alertas.") in saida
    assert "Score de aderência: 97 — Objetivo + contextual." in saida


def test_cli_linha_do_ranking_tem_faixa_objetivo_e_contextual(capsys):
    # HS5: cada linha mostra faixa, score objetivo e score contextual
    main(["--data-referencia", "2026-12-16"])
    linha = next(l for l in capsys.readouterr().out.splitlines() if "Química Fina" in l)
    assert "média" in linha
    assert "objetivo 70" in linha
    assert "contextual  0" in linha
    assert "= " in linha and linha.rstrip().endswith("[análise da IA pendente]")


def test_cli_filtros_com_relaxamento_mostram_avisos(capsys):
    assert main(["--data-referencia", "2026-12-16", "--uf", "SP",
                 "--municipio", "Campinas", "--segmento", "Hotelaria"]) == 0
    saida = capsys.readouterr().out
    assert "Resultado aproximado" in saida
    assert "Nenhuma empresa no ranking para município Campinas; filtro de município removido" in saida
    assert "UF trocada pela macrorregião Sudeste" in saida
    assert "filtro de macrorregião removido" in saida
    assert "Filtros usados: segmento/CNAE Hotelaria" in saida
    linhas = [l for l in saida.splitlines() if l.lstrip()[:3] in ("1. ", "2. ")]
    assert "Hotel Serra Gaúcha" in linhas[0] and "Pousada Recanto" in linhas[1]


def test_cli_filtros_repetiveis_e_exatos(capsys):
    assert main(["--data-referencia", "2026-12-16", "--uf", "SP", "--uf", "MG",
                 "--porte", "MEI"]) == 0
    saida = capsys.readouterr().out
    assert "Filtros usados: UF SP, MG · porte MEI" in saida
    assert "Resultado aproximado" not in saida
    assert "Laticínios Minas" in saida and "Advocacia Prado" in saida
    assert "Hospital Vida Plena" not in saida


def test_cli_sem_filtros_mostra_ranking_completo(capsys):
    main(["--data-referencia", "2026-12-16"])
    saida = capsys.readouterr().out
    assert "Filtros usados: nenhum (todas as empresas)" in saida
    assert " 25. Contábil Norte" in saida
