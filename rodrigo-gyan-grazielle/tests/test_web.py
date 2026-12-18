"""Testes da SPEC-003 (tela de validação).

Os textos esperados são copiados da spec, nunca da página gerada.
"""
from dataclasses import replace
from datetime import date

import pytest

from apoio_web import HOJE, SECUNDARIOS_ATACADISTA_RECUSADOS, pagina
from validador.config import ErroConfiguracao
from validador.web import criar_app, formatar_cnae, resumo_inapto


# T01 — Página inicial (CA-01.1)
def test_pagina_inicial_mostra_formulario_e_area_de_resultado(client):
    resposta = client.get("/")

    assert resposta.status_code == 200
    html = pagina(resposta)
    assert "Validar fornecedor" in html
    assert "Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal." in html
    assert "Escolha um tipo" in html
    assert ">Validar</button>" in html
    assert "O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos." in html


# T02 — Lista de tipos só com o nome (CA-01.2)
def test_lista_mostra_so_os_nomes_dos_tipos_na_ordem(client):
    html = pagina(client.get("/"))

    posicoes = [
        html.index('<option value="material_escritorio">Material de escritório</option>'),
        html.index('<option value="informatica">Informática</option>'),
        html.index('<option value="limpeza">Limpeza</option>'),
    ]
    assert posicoes == sorted(posicoes)
    for codigo in ("4761-0/03", "4647-8/01", "4751-2/01", "4651-6/01", "4649-4/08", "8121-4/00",
                   "4761003", "4647801", "4751201", "4651601", "4649408", "8121400"):
        assert codigo not in html


# T03 — Validação indisponível (CA-05.1)
DETALHE_ERRO = "tipos_compra.toml, linha 12: valor sem aspas em cnaes"


@pytest.fixture
def client_sem_tipos(busca):
    def carregar_com_erro():
        raise ErroConfiguracao(DETALHE_ERRO)

    return criar_app(carregar_tipos=carregar_com_erro, buscar_empresa=busca, hoje=HOJE).test_client()


def _confere_validacao_indisponivel(html):
    assert "Não foi possível ler o arquivo de configuração" in html
    assert DETALHE_ERRO in html
    assert "<fieldset disabled>" in html
    assert "Validação indisponível até o arquivo ser corrigido." in html


def test_arquivo_de_tipos_com_erro_deixa_a_validacao_indisponivel(client_sem_tipos):
    resposta = client_sem_tipos.get("/")

    assert resposta.status_code == 200
    _confere_validacao_indisponivel(pagina(resposta))


def test_com_arquivo_de_tipos_com_erro_nenhuma_consulta_e_feita(client_sem_tipos, busca):
    resposta = client_sem_tipos.post("/validar", data={"cnpj": "11222333000181", "tipo": "informatica"})

    assert resposta.status_code == 200
    _confere_validacao_indisponivel(pagina(resposta))
    assert busca.chamadas == []


# T04 — CNPJ vazio e tipo não escolhido (CA-03.1, CA-03.2, CA-03.3)
CAMPOS_A_CORRIGIR = "Nenhuma consulta foi feita. Corrija os campos acima."


@pytest.mark.parametrize(
    "cnpj, tipo, mensagens",
    [
        ("", "informatica", ["Informe o CNPJ"]),
        ("11.222.333/0001-81", "", ["Escolha o tipo de compra"]),
        ("   ", "", ["Informe o CNPJ", "Escolha o tipo de compra"]),
    ],
    ids=["cnpj_vazio", "sem_tipo", "os_dois_vazios"],
)
def test_campo_vazio_mostra_aviso_e_nao_consulta(client, busca, cnpj, tipo, mensagens):
    resposta = client.post("/validar", data={"cnpj": cnpj, "tipo": tipo})

    assert resposta.status_code == 200
    html = pagina(resposta)
    for mensagem in mensagens:
        assert mensagem in html
    assert CAMPOS_A_CORRIGIR in html
    assert "data-status" not in html
    assert busca.chamadas == []


