import dataclasses
from datetime import datetime

import pytest

from prazos.datas import FUSO
from prazos.modelo import EntradaInvalida, Entrega
from prazos.operacoes import concluir, registrar


def _entrega(id, curso, titulo, done=False):
    prazo = datetime(2026, 12, 12, 23, 59, tzinfo=FUSO)
    return Entrega(id=id, title=titulo, dueAt=prazo, courseName=curso, done=done)


def _tres_entregas(terceira_concluida=False):
    return [
        _entrega(1, "Física I", "Relatório 1"),
        _entrega(2, "Português", "Resumo"),
        _entrega(3, "Cálculo II", "Lista 3", done=terceira_concluida),
    ]


def test_ca29_concluir_marca_so_aquela_entrega_e_nao_altera_a_lista_recebida():
    entregas = _tres_entregas()
    copia = list(entregas)

    novas, concluida = concluir(entregas, 3)

    assert concluida == dataclasses.replace(entregas[2], done=True)
    assert novas == [entregas[0], entregas[1], concluida]  # mesma ordem, nada apagado
    assert entregas == copia  # a lista recebida fica igual


def test_ca30_numero_que_nao_existe_levanta_entrada_invalida():
    with pytest.raises(EntradaInvalida) as erro:
        concluir(_tres_entregas(), 9)

    assert erro.value.mensagem == (
        "Entrega #9 não encontrada. Veja os números na visão: python -m prazos"
    )


def test_ca31_entrega_ja_concluida_levanta_entrada_invalida():
    with pytest.raises(EntradaInvalida) as erro:
        concluir(_tres_entregas(terceira_concluida=True), 3)

    assert erro.value.mensagem == "Entrega #3 já está concluída."


AGORA = datetime(2026, 12, 8, 10, 0, tzinfo=FUSO)


@pytest.mark.parametrize(
    ("materia", "titulo", "mensagem"),
    [
        pytest.param("", "Lista 5", "A matéria não pode ficar em branco.", id="ca13_materia_vazia"),
        pytest.param("   ", "Lista 5", "A matéria não pode ficar em branco.", id="ca13_materia_espacos"),
        pytest.param("Física I", "", "O título não pode ficar em branco.", id="ca13_titulo_vazio"),
        pytest.param("Física I", "  ", "O título não pode ficar em branco.", id="ca13_titulo_espacos"),
    ],
)
def test_ca13_materia_ou_titulo_em_branco(materia, titulo, mensagem):
    with pytest.raises(EntradaInvalida) as erro:
        registrar([], materia, titulo, "12/12", None, AGORA)

    assert erro.value.mensagem == mensagem


def test_campos_sao_conferidos_antes_da_data():
    with pytest.raises(EntradaInvalida) as erro:
        registrar([], "  ", "Lista 5", "amanhã", None, AGORA)

    assert erro.value.mensagem == "A matéria não pode ficar em branco."


def test_data_invalida_chega_como_entrada_invalida():
    with pytest.raises(EntradaInvalida) as erro:
        registrar([], "Física I", "Lista 5", "30/02/2026", None, AGORA)

    assert erro.value.mensagem.startswith('Data inválida: "30/02/2026"')


def test_ca1_ca34_sem_entregas_a_nova_e_a_1_e_vale_ate_23h59():
    novas, nova, avisos = registrar([], "Cálculo II", "Lista 3", "12/12/2026", None, AGORA)

    assert nova == Entrega(
        id=1,
        title="Lista 3",
        dueAt=datetime(2026, 12, 12, 23, 59, tzinfo=FUSO),
        courseName="Cálculo II",
    )
    assert novas == [nova]
    assert avisos == []


def test_ca15_horario_informado_e_espacos_nas_pontas_removidos():
    _, nova, _ = registrar([], "  Cálculo II ", " Lista 3  ", "12/12/2026", "18:00", AGORA)

    assert nova.courseName == "Cálculo II"
    assert nova.title == "Lista 3"
    assert nova.dueAt == datetime(2026, 12, 12, 18, 0, tzinfo=FUSO)


