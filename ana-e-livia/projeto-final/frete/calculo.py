"""Cálculo do frete: a mesma função serve ao pedido e à simulação."""

from dataclasses import dataclass

from frete.modelo import Versao
from frete.unidades import ErroValidacao, fmt_faixa, fmt_peso, ler_cep
from frete.vigencia import faixas_vigentes


NAO_ENTREGAMOS = "Não entregamos nessa região"
CEP_INVALIDO = "Informe um CEP válido."


@dataclass(frozen=True)
class Cotacao:
    """Valor e prazo de uma modalidade, com a faixa e o peso usados."""

    modalidade: str
    nome: str
    valor_centavos: int
    prazo_dias: int
    faixa: Versao
    peso_real_g: int
    peso_cubado_g: int
    peso_considerado_g: int


@dataclass(frozen=True)
class ResultadoCalculo:
    """As cotações das modalidades que atendem o pedido.

    Se nenhuma atender, cotacoes fica vazio e mensagem é NAO_ENTREGAMOS.
    """

    cotacoes: tuple
    mensagem: str | None = None


def _ler_cep_existente(cep, ceps):
    """CEP com formato válido; senão, pede um CEP válido.

    Só o formato é validado (decisão do PRD): não se confere se o CEP existe.
    O parâmetro ceps fica sem uso até a T39 tirá-lo.
    """
    try:
        return ler_cep(cep, campo="cep")
    except ErroValidacao:
        raise ErroValidacao("cep", CEP_INVALIDO) from None


def _contem(faixa, cep, peso_g):
    """CEP dentro do intervalo, limites inclusos; peso "acima de X até Y"."""
    return faixa.cep_ini <= cep <= faixa.cep_fim and faixa.peso_ini_g < peso_g <= faixa.peso_fim_g


def calcular(repo, ceps, cep, peso_real_g, dimensoes_cm, data):
    """Calcula o frete de cada modalidade para um CEP, um peso e uma data.

    peso_real_g e dimensoes_cm (c, l, a) já vêm somados para o pedido.
    """
    numero = _ler_cep_existente(cep, ceps)
    estado = repo.carregar()

    cotacoes = []
    for modalidade in estado.modalidades:
        if not modalidade.ativa:
            continue
        cubado = peso_cubado_g(*dimensoes_cm, fator=modalidade.fator_cubagem)
        peso = max(peso_real_g, cubado)
        candidatas = [
            f for f in faixas_vigentes(estado, modalidade.id, data) if _contem(f, numero, peso)
        ]
        if not candidatas:
            continue
        # Sobreposição: vale a cadastrada por último, a de maior prioridade.
        # Não o maior seq: editar ou reajustar não muda qual faixa vale.
        faixa = max(candidatas, key=lambda f: f.prioridade)
        cotacoes.append(
            Cotacao(
                modalidade=modalidade.id,
                nome=modalidade.nome,
                valor_centavos=faixa.valor_centavos,
                prazo_dias=faixa.prazo_dias,
                faixa=faixa,
                peso_real_g=peso_real_g,
                peso_cubado_g=cubado,
                peso_considerado_g=peso,
            )
        )

    return ResultadoCalculo(
        cotacoes=tuple(cotacoes),
        mensagem=None if cotacoes else NAO_ENTREGAMOS,
    )


@dataclass(frozen=True)
class DetalheSimulacao:
    """Uma cotação com o que a simulação mostra a mais: a faixa e o peso usados."""

    cotacao: Cotacao
    faixa_texto: str
    origem_peso: str  # "real" ou "cubado"
    peso_texto: str


@dataclass(frozen=True)
class ResultadoSimulacao:
    detalhes: tuple
    mensagem: str | None


def simular(repo, ceps, cep, peso_real_g, dimensoes_cm, data):
    """Simula o frete numa data, inclusive futura (CS-4.2).

    Só chama calcular e acrescenta o detalhe, sem repetir nenhuma regra: a
    simulação nunca diverge do que o pedido pagaria (CS-4.3).
    """
    resultado = calcular(repo, ceps, cep, peso_real_g, dimensoes_cm, data)
    detalhes = []
    for cotacao in resultado.cotacoes:
        f = cotacao.faixa
        origem = "cubado" if cotacao.peso_cubado_g > cotacao.peso_real_g else "real"
        detalhes.append(
            DetalheSimulacao(
                cotacao=cotacao,
                faixa_texto=fmt_faixa(f.cep_ini, f.cep_fim, f.peso_ini_g, f.peso_fim_g),
                origem_peso=origem,
                peso_texto=f"{fmt_peso(cotacao.peso_considerado_g)} ({origem})",
            )
        )
    return ResultadoSimulacao(detalhes=tuple(detalhes), mensagem=resultado.mensagem)


def peso_cubado_g(comprimento_cm, largura_cm, altura_cm, fator):
    """Peso cubado em gramas: c × l × a / fator, em kg, arredondado para cima.

    Só inteiros: c × l × a × 1000 / fator, com divisão arredondada para cima.
    """
    volume = comprimento_cm * largura_cm * altura_cm
    return -(-volume * 1000 // fator)


def peso_considerado(peso_real_g, dimensoes_cm, fator):
    """O maior entre o peso real e o peso cubado, em gramas.

    Recebe o peso e as dimensões já somados: como somar os itens de um pedido
    ainda está em aberto no PRD.
    """
    return max(peso_real_g, peso_cubado_g(*dimensoes_cm, fator=fator))