def test_cada_aviso_fica_abaixo_do_seu_campo(client):
    html = pagina(client.post("/validar", data={"cnpj": "", "tipo": ""}))

    # ">texto<" para não confundir com o subtítulo "Informe o CNPJ e o tipo de compra..."
    assert html.index('id="cnpj"') < html.index(">Informe o CNPJ<") < html.index('id="tipo"')
    assert html.index('id="tipo"') < html.index(">Escolha o tipo de compra<") < html.index(">Validar</button>")


# T05 — Tipo de compra inválido (CA-03.5)
def test_tipo_fora_da_lista_mostra_aviso_e_nao_consulta(client, busca):
    resposta = client.post("/validar", data={"cnpj": "11.222.333/0001-81", "tipo": "moveis"})

    assert resposta.status_code == 200
    html = pagina(resposta)
    assert ">Tipo de compra inválido<" in html
    assert CAMPOS_A_CORRIGIR in html
    assert "data-status" not in html
    assert busca.chamadas == []


# T07 — Requisição sem os campos (HTTP 400)
@pytest.mark.parametrize(
    "dados",
    [{"tipo": "informatica"}, {"cnpj": "11222333000181"}, {}],
    ids=["sem_campo_cnpj", "sem_campo_tipo", "sem_os_dois"],
)
def test_requisicao_sem_os_campos_responde_400_e_nao_consulta(client, busca, dados):
    resposta = client.post("/validar", data=dados)

    assert resposta.status_code == 400
    assert busca.chamadas == []


def test_requisicao_sem_os_campos_responde_400_antes_de_ler_os_tipos(client_sem_tipos, busca):
    resposta = client_sem_tipos.post("/validar", data={"tipo": "informatica"})

    assert resposta.status_code == 400
    assert busca.chamadas == []



# T08 — Cartão APTO (CA-02.1, CA-02.2, CA-02.7)
@pytest.mark.parametrize("cnae, esperado", [("4751201", "4751-2/01"), ("4647801", "4647-8/01")])
def test_formatar_cnae(cnae, esperado):
    assert formatar_cnae(cnae) == esperado


def test_cartao_apto_pelo_cnae_principal(client):
    html = pagina(client.post("/validar", data={"cnpj": "11222333000181", "tipo": "informatica"}))

    assert 'data-status="APTO"' in html
    assert ">APTO<" in html
    assert "Pode seguir com a homologação." in html
    assert "Tech Norte Informática Ltda" in html
    assert "11.222.333/0001-81" in html
    assert "<dd>Informática</dd>" in html  # ">Informática<" também casaria com a opção da lista
    assert "Ramo atendido por" in html
    assert "CNAE principal 4751-2/01" in html


def test_cartao_apto_pelo_cnae_secundario(client):
    html = pagina(client.post("/validar", data={"cnpj": "12.345.678/0001-95", "tipo": "material_escritorio"}))

    assert 'data-status="APTO"' in html
    assert "CNAE secundário 4647-8/01" in html


def test_cartao_apto_mostra_so_o_cnae_que_atendeu_ao_ramo(client):
    html = pagina(client.post("/validar", data={"cnpj": "13.579.246/0001-01", "tipo": "material_escritorio"}))

    assert 'data-status="APTO"' in html
    assert html.count("CNAE secundário 4647-8/01") == 1
    for cnae in SECUNDARIOS_ATACADISTA_RECUSADOS + ("4639701",):
        assert formatar_cnae(cnae) not in html
        assert cnae not in html


# T06 — O resultado anterior some com campo vazio (CA-03.4).
# Feita depois da T08: antes do cartão APTO existir, o teste passaria sem testar nada.
def test_resultado_anterior_some_quando_o_cnpj_e_apagado(client):
    primeira = pagina(client.post("/validar", data={"cnpj": "11222333000181", "tipo": "informatica"}))
    assert 'data-status="APTO"' in primeira

    segunda = pagina(client.post("/validar", data={"cnpj": "", "tipo": "informatica"}))

    assert 'data-status="APTO"' not in segunda
    assert "Pode seguir com a homologação." not in segunda
    assert CAMPOS_A_CORRIGIR in segunda



