"""Dataclasses do domínio."""

from dataclasses import dataclass, fields
from datetime import datetime
from enum import Enum

from frete.relogio import FUSO


def _ler_data(texto):
    """"2026-12-10T09:00:00-03:00" -> datetime no fuso de São Paulo."""
    return datetime.fromisoformat(texto).astimezone(FUSO)


class _ParaJson:
    """Conversão de e para dict com tipos que o JSON aceita.

    Datas viram texto ISO 8601 com fuso e enums viram o seu valor. Na volta,
    cada classe diz em _LEITORES como converter os campos que não são JSON puro.
    """

    _LEITORES = {}

    def para_dict(self):
        dados = {}
        for campo in fields(self):
            valor = getattr(self, campo.name)
            if isinstance(valor, datetime):
                valor = valor.isoformat()
            elif isinstance(valor, Enum):
                valor = valor.value
            elif isinstance(valor, dict):
                valor = dict(valor)
            dados[campo.name] = valor
        return dados

    @classmethod
    def de_dict(cls, dados):
        valores = {}
        for campo in fields(cls):
            valor = dados[campo.name]
            ler = cls._LEITORES.get(campo.name)
            if ler is not None and valor is not None:
                valor = ler(valor)
            valores[campo.name] = valor
        return cls(**valores)


class Conflito(Exception):
    """Os dados mudaram entre o aviso (ou a prévia) e a confirmação.

    Nada foi gravado: quem chamou precisa mostrar o aviso ou a prévia de novo.
    """


class Operacao(Enum):
    """O que gerou uma versão, para o histórico."""

    CRIACAO = "CRIACAO"
    ALTERACAO = "ALTERACAO"
    SUBSTITUICAO = "SUBSTITUICAO"
    EXCLUSAO = "EXCLUSAO"


@dataclass(frozen=True)
class FaixaDados:
    """Faixa lida do formulário, já validada: só inteiros nos números.

    CEP com 8 dígitos, peso em gramas, valor em centavos e prazo em dias úteis.
    """

    cep_ini: int
    cep_fim: int
    peso_ini_g: int
    peso_fim_g: int
    valor_centavos: int
    prazo_dias: int
    vigente_desde: datetime


@dataclass(frozen=True)
class Modalidade(_ParaJson):
    id: str
    nome: str
    fator_cubagem: int
    ativa: bool


@dataclass(frozen=True)
class Versao(_ParaJson):
    """Uma versão imutável de uma faixa. Nada é editado no lugar.

    seq: ordem global de escrita; decide qual versão de uma mesma faixa vale.
    prioridade: seq do cadastro da faixa; decide entre faixas que se sobrepõem.
    """

    seq: int
    faixa_chave: str
    modalidade: str
    cep_ini: int
    cep_fim: int
    peso_ini_g: int
    peso_fim_g: int
    valor_centavos: int
    prazo_dias: int
    vigente_desde: datetime
    registrado_em: datetime
    prioridade: int
    excluida: bool
    operacao: Operacao
    autor_id: str
    lote_id: str | None

    _LEITORES = {
        "vigente_desde": _ler_data,
        "registrado_em": _ler_data,
        "operacao": Operacao,
    }


@dataclass(frozen=True)
class Lote(_ParaJson):
    """Um reajuste em lote, que aparece no histórico como uma única entrada."""

    id: str
    autor_id: str
    modalidade: str
    regra: dict
    filtro: dict | None
    vigente_desde: datetime
    faixas_alteradas: int
    criado_em: datetime

    _LEITORES = {
        "vigente_desde": _ler_data,
        "criado_em": _ler_data,
    }
