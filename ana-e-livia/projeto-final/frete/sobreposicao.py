"""Sobreposição de faixas: calculada na leitura, nunca gravada.

CEP: intervalo com os dois limites inclusos. Peso: "acima de X até Y", ou
seja, (X, Y]. Na sobreposição, vale a faixa de maior prioridade, a cadastrada
por último.
"""

from frete.modelo import Operacao
from frete.relogio import FUSO

VALE_NO_TRECHO = "Vale no trecho em comum"
SUBSTITUIDA_EM_PARTE = "Substituída em parte"
SEM_EFEITO = "Substituída (sem efeito)"


def cep_cruza(a_ini, a_fim, b_ini, b_fim):
    """Dois intervalos de CEP, limites inclusos, têm algum CEP em comum."""
    return a_ini <= b_fim and b_ini <= a_fim


def peso_cruza(a_ini, a_fim, b_ini, b_fim):
    """Dois intervalos de peso (ini, fim] têm algum peso em comum."""
    return a_ini < b_fim and b_ini < a_fim


def cruzam(a, b):
    """Duas faixas se sobrepõem: os CEPs e os pesos se cruzam ao mesmo tempo."""
    return cep_cruza(a.cep_ini, a.cep_fim, b.cep_ini, b.cep_fim) and peso_cruza(
        a.peso_ini_g, a.peso_fim_g, b.peso_ini_g, b.peso_fim_g
    )


def sem_efeito(faixa, maiores):
    """A faixa fica sem efeito se as faixas de maior prioridade a cobrem por inteiro.

    O retângulo CEP × peso da faixa é dividido em células pelos limites das
    faixas maiores que cruzam com ela, e cada célula precisa estar coberta por
    alguma delas. O CEP vira o intervalo semiaberto [ini, fim + 1), e o peso já
    é (ini, fim]. Como os limites das células incluem os de todas as faixas,
    cada célula fica inteira dentro ou inteira fora de cada uma.
    """
    cobrem = [m for m in maiores if cruzam(m, faixa)]
    if not cobrem:
        return False

    c0, c1 = faixa.cep_ini, faixa.cep_fim + 1
    p0, p1 = faixa.peso_ini_g, faixa.peso_fim_g
    ceps = sorted(
        {c0, c1}
        | {x for m in cobrem for x in (m.cep_ini, m.cep_fim + 1) if c0 < x < c1}
    )
    pesos = sorted(
        {p0, p1}
        | {y for m in cobrem for y in (m.peso_ini_g, m.peso_fim_g) if p0 < y < p1}
    )

    for c_ini, c_fim in zip(ceps, ceps[1:]):
        for p_ini, p_fim in zip(pesos, pesos[1:]):
            coberta = any(
                m.cep_ini <= c_ini
                and c_fim <= m.cep_fim + 1
                and m.peso_ini_g <= p_ini
                and p_fim <= m.peso_fim_g
                for m in cobrem
            )
            if not coberta:
                return False
    return True


def etiquetas(faixas):
    """Etiquetas de sobreposição de cada faixa, por faixa_chave.

    faixas: as faixas que valem na data consultada (vigencia.faixas_vigentes),
    de modo que uma faixa agendada só substitui outras a partir da sua data.
    Como no protótipo: uma faixa sem efeito recebe só essa etiqueta; as outras
    podem valer sobre umas e ser substituídas em parte por outras ao mesmo tempo.
    """
    resultado = {}
    for faixa in faixas:
        cruzadas = [o for o in faixas if o is not faixa and cruzam(o, faixa)]
        maiores = [o for o in cruzadas if o.prioridade > faixa.prioridade]
        menores = [o for o in cruzadas if o.prioridade < faixa.prioridade]

        if sem_efeito(faixa, maiores):
            resultado[faixa.faixa_chave] = [SEM_EFEITO]
            continue
        rotulos = []
        if menores:
            rotulos.append(VALE_NO_TRECHO)
        if maiores:
            rotulos.append(SUBSTITUIDA_EM_PARTE)
        resultado[faixa.faixa_chave] = rotulos
    return resultado


def _substituicao_agendada(estado, faixa, data):
    """Data da substituição por faixa igual agendada depois de data; None se não há."""
    datas = [
        v.vigente_desde
        for v in estado.versoes
        if v.faixa_chave == faixa.faixa_chave
        and v.seq > faixa.seq
        and v.operacao == Operacao.SUBSTITUICAO
        and v.vigente_desde > data
    ]
    return min(datas) if datas else None


def etiquetas_da_tabela(estado, modalidade, data):
    """Etiquetas de cada faixa que vale na data, como a tabela as mostra.

    As de sobreposição e, para uma faixa com substituição agendada (CS-1.10),
    "Substituída em" seguida da data.
    """
    # Importado aqui: vigencia usa as funções de cruzamento deste módulo.
    from frete.vigencia import faixas_vigentes

    vigentes = faixas_vigentes(estado, modalidade, data)
    resultado = etiquetas(vigentes)
    for faixa in vigentes:
        quando = _substituicao_agendada(estado, faixa, data)
        if quando is not None:
            resultado[faixa.faixa_chave].append(
                f"Substituída em {quando.astimezone(FUSO):%d/%m/%Y}"
            )
    return resultado