# T09 — Cartão INAPTO e resumos (CA-02.3, CA-02.4)
@pytest.mark.parametrize(
    "quantidade, esperado",
    [
        (1, "1 motivo — informe ao fornecedor."),
        (2, "2 motivos — informe todos ao fornecedor."),
        (3, "3 motivos — informe todos ao fornecedor."),
    ],
)
def test_resumo_inapto(quantidade, esperado):
    assert resumo_inapto(quantidade) == esperado


def test_cartao_inapto_com_tres_motivos_numerados_na_ordem(client):
    html = pagina(client.post("/validar", data={"cnpj": "45.987.321/0001-60", "tipo": "informatica"}))

    assert 'data-status="INAPTO"' in html
    assert ">INAPTO<" in html
    assert "3 motivos — informe todos ao fornecedor." in html
    assert ">Motivos<" in html
    lista = html[html.index("<ol"):html.index("</ol>")]
    posicoes = [
        lista.index("Situação cadastral: BAIXADA (exigido: ATIVA)"),
        lista.index("Empresa aberta há 90 dias (mínimo: 180 dias)"),
        lista.index("Nenhum CNAE da empresa atende ao tipo de compra Informática"),
    ]
    assert posicoes == sorted(posicoes)
    assert lista.count("<li") == 3


def test_cartao_inapto_com_um_motivo_usa_o_singular(client):
    html = pagina(client.post("/validar", data={"cnpj": "55.666.777/0001-81", "tipo": "material_escritorio"}))

    assert 'data-status="INAPTO"' in html
    assert "1 motivo — informe ao fornecedor." in html
    assert "Empresa aberta há 179 dias (mínimo: 180 dias)" in html


# T10 — INAPTO sem razão social (CA-02.5, CA-02.6)
def test_cnpj_nao_encontrado_mostra_inapto_sem_razao_social(client, busca):
    busca.nao_encontrados.add("99888777000100")

    html = pagina(client.post("/validar", data={"cnpj": "99.888.777/0001-00", "tipo": "informatica"}))

    assert 'data-status="INAPTO"' in html
    assert "CNPJ não encontrado na Receita Federal" in html
    assert "1 motivo — informe ao fornecedor." in html
    assert "<dd>99.888.777/0001-00</dd>" in html
    assert "<dd>Informática</dd>" in html
    assert "Razão social" not in html


def test_cnpj_invalido_mostra_inapto_sem_razao_social_e_sem_consultar(client, busca):
    html = pagina(client.post("/validar", data={"cnpj": "12.345.678/0001-00", "tipo": "informatica"}))

    assert 'data-status="INAPTO"' in html
    assert "<li>CNPJ inválido</li>" in html
    assert "<dd>12.345.678/0001-00</dd>" in html
    assert "Razão social" not in html
    assert busca.chamadas == []



# T11 — Cartão NÃO VERIFICADO (CA-04.1, CA-04.3, CA-04.4)
TEMPO_LIMITE = "Tempo limite atingido: a Receita Federal não respondeu em 10 segundos."
ERRO_503 = "A Receita Federal não respondeu corretamente (erro 503). Tente novamente."
DATA_INCONSISTENTE = "Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta."


def _falha(causa):
    def preparar(busca):
        busca.falhas["22111000000100"] = causa
        return "22.111.000/0001-00"
    return preparar


def _data_no_futuro(busca):
    vale_azul = busca.empresas["45987321000160"]
    busca.empresas["45987321000160"] = replace(vale_azul, data_abertura=date(2026, 12, 11))
    return "45.987.321/0001-60"


