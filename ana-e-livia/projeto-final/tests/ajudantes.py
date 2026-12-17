"""Valores e atalhos comuns aos testes, a partir dos exemplos da spec."""

import re
from datetime import datetime

from frete.cadastro import cadastrar
from frete.modelo import Operacao, Versao
from frete.relogio import FUSO

# "Hoje" nos testes, como no protótipo.
AGORA = datetime(2026, 12, 10, 9, 0, tzinfo=FUSO)


def dia(texto):
    """"2027-01-01" -> 00:00 desse dia em São Paulo, como uma data de início."""
    return datetime.fromisoformat(texto).replace(tzinfo=FUSO)


def formulario(**mudancas):
    """Formulário de faixa válido, com os campos trocados em mudancas.

    Padrão: o exemplo da spec, 01000-000 a 09999-999 até 1 kg, R$ 15,90 e
    3 dias úteis, sem data de início.
    """
    campos = {
        "cep_ini": "01000-000",
        "cep_fim": "09999-999",
        "peso_ini": "0",
        "peso_fim": "1",
        "valor": "15,90",
        "prazo": "3",
        "data_inicio": "",
    }
    campos.update(mudancas)
    return campos


def criterios_sem_teste(spec, codigos_de_teste):
    """Critérios CS-x.y da spec sem nenhum teste test_cs_x_y_*, em ordem.

    Os números são comparados inteiros: test_cs_1_1_ não cobre o CS-1.10.
    """
    criterios = re.findall(r"\*\*CS-(\d+)\.(\d+)\b", spec)
    cobertos = {
        par for codigo in codigos_de_teste for par in re.findall(r"def test_cs_(\d+)_(\d+)_", codigo)
    }
    return [f"CS-{a}.{b}" for a, b in criterios if (a, b) not in cobertos]


def cadastra(repo, relogio, modalidade="ECO", autor_id="u1", **campos):
    """Cadastra uma faixa pelo formulário e devolve a versão gravada."""
    return cadastrar(repo, relogio, modalidade, formulario(**campos), autor_id).faixa


def versao(seq, faixa_chave, **mudancas):
    """Versão montada à mão, para testar regras sem passar pelo cadastro.

    Padrão: o exemplo da spec no Econômico, vigente desde AGORA, com
    prioridade igual ao seq, como numa criação.
    """
    campos = {
        "seq": seq,
        "faixa_chave": faixa_chave,
        "modalidade": "ECO",
        "cep_ini": 1000000,
        "cep_fim": 9999999,
        "peso_ini_g": 0,
        "peso_fim_g": 1000,
        "valor_centavos": 1590,
        "prazo_dias": 3,
        "vigente_desde": AGORA,
        "registrado_em": AGORA,
        "prioridade": seq,
        "excluida": False,
        "operacao": Operacao.CRIACAO,
        "autor_id": "u1",
        "lote_id": None,
    }
    campos.update(mudancas)
    return Versao(**campos)
