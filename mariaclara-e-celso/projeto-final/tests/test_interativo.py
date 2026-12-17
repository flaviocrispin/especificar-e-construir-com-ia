"""Modo interativo (SPEC-002, Etapa D)."""

from pathlib import Path

import pytest

from prazos import armazenamento
from prazos.cli import main

ROTEIRO = Path(__file__).resolve().parent.parent / "demo" / "roteiro.json"
AGORA = ["--agora", "08/12/2026 10:00"]

JORNADA = [
    [],  # ver
    ["concluir", "1"],
    [],
    ["registrar", "Cálculo II", "Prova 2", "20/12"],
    ["registrar", "Física I", "Lista 5", "30/02/2026"],
]
JORNADA_DIGITADA = [
    "ver",
    "concluir 1",
    "ver",
    'registrar "Cálculo II" "Prova 2" 20/12',
    'registrar "Física I" "Lista 5" 30/02/2026',
    "sair",
]


def linhas(*digitadas, fim=EOFError):
    """Faz o papel do input(): devolve as linhas em ordem e, no fim, levanta EOFError."""
    restantes = list(digitadas)
    prompts = []

    def entrada(prompt):
        prompts.append(prompt)
        if not restantes:
            raise fim
        return restantes.pop(0)

    entrada.prompts = prompts
    return entrada


def copia_do_roteiro(caminho):
    caminho.write_bytes(ROTEIRO.read_bytes())
    return caminho


def test_ca_i2_jornada_no_prompt_mostra_o_mesmo_que_os_comandos_avulsos(tmp_path, capsys):
    # O gabarito são os próprios comandos avulsos, rodados numa outra cópia do roteiro.
    avulso = copia_do_roteiro(tmp_path / "avulso.json")
    esperado_out, esperado_err = "", ""
    for palavras in JORNADA:
        main([*AGORA, "--arquivo", str(avulso), *palavras])
        saida = capsys.readouterr()
        esperado_out += saida.out + "\n"  # a linha em branco antes do próximo prompt
        esperado_err += saida.err

    interativo = copia_do_roteiro(tmp_path / "interativo.json")
    codigo = main(
        [*AGORA, "--arquivo", str(interativo), "interativo"], entrada=linhas(*JORNADA_DIGITADA)
    )

    saida = capsys.readouterr()
    assert codigo == 0
    assert saida.out.endswith(esperado_out)
    assert saida.err == esperado_err
    assert interativo.read_bytes() == avulso.read_bytes()
    entregas = armazenamento.ler(interativo)
    assert entregas[0].done is True
    assert entregas[-1].id == 7


def test_ca_i3_depois_de_um_erro_o_prompt_continua(tmp_path, capsys):
    arquivo = copia_do_roteiro(tmp_path / "roteiro.json")

    codigo = main(
        [*AGORA, "--arquivo", str(arquivo), "interativo"], entrada=linhas("concluir 9", "concluir 3")
    )

    saida = capsys.readouterr()
    assert codigo == 0
    assert saida.err == "Entrega #9 não encontrada. Veja os números na visão: python -m prazos\n"
    assert "Entrega #3 concluída: [Português] Resumo\n" in saida.out
    assert [e.done for e in armazenamento.ler(arquivo)][:3] == [False, False, True]


@pytest.mark.parametrize(
    ("digitado", "palavra"),
    [
        pytest.param("apagar 3", "apagar", id="ca_i4_apagar"),
        pytest.param("interativo", "interativo", id="ca_i4_nao_abre_um_modo_dentro_do_outro"),
    ],
)
def test_ca_i4_comando_desconhecido_no_prompt(tmp_path, capsys, digitado, palavra):
    arquivo = copia_do_roteiro(tmp_path / "roteiro.json")
    antes = arquivo.read_bytes()
    entrada = linhas(digitado, "ver")

    codigo = main([*AGORA, "--arquivo", str(arquivo), "interativo"], entrada=entrada)

    saida = capsys.readouterr()
    assert codigo == 0
    assert saida.err == (
        f'Comando desconhecido: "{palavra}". '
        "No modo interativo, os comandos são ver, concluir, registrar e sair.\n"
    )
    assert "2 atrasadas, 1 para hoje" in saida.out  # o "ver" seguinte rodou
    assert arquivo.read_bytes() == antes