@pytest.mark.parametrize(
    "preparar, causa",
    [(_falha(TEMPO_LIMITE), TEMPO_LIMITE), (_falha(ERRO_503), ERRO_503), (_data_no_futuro, DATA_INCONSISTENTE)],
    ids=["tempo_limite", "erro_503", "data_no_futuro"],
)
def test_cartao_nao_verificado_mostra_a_causa_sem_alteracao(client, busca, preparar, causa):
    cnpj = preparar(busca)

    html = pagina(client.post("/validar", data={"cnpj": cnpj, "tipo": "informatica"}))

    assert 'data-status="NAO_VERIFICADO"' in html
    assert ">NÃO VERIFICADO<" in html
    assert "O fornecedor não foi aprovado nem reprovado." in html
    assert ">Causa<" in html
    assert f"<dd>{causa}</dd>" in html
    assert f"<dd>{cnpj}</dd>" in html
    assert "<dd>Informática</dd>" in html
    assert "Tentar novamente" in html
    assert "Razão social" not in html
    assert ">Motivos<" not in html


# T12 — Tentar novamente (CA-04.2, invariante 5)
def test_tentar_novamente_repete_o_mesmo_cnpj_e_o_mesmo_tipo(client, busca):
    busca.falhas["22111000000100"] = TEMPO_LIMITE
    enviado = {"cnpj": "22.111.000/0001-00", "tipo": "informatica"}
    html = pagina(client.post("/validar", data=enviado))

    formulario = html[html.index('class="form-tentar"'):]
    formulario = formulario[:formulario.index("</form>")]
    assert 'action="/validar"' in formulario
    assert '<input type="hidden" name="cnpj" value="22.111.000/0001-00">' in formulario
    assert '<input type="hidden" name="tipo" value="informatica">' in formulario

    # Na nova tentativa, a Receita responde normalmente.
    del busca.falhas["22111000000100"]
    busca.empresas["22111000000100"] = busca.empresas["11222333000181"]
    nova = pagina(client.post("/validar", data=enviado))

    assert 'data-status="APTO"' in nova
    assert busca.chamadas == ["22111000000100", "22111000000100"]


@pytest.mark.parametrize(
    "cnpj, tipo",
    [("11222333000181", "informatica"), ("45.987.321/0001-60", "informatica")],
    ids=["apto", "inapto"],
)
def test_tentar_novamente_so_aparece_no_nao_verificado(client, cnpj, tipo):
    html = pagina(client.post("/validar", data={"cnpj": cnpj, "tipo": tipo}))

    assert "Tentar novamente" not in html
    assert "form-tentar" not in html


# T13 — Textos da Receita sempre escapados (segurança)
def test_razao_social_com_html_e_escapada(client, busca):
    tech_norte = busca.empresas["11222333000181"]
    busca.empresas["11222333000181"] = replace(tech_norte, razao_social="<script>alert(1)</script> Ltda")

    html = pagina(client.post("/validar", data={"cnpj": "11222333000181", "tipo": "informatica"}))

    assert "&lt;script&gt;alert(1)&lt;/script&gt; Ltda" in html
    assert "<script>alert(1)</script>" not in html


# T14 — Mensagem de carregamento (CA-01.3). O comportamento no navegador é conferido à mão.
def test_pagina_tem_a_mensagem_de_carregamento_escondida_e_o_script(client):
    html = pagina(client.get("/"))

    inicio = html.index('id="consultando"')
    elemento = html[html.rindex("<", 0, inicio):html.index("</div>", inicio)]
    assert "hidden" in elemento
    assert "Consultando a Receita Federal..." in elemento
    script = html[html.index("<script>"):html.index("</script>")]
    assert "consultando" in script
    assert "disabled = true" in script


# T15 — Layout e janela estreita (CA-06.1). A largura de celular é conferida à mão.
def test_pagina_adapta_a_janela_estreita_e_usa_o_estilo(client):
    html = pagina(client.get("/"))

    assert '<meta name="viewport" content="width=device-width, initial-scale=1">' in html
    assert 'href="/static/estilo.css"' in html


def test_estilo_tem_a_identidade_do_design_e_uma_coluna_na_janela_estreita(client):
    css = client.get("/static/estilo.css").get_data(as_text=True)

    for cor in ("#0B0A94", "#C4E54C", "#06BFE0"):
        assert cor in css
    assert "Poppins, system-ui, sans-serif" in css
    assert "@media (max-width:" in css
    assert "overflow-wrap: anywhere" in css
