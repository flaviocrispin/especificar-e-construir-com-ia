"""O que vale na data D.

É a única regra de vigência do sistema: nenhum outro módulo filtra versões por
vigente_desde. Ela resolve agendamento, simulação em data futura e
substituição agendada.
"""

from frete.sobreposicao import cep_cruza, peso_cruza


def faixas_vigentes(estado, modalidade, data):
    """Faixas da modalidade que valem na data, em ordem de cadastro.

    Para cada faixa_chave, vale a versão de maior seq com vigente_desde <= data,
    descartada se for uma exclusão.
    """
    atuais = {}
    for versao in estado.versoes:
        if versao.modalidade != modalidade or versao.vigente_desde > data:
            continue
        anterior = atuais.get(versao.faixa_chave)
        if anterior is None or versao.seq > anterior.seq:
            atuais[versao.faixa_chave] = versao

    vigentes = [v for v in atuais.values() if not v.excluida]
    return sorted(vigentes, key=lambda v: v.prioridade)


def filtrar(faixas, cep_ini=None, cep_fim=None, peso_ini_g=None, peso_fim_g=None):
    """Faixas que cruzam com o trecho de CEP e com o trecho de peso informados.

    Cada filtro é opcional: sem CEP, não filtra por CEP; sem peso, não filtra
    por peso. O CEP tem os dois limites inclusos; o peso é "acima de X até Y".
    """
    resultado = []
    for f in faixas:
        if cep_ini is not None and not cep_cruza(f.cep_ini, f.cep_fim, cep_ini, cep_fim):
            continue
        if peso_ini_g is not None and not peso_cruza(
            f.peso_ini_g, f.peso_fim_g, peso_ini_g, peso_fim_g
        ):
            continue
        resultado.append(f)
    return resultado