@pytest.mark.parametrize(
    "entrada",
    [
        pytest.param(linhas("sair", "concluir 1"), id="sair"),
        pytest.param(linhas("SAIR ", "concluir 1"), id="sair_em_maiusculas"),
        pytest.param(linhas(), id="fim_da_entrada"),
        pytest.param(linhas(fim=KeyboardInterrupt), id="ctrl_c"),
    ],
)
def test_ca_i5_sair_fim_da_entrada_e_ctrl_c_encerram_com_codigo_0(tmp_path, capsys, entrada):
    arquivo = copia_do_roteiro(tmp_path / "roteiro.json")
    antes = arquivo.read_bytes()

    codigo = main([*AGORA, "--arquivo", str(arquivo), "interativo"], entrada=entrada)

    saida = capsys.readouterr()
    assert codigo == 0
    assert "Traceback" not in saida.err
    assert saida.err == ""
    assert arquivo.read_bytes() == antes  # o "concluir 1" depois do "sair" não rodou


def test_ca_i6_aspas_sem_fechar(tmp_path, capsys):
    arquivo = copia_do_roteiro(tmp_path / "roteiro.json")
    antes = arquivo.read_bytes()

    codigo = main(
        [*AGORA, "--arquivo", str(arquivo), "interativo"],
        entrada=linhas('registrar "Cálculo II Lista 3 12/12', "ver"),
    )

    saida = capsys.readouterr()
    assert codigo == 0
    assert saida.err == "Não entendi o comando: faltou fechar as aspas.\n"
    assert "2 atrasadas, 1 para hoje" in saida.out
    assert arquivo.read_bytes() == antes


def test_linha_vazia_e_ajuda_nao_encerram_o_modo(tmp_path, capsys):
    arquivo = copia_do_roteiro(tmp_path / "roteiro.json")
    entrada = linhas("", "   ", "concluir -h", "ver")

    codigo = main([*AGORA, "--arquivo", str(arquivo), "interativo"], entrada=entrada)

    saida = capsys.readouterr()
    assert codigo == 0
    assert "mostra esta ajuda" in saida.out
    assert "2 atrasadas, 1 para hoje" in saida.out
    assert entrada.prompts == ["prazos> "] * 5  # 4 linhas e o fim da entrada


def test_opcoes_digitadas_depois_de_interativo_tambem_valem(tmp_path, capsys):
    arquivo = copia_do_roteiro(tmp_path / "roteiro.json")

    main(["interativo", *AGORA, "--arquivo", str(arquivo)], entrada=linhas("ver"))

    assert "2 atrasadas, 1 para hoje" in capsys.readouterr().out


def test_ca_i1_tela_de_abertura_aparece_antes_do_primeiro_prompt(tmp_path, capsys):
    antes_do_prompt = []

    def entrada(prompt):
        antes_do_prompt.append(capsys.readouterr().out)  # o que já apareceu na tela
        raise EOFError

    main([*AGORA, "--arquivo", str(tmp_path / "prazos.json"), "interativo"], entrada=entrada)

    tela = antes_do_prompt[0]
    linhas_da_tela = tela.splitlines()
    assert linhas_da_tela[1] == "             ████   ████    ███   █████   ███    ████"
    for trecho in [
        "Organizador de Prazos da Faculdade",
        '"O que eu preciso entregar agora?"',
        "ATRASADAS",
        "HOJE",
        "PRÓXIMOS 7 DIAS",
        "COMANDOS",
        "│   ver ",
        "│   concluir N ",
        '│   registrar "Matéria" "Título" DD/MM ',
        "[--hora HH:MM]",
        "│   sair ",
    ]:
        assert trecho in tela, trecho
    assert max(len(linha) for linha in linhas_da_tela) <= 66  # cabe no projetor
    assert tela.endswith("\n\n")  # uma linha em branco antes do prompt
