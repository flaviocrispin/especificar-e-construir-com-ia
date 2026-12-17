"""Cadastro de modalidades e de faixas."""

from dataclasses import dataclass, replace
from datetime import datetime

from frete.modelo import Conflito, Modalidade, Operacao, Versao
from frete.sobreposicao import cruzam, sem_efeito
from frete.unidades import validar_edicao, validar_faixa
from frete.vigencia import faixas_vigentes


@dataclass(frozen=True)
class ResultadoCadastro:
    """A faixa gravada e o que o aviso ao salvar precisa nomear.

    sobrepostas: faixas com que a nova se cruza, na data de início dela; a nova
    passa a valer no trecho em comum. sem_efeito: as que, entre elas, ficam
    cobertas por inteiro por faixas cadastradas depois.
    """

    faixa: Versao
    sobrepostas: list[Versao]
    sem_efeito: list[Versao]


@dataclass(frozen=True)
class FaixaIgual:
    """Aviso antes de salvar: já existe uma faixa com o mesmo CEP e o mesmo peso.

    Nada foi gravado. Para substituir, chame cadastrar de novo com
    confirma_substituicao=seq.
    """

    seq: int
    faixa_chave: str
    valor_centavos: int
    prazo_dias: int
    vigente_desde: datetime


def _faixa_igual(estado, modalidade, dados):
    """A versão mais recente de uma faixa igual, agendada ou não; None se não há.

    Compara os limites já normalizados (CEP em 8 dígitos, peso em gramas). Uma
    faixa excluída não conta.
    """
    ultimas = {}
    for v in estado.versoes:
        if v.modalidade == modalidade:
            if v.faixa_chave not in ultimas or v.seq > ultimas[v.faixa_chave].seq:
                ultimas[v.faixa_chave] = v
    for v in ultimas.values():
        if not v.excluida and (v.cep_ini, v.cep_fim, v.peso_ini_g, v.peso_fim_g) == (
            dados.cep_ini,
            dados.cep_fim,
            dados.peso_ini_g,
            dados.peso_fim_g,
        ):
            return v
    return None


def _sobreposicoes(estado, nova):
    """Faixas que a nova cruza e as que ficam sem efeito, na data de início dela."""
    vigentes = faixas_vigentes(estado, nova.modalidade, nova.vigente_desde)
    sobrepostas = [
        f for f in vigentes if f.faixa_chave != nova.faixa_chave and cruzam(f, nova)
    ]
    anuladas = [
        f
        for f in sobrepostas
        if sem_efeito(f, [g for g in vigentes if g.prioridade > f.prioridade])
    ]
    return sobrepostas, anuladas


def _exigir_modalidade(estado, modalidade):
    if not any(m.id == modalidade for m in estado.modalidades):
        raise ValueError(f"Modalidade desconhecida: {modalidade}.")


def _proximo_seq(estado):
    seq = estado.proximo_seq
    estado.proximo_seq += 1
    return seq


def _ultima_versao(estado, faixa_chave):
    """A versão mais recente de uma faixa, agendada ou não; None se não existe."""
    versoes = [v for v in estado.versoes if v.faixa_chave == faixa_chave]
    return max(versoes, key=lambda v: v.seq) if versoes else None


def editar(repo, relogio, faixa_chave, formulario, autor_id):
    """Muda valor, prazo e vigência de uma faixa, gravando uma versão nova.

    A prioridade é copiada da versão anterior: editar não muda qual faixa vale
    numa sobreposição (CS-3.5).
    """
    agora = relogio.agora()
    valor, prazo, vigente_desde = validar_edicao(formulario, agora=agora)

    with repo.transacao() as estado:
        atual = _ultima_versao(estado, faixa_chave)
        if atual is None or atual.excluida:
            raise ValueError(f"Faixa desconhecida: {faixa_chave}.")
        editada = replace(
            atual,
            seq=_proximo_seq(estado),
            valor_centavos=valor,
            prazo_dias=prazo,
            vigente_desde=vigente_desde,
            registrado_em=agora,
            operacao=Operacao.ALTERACAO,
            autor_id=autor_id,
            lote_id=None,
        )
        estado.versoes.append(editada)

    return editada


def cadastrar(repo, relogio, modalidade, formulario, autor_id, confirma_substituicao=None):
    """Cadastra uma faixa nova a partir do formulário, em duas etapas.

    Valida antes de travar o arquivo: um formulário inválido levanta
    FormularioInvalido e nada é gravado.

    1. Se já existe uma faixa igual, não grava nada e devolve FaixaIgual, para
       o aviso.
    2. Com confirma_substituicao=FaixaIgual.seq, grava a substituição como uma
       versão nova da mesma faixa_chave. Conta como cadastro novo: a prioridade
       passa a ser o seq da versão. Se a faixa igual mudou depois do aviso,
       levanta Conflito e nada é gravado.
    """
    agora = relogio.agora()
    dados = validar_faixa(formulario, agora=agora)

    with repo.transacao() as estado:
        _exigir_modalidade(estado, modalidade)
        igual = _faixa_igual(estado, modalidade, dados)
        if igual is not None and confirma_substituicao is None:
            return FaixaIgual(
                seq=igual.seq,
                faixa_chave=igual.faixa_chave,
                valor_centavos=igual.valor_centavos,
                prazo_dias=igual.prazo_dias,
                vigente_desde=igual.vigente_desde,
            )
        if confirma_substituicao is not None and (
            igual is None or igual.seq != confirma_substituicao
        ):
            raise Conflito("A faixa igual mudou depois do aviso. Confira de novo.")

        seq = _proximo_seq(estado)
        faixa = Versao(
            seq=seq,
            faixa_chave=igual.faixa_chave if igual else f"f{seq}",
            modalidade=modalidade,
            cep_ini=dados.cep_ini,
            cep_fim=dados.cep_fim,
            peso_ini_g=dados.peso_ini_g,
            peso_fim_g=dados.peso_fim_g,
            valor_centavos=dados.valor_centavos,
            prazo_dias=dados.prazo_dias,
            vigente_desde=dados.vigente_desde,
            registrado_em=agora,
            prioridade=seq,
            excluida=False,
            operacao=Operacao.SUBSTITUICAO if igual else Operacao.CRIACAO,
            autor_id=autor_id,
            lote_id=None,
        )
        estado.versoes.append(faixa)
        sobrepostas, anuladas = _sobreposicoes(estado, faixa)

    return ResultadoCadastro(faixa=faixa, sobrepostas=sobrepostas, sem_efeito=anuladas)


def criar_modalidade(repo, id, nome, fator_cubagem, ativa=True):
    """Cadastra uma modalidade, como Econômico ou Expresso.

    O fator de cubagem é obrigatório: o valor ainda está em aberto no PRD, por
    isso não há valor padrão.
    """
    if (
        not isinstance(fator_cubagem, int)
        or isinstance(fator_cubagem, bool)
        or fator_cubagem <= 0
    ):
        raise ValueError("Informe o fator de cubagem da modalidade, um inteiro positivo.")

    modalidade = Modalidade(id=id, nome=nome, fator_cubagem=fator_cubagem, ativa=ativa)
    with repo.transacao() as estado:
        if any(m.id == id for m in estado.modalidades):
            raise ValueError(f"Já existe a modalidade {id}.")
        estado.modalidades.append(modalidade)
    return modalidade