def test_ca32_numero_novo_depois_do_maior_e_os_outros_nao_mudam():
    entregas = _tres_entregas()
    entregas[1] = dataclasses.replace(entregas[1], done=True)
    copia = list(entregas)

    novas, nova, _ = registrar(entregas, "Química Geral", "Lista 4", "14/12", None, AGORA)

    assert nova.id == 4
    assert novas == [*copia, nova]
    assert entregas == copia  # a lista recebida fica igual


def test_numero_novo_nao_repete_quando_os_numeros_tem_buracos():
    # Arquivo editado à mão, como nos exemplos do protótipo: #3, #5 e #7.
    entregas = [_entrega(3, "Cálculo II", "Lista 3"), _entrega(5, "Física I", "Relatório 2"),
                _entrega(7, "APA", "Trabalho 1")]

    _, nova, _ = registrar(entregas, "Química Geral", "Lista 4", "14/12", None, AGORA)

    assert nova.id == 8


LISTA_3 = _entrega(3, "Cálculo II", "Lista 3")  # 12/12/2026 às 23:59, pendente


@pytest.mark.parametrize(
    ("materia", "titulo", "data", "hora"),
    [
        pytest.param("cálculo ii ", "Lista 3", "12/12/2026", "23:59", id="ca24_caixa_e_espaco"),
        pytest.param("Calculo II", "Lista 3", "12/12/2026", None, id="ca36_sem_acento"),
        pytest.param("Cálculo II", " LISTA 3", "12/12", None, id="titulo_em_maiusculas"),
    ],
)
def test_ca24_ca36_duplicata_pendente_e_recusada(materia, titulo, data, hora):
    with pytest.raises(EntradaInvalida) as erro:
        registrar([LISTA_3], materia, titulo, data, hora, AGORA)

    assert erro.value.mensagem == "Essa entrega já está registrada (#3)."


def test_ca25_mesmo_titulo_com_outro_prazo_e_entrega_nova():
    novas, nova, _ = registrar([LISTA_3], "Cálculo II", "Lista 3", "15/12/2026", None, AGORA)

    assert nova.id == 4
    assert novas[0] == LISTA_3  # a #3 continua pendente


def test_mesmo_dia_com_outro_horario_e_entrega_nova():
    _, nova, _ = registrar([LISTA_3], "Cálculo II", "Lista 3", "12/12", "18:00", AGORA)

    assert nova.id == 4


def test_ca33_duplicata_so_conta_entre_pendentes():
    concluida = dataclasses.replace(LISTA_3, done=True)

    _, nova, _ = registrar([concluida], "Cálculo II", "Lista 3", "12/12/2026", None, AGORA)

    assert nova.id == 4


@pytest.mark.parametrize(
    ("data", "hora", "avisos"),
    [
        pytest.param(
            "20/12/2026", None,
            ["Vence daqui a 12 dias; aparecerá na visão a partir de 13/12."],
            id="ca16_fora_da_janela",
        ),
        pytest.param("01/12/2026", None, ["Atenção: este prazo já passou."], id="ca17_ja_passou"),
        pytest.param(
            "01/12", None,
            ["Vence daqui a 358 dias; aparecerá na visão a partir de 24/11/2027."],
            id="ca20_ano_seguinte_com_ano_no_aviso",
        ),
        pytest.param("08/12", "09:00", ["Atenção: este prazo já passou."], id="ca21_hoje_mais_cedo"),
        pytest.param("08/12", "10:00", [], id="vence_agora_nao_passou"),
        pytest.param("15/12", None, [], id="setimo_dia_esta_na_janela"),
        pytest.param(
            "16/12", None,
            ["Vence daqui a 8 dias; aparecerá na visão a partir de 09/12."],
            id="oitavo_dia_fora_da_janela",
        ),
    ],
)
def test_ca16_ca17_ca20_ca21_avisos_do_registro(data, hora, avisos):
    _, _, recebidos = registrar([], "Cálculo II", "Prova 2", data, hora, AGORA)

    assert recebidos == avisos
