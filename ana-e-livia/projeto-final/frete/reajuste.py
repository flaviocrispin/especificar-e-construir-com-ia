"""Reajuste em lote: várias faixas de uma modalidade, uma regra por vez."""

from dataclasses import dataclass, replace
from datetime import datetime
from enum import Enum

from frete.modelo import Conflito, Lote, Operacao, Versao
from frete.unidades import ler_data_inicio
from frete.vigencia import faixas_vigentes


class ReajusteNegativo(ValueError):
    """O reajuste deixaria o valor ou o prazo de alguma faixa negativo (CS-2.6)."""

    def __init__(self, faixas):
        super().__init__(
            "O reajuste deixaria valor ou prazo negativo nas faixas: "
            + ", ".join(f.faixa_chave for f in faixas)
        )
        self.faixas = faixas


class TipoRegra(Enum):
    PERCENTUAL = "PERCENTUAL"  # quantidade em centésimos de ponto: 10% = 1000
    VALOR = "VALOR"  # quantidade em centavos, somada ao valor
    PRAZO = "PRAZO"  # quantidade em dias úteis, somada ao prazo


@dataclass(frozen=True)
class Regra:
    tipo: TipoRegra
    quantidade: int

    def para_dict(self):
        return {"tipo": self.tipo.value, "quantidade": self.quantidade}

    @classmethod
    def de_dict(cls, dados):
        return cls(TipoRegra(dados["tipo"]), dados["quantidade"])


def aplicar_regra(valor_centavos, prazo_dias, regra):
    """Valor e prazo depois da regra. Só inteiros.

    Percentual: arredonda para o centavo, e meio centavo arredonda para cima:
    (valor × (10000 + p) + 5000) // 10000.
    """
    if regra.tipo == TipoRegra.PERCENTUAL:
        novo = (valor_centavos * (10000 + regra.quantidade) + 5000) // 10000
        return novo, prazo_dias
    if regra.tipo == TipoRegra.VALOR:
        return valor_centavos + regra.quantidade, prazo_dias
    return valor_centavos, prazo_dias + regra.quantidade


@dataclass(frozen=True)
class ItemPrevia:
    """Uma faixa do reajuste: a versão de base, e valor e prazo antes e depois."""

    faixa: Versao
    valor_antes: int
    prazo_antes: int
    valor_depois: int
    prazo_depois: int

    @property
    def negativo(self):
        return self.valor_depois < 0 or self.prazo_depois < 0


@dataclass(frozen=True)
class Previa:
    """O que o reajuste faria, sem gravar nada.

    marcador: o maior seq da modalidade na hora da prévia. aplicar recusa o
    reajuste se a modalidade mudou depois dele.
    """

    itens: list[ItemPrevia]
    marcador: int
    vigente_desde: datetime

    @property
    def negativas(self):
        return [i for i in self.itens if i.negativo]


def _marcador(estado, modalidade):
    return max((v.seq for v in estado.versoes if v.modalidade == modalidade), default=0)


def _calcular_previa(estado, modalidade, faixa_chaves, regra, vigente_desde):
    """A prévia sobre um estado já carregado. Usada pela prévia e pela aplicação.

    A base de cada faixa é a versão que vale na data de início do reajuste:
    um reajuste agendado sobre outro já agendado parte do valor daquela data.
    """
    vigentes = {f.faixa_chave: f for f in faixas_vigentes(estado, modalidade, vigente_desde)}
    itens = []
    for chave in faixa_chaves:
        faixa = vigentes.get(chave)
        if faixa is None:
            raise ValueError(
                f"A faixa {chave} não vale em {modalidade} na data de início do reajuste."
            )
        valor, prazo = aplicar_regra(faixa.valor_centavos, faixa.prazo_dias, regra)
        itens.append(
            ItemPrevia(
                faixa=faixa,
                valor_antes=faixa.valor_centavos,
                prazo_antes=faixa.prazo_dias,
                valor_depois=valor,
                prazo_depois=prazo,
            )
        )
    return Previa(itens=itens, marcador=_marcador(estado, modalidade), vigente_desde=vigente_desde)


def previsualizar(repo, relogio, modalidade, faixa_chaves, regra, data_inicio=""):
    """Calcula o reajuste das faixas selecionadas sem gravar nada (CS-2.5).

    As faixas que ficariam com valor ou prazo negativo aparecem em
    Previa.negativas, e o reajuste não pode ser aplicado (CS-2.6).
    """
    vigente_desde = ler_data_inicio(data_inicio, agora=relogio.agora(), campo="data_inicio")
    return _calcular_previa(repo.carregar(), modalidade, faixa_chaves, regra, vigente_desde)


def aplicar(
    repo,
    relogio,
    modalidade,
    faixa_chaves,
    regra,
    autor_id,
    marcador,
    data_inicio="",
    filtro=None,
):
    """Aplica o reajuste: um Lote e uma versão por faixa, numa única gravação.

    Recalcula tudo a partir do arquivo, sem confiar na prévia. Se a modalidade
    recebeu alguma escrita depois da prévia (o marcador mudou), levanta
    Conflito: o que é gravado é sempre o que o lojista viu. Se alguma faixa
    ficaria negativa, levanta ReajusteNegativo. Nos dois casos nada é gravado.
    As versões copiam a prioridade: reajustar não muda qual faixa vale (CS-2.7).
    """
    agora = relogio.agora()
    vigente_desde = ler_data_inicio(data_inicio, agora=agora, campo="data_inicio")

    with repo.transacao() as estado:
        if _marcador(estado, modalidade) != marcador:
            raise Conflito("A modalidade mudou depois da prévia. Gere uma prévia nova.")
        previa = _calcular_previa(estado, modalidade, faixa_chaves, regra, vigente_desde)
        if previa.negativas:
            raise ReajusteNegativo([i.faixa for i in previa.negativas])

        lote = Lote(
            id=f"l{len(estado.lotes) + 1}",
            autor_id=autor_id,
            modalidade=modalidade,
            regra=regra.para_dict(),
            filtro=filtro,
            vigente_desde=vigente_desde,
            faixas_alteradas=len(previa.itens),
            criado_em=agora,
        )
        for item in previa.itens:
            seq = estado.proximo_seq
            estado.proximo_seq += 1
            estado.versoes.append(
                replace(
                    item.faixa,
                    seq=seq,
                    valor_centavos=item.valor_depois,
                    prazo_dias=item.prazo_depois,
                    vigente_desde=vigente_desde,
                    registrado_em=agora,
                    operacao=Operacao.ALTERACAO,
                    autor_id=autor_id,
                    lote_id=lote.id,
                )
            )
        estado.lotes.append(lote)

    return lote
