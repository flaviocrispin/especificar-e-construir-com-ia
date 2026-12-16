"""Testes das rotas e telas (front-end).

Os valores esperados são escritos à mão a partir dos exemplos do PRD e
conferidos no HTML da resposta. O back-end real só prepara os dados
(contas, perfis, turnos), nunca calcula o valor esperado.
"""

import logging
import re
from datetime import date, time
from decimal import Decimal

import pytest

from fechaturno import contas, repositorio, validacao
from fechaturno.app import criar_app
from fechaturno.calculos import Perfil
from fechaturno.manutencao import ItemManutencao


@pytest.fixture
def app(conn):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    return aplicacao


@pytest.fixture
def cliente(app):
    return app.test_client()


def html(resposta):
    return resposta.get_data(as_text=True)


# F1: app Flask com layout base para celular


def test_tela_usa_o_layout_base_para_celular(cliente):
    resposta = cliente.get("/entrar")

    assert resposta.status_code == 200
    pagina = html(resposta)
    assert '<html lang="pt-BR">' in pagina
    assert 'name="viewport" content="width=device-width, initial-scale=1"' in pagina
    assert 'href="/static/estilo.css"' in pagina
    assert 'class="topo"' in pagina
    assert "FechaTurno" in pagina.replace("<span>", "").replace("</span>", "")


def test_estilo_css_e_servido(cliente):
    resposta = cliente.get("/static/estilo.css")

    assert resposta.status_code == 200
    assert ".cartao" in html(resposta)
    resposta.close()


def test_javascript_so_do_proprio_app_e_como_extra(cliente):
    # Revisão D22 (no lugar de "sem JavaScript"): scripts só como extra, todos do próprio
    # app (nada de fora), carregados com defer e nunca escritos dentro da página.
    pagina = html(cliente.get("/entrar"))
    scripts = re.findall(r"<script[^>]*>", pagina)
    assert scripts, "a página deveria carregar o tutorial"
    for script in scripts:
        assert 'src="/static/' in script and " defer" in script, script
    assert "</script>" not in pagina.replace("></script>", "")


# F2: criar conta e entrar (CA1.1 a CA1.4)


def test_tela_de_criar_conta_tem_email_e_senha(cliente):
    pagina = html(cliente.get("/criar-conta"))

    assert 'name="email"' in pagina
    assert 'name="senha"' in pagina
    assert 'type="password"' in pagina


def test_criar_conta_entra_e_vai_para_o_perfil(cliente, conn):
    resposta = cliente.post(
        "/criar-conta", data={"nome": "Ana Souza", "tipo_veiculo": "moto", "email": "ana@exemplo.com", "senha": "senha1234"}
    )

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/perfil"
    with cliente.session_transaction() as sessao:
        assert sessao["usuario_id"] == contas.autenticar(conn, "ana@exemplo.com", "senha1234")


def test_criar_conta_com_email_repetido_mostra_erro(cliente, conn):
    contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza")

    resposta = cliente.post(
        "/criar-conta", data={"nome": "Ana Souza", "tipo_veiculo": "moto", "email": "ana@exemplo.com", "senha": "outrasenha"}
    )

    assert resposta.status_code == 200
    assert "E-mail já cadastrado" in html(resposta)
    with cliente.session_transaction() as sessao:
        assert "usuario_id" not in sessao


def test_criar_conta_com_senha_curta_mostra_erro_e_nao_cria(cliente, conn):
    resposta = cliente.post(
        "/criar-conta", data={"nome": "Ana Souza", "tipo_veiculo": "moto", "email": "ana@exemplo.com", "senha": "1234567"}
    )

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert 'class="erro"' in pagina
    assert "A senha precisa ter pelo menos 8 caracteres" in pagina
    assert 'value="ana@exemplo.com"' in pagina
    assert "1234567" not in pagina
    assert contas.autenticar(conn, "ana@exemplo.com", "1234567") is None


def test_tela_de_criar_conta_tem_nome_e_telefone(cliente):
    pagina = html(cliente.get("/criar-conta"))

    assert 'name="nome"' in pagina
    assert 'name="telefone"' in pagina
    assert 'type="tel"' in pagina


def test_criar_conta_guarda_nome_e_telefone(cliente, conn):
    cliente.post(
        "/criar-conta",
        data={"nome": "Ana Souza", "telefone": "(11) 91234-5678", "tipo_veiculo": "moto",
              "email": "ana@exemplo.com", "senha": "senha1234"},
    )

    usuario_id = contas.autenticar(conn, "ana@exemplo.com", "senha1234")
    usuario = repositorio.obter_usuario(conn, usuario_id)
    assert usuario["nome"] == "Ana Souza"
    assert usuario["telefone"] == "11912345678"


def test_criar_conta_sem_nome_mostra_erro_e_mantem_o_que_foi_digitado(cliente, conn):
    resposta = cliente.post(
        "/criar-conta",
        data={"nome": "", "telefone": "(11) 91234-5678",
              "email": "ana@exemplo.com", "senha": "senha1234"},
    )

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert "Nome: informe seu nome" in pagina
    assert 'value="ana@exemplo.com"' in pagina
    assert 'value="(11) 91234-5678"' in pagina
    assert "senha1234" not in pagina
    assert contas.autenticar(conn, "ana@exemplo.com", "senha1234") is None


def test_tela_de_entrar_tem_email_e_senha(cliente):
    pagina = html(cliente.get("/entrar"))

    assert 'name="email"' in pagina
    assert 'type="password"' in pagina
    assert 'href="/criar-conta"' in pagina


def test_entrar_vai_para_fechar_turno(cliente, conn):
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza")

    resposta = cliente.post(
        "/entrar", data={"email": "ana@exemplo.com", "senha": "senha1234"}
    )

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/turnos/novo"
    with cliente.session_transaction() as sessao:
        assert sessao["usuario_id"] == usuario_id


@pytest.mark.parametrize(
    "email, senha",
    [
        ("ana@exemplo.com", "senhaerrada"),  # senha errada
        ("bia@exemplo.com", "senha1234"),  # e-mail que não existe
    ],
)
def test_entrar_errado_mostra_mensagem_generica(cliente, conn, email, senha):
    contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza")

    resposta = cliente.post("/entrar", data={"email": email, "senha": senha})

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert "E-mail ou senha inválidos" in pagina
    assert f'value="{email}"' in pagina
    assert senha not in pagina
    with cliente.session_transaction() as sessao:
        assert "usuario_id" not in sessao


# F3: páginas protegidas e sair (CA1.5)


@pytest.fixture
def logado(cliente, conn):
    """Ana com conta criada e já dentro do app; devolve o id dela."""
    usuario_id = contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza")
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = usuario_id
    return usuario_id


@pytest.mark.parametrize(
    "caminho",
    ["/", "/perfil", "/manutencao", "/turnos/novo", "/turnos", "/turnos/1"],
)
def test_paginas_sem_login_vao_para_entrar(cliente, caminho):
    resposta = cliente.get(caminho)

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/entrar"


def test_post_sem_login_tambem_vai_para_entrar(cliente):
    resposta = cliente.post("/turnos/novo", data={"ganho": "180"})

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/entrar"


@pytest.mark.parametrize("caminho", ["/entrar", "/criar-conta"])
def test_entrar_e_criar_conta_abrem_sem_login(cliente, caminho):
    assert cliente.get(caminho).status_code == 200


def test_inicio_logado_vai_para_fechar_turno(cliente, logado):
    resposta = cliente.get("/")

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/turnos/novo"


def test_sair_limpa_a_sessao_e_vai_para_entrar(cliente, logado):
    resposta = cliente.post("/sair")

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/entrar"
    with cliente.session_transaction() as sessao:
        assert "usuario_id" not in sessao
    assert cliente.get("/perfil").headers["Location"] == "/entrar"


# F4: perfil do veículo (CA2.1, CA2.2)


def test_perfil_vazio_mostra_os_quatro_campos_e_sair(cliente, conn, logado):
    # D25: cada parte do perfil tem a própria tela; a lista do perfil tem o "Sair".
    pagina = html(cliente.get("/perfil/combustivel"))
    for campo in ("consumo", "preco_combustivel"):
        assert f'name="{campo}" inputmode="decimal" value=""' in pagina
    repositorio.salvar_perfil(conn, logado, Perfil(Decimal("40"), Decimal("6.00")))
    metas = html(cliente.get("/perfil/metas"))
    for campo in ("minimo_km", "meta_hora"):
        assert f'name="{campo}" inputmode="decimal" value=""' in metas
    assert 'action="/sair"' in html(cliente.get("/perfil"))


def test_salvar_perfil_e_ver_preenchido(cliente, conn, logado):
    resposta = cliente.post("/perfil/combustivel", data={"consumo": "40", "preco_combustivel": "6,00"})
    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/perfil"
    cliente.post("/perfil/metas", data={"minimo_km": "1.30", "meta_hora": "", "meta_semana": ""})

    assert repositorio.obter_perfil(conn, logado) == Perfil(
        Decimal("40"), Decimal("6.00"), Decimal("1.30"), None
    )
    pagina = html(cliente.get("/perfil/combustivel"))
    assert 'name="consumo" inputmode="decimal" value="40"' in pagina
    assert 'name="preco_combustivel" inputmode="decimal" value="6,00"' in pagina
    metas = html(cliente.get("/perfil/metas"))
    assert 'name="minimo_km" inputmode="decimal" value="1,30"' in metas
    assert 'name="meta_hora" inputmode="decimal" value=""' in metas


@pytest.mark.parametrize(
    "consumo, preco, mensagem",
    [
        ("0", "6,00", "Consumo (km/l): precisa ser maior que zero"),
        ("-40", "6,00", "Consumo (km/l): precisa ser maior que zero"),
        ("40", "abc", "Preço do combustível: informe um número, como 12,50"),
    ],
)
def test_perfil_invalido_mostra_erro_e_nao_salva(cliente, conn, logado, consumo, preco, mensagem):
    resposta = cliente.post("/perfil/combustivel", data={"consumo": consumo, "preco_combustivel": preco})

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert '<p class="erro"' in pagina
    assert mensagem in pagina
    assert f'name="consumo" inputmode="decimal" value="{consumo}"' in pagina
    assert f'name="preco_combustivel" inputmode="decimal" value="{preco}"' in pagina
    assert repositorio.obter_perfil(conn, logado) is None


# N3: tipo e apelido do veículo no perfil (CA2.6)


def test_perfil_tem_tipo_de_veiculo_e_apelido(cliente, logado):
    pagina = html(cliente.get("/perfil/veiculo"))

    assert 'name="tipo_veiculo" value="moto"' in pagina
    assert 'name="tipo_veiculo" value="carro"' in pagina
    assert 'name="apelido"' in pagina
    assert 'maxlength="40"' in pagina
    assert "checked" not in pagina  # perfil novo: nenhum tipo marcado


def test_salvar_veiculo_e_ver_marcado(cliente, conn, logado):
    cliente.post("/perfil/veiculo", data={"tipo_veiculo": "carro", "apelido": "Onix"})

    assert repositorio.obter_veiculo(conn, logado) == validacao.Veiculo("carro", "Onix")
    pagina = html(cliente.get("/perfil/veiculo"))
    assert 'name="tipo_veiculo" value="carro" checked' in pagina
    assert 'name="tipo_veiculo" value="moto" checked' not in pagina
    assert 'name="apelido" maxlength="40" value="Onix"' in pagina


def test_perfil_sem_tipo_mostra_erro_e_nao_salva(cliente, conn, logado):
    resposta = cliente.post("/perfil/veiculo", data={"tipo_veiculo": "", "apelido": "Crosser 150"})

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert "Tipo de veículo: escolha moto ou carro" in pagina
    assert 'name="apelido" maxlength="40" value="Crosser 150"' in pagina
    assert repositorio.obter_veiculo(conn, logado) is None


# N4: topo com "Olá", primeiro nome e veículo (CA1.8)


def test_topo_mostra_o_primeiro_nome(cliente, logado):
    pagina = html(cliente.get("/perfil"))

    assert '<p class="ola">Olá, Ana</p>' in pagina
    assert "Souza" not in pagina  # só o primeiro nome


def test_topo_mostra_o_veiculo_depois_de_salvar_o_perfil(cliente, logado):
    cliente.post("/perfil/veiculo", data={"tipo_veiculo": "moto", "apelido": "Crosser 150"})

    pagina = html(cliente.get("/perfil"))
    assert '<p class="ola">Olá, Ana · Moto · Crosser 150</p>' in pagina


def test_topo_nao_aparece_sem_login(cliente):
    assert 'class="ola"' not in html(cliente.get("/entrar"))
    assert 'class="ola"' not in html(cliente.get("/criar-conta"))


def test_nome_com_html_aparece_como_texto(cliente):
    # Segurança: o nome é digitado pelo usuário e nunca vira HTML na página.
    cliente.post(
        "/criar-conta",
        data={"nome": "<b>Zé</b> Silva", "tipo_veiculo": "moto", "email": "ze@exemplo.com", "senha": "senha1234"},
    )

    pagina = html(cliente.get("/perfil"))
    assert "&lt;b&gt;Zé&lt;/b&gt;" in pagina
    assert "<b>Zé</b>" not in pagina


# F5: fechar turno (CA3.3, CA3.4, CA3.7, CA3.8)


@pytest.fixture
def com_perfil(conn, logado):
    """Perfil do CA3.1: 40 km/l, R$ 6,00, mínimo R$ 1,30/km e meta R$ 30,00/h."""
    perfil = Perfil(Decimal("40"), Decimal("6.00"), Decimal("1.30"), Decimal("30.00"))
    repositorio.salvar_perfil(conn, logado, perfil)
    return logado


# Turno do CA3.1, como vem do formulário.
TURNO_PRD = {
    "data": "2026-12-11",
    "inicio": "18:00",
    "fim": "23:00",
    "ganho": "180,00",
    "km_inicial": "12000",
    "km_final": "12120",
}


def test_fechar_turno_tem_os_seis_campos(cliente, com_perfil):
    pagina = html(cliente.get("/turnos/novo"))

    assert 'name="data" type="date"' in pagina
    assert 'name="inicio" type="time"' in pagina
    assert 'name="fim" type="time"' in pagina
    for campo in ("ganho", "km_inicial", "km_final"):
        assert f'name="{campo}" inputmode="decimal"' in pagina
    assert 'aria-current="page">Fechar turno' in pagina


@pytest.mark.parametrize("metodo", ["get", "post"])
def test_fechar_turno_sem_perfil_vai_para_o_perfil_com_aviso(cliente, conn, logado, metodo):
    resposta = getattr(cliente, metodo)("/turnos/novo", data=TURNO_PRD)

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/perfil"
    pagina = html(cliente.get("/perfil"))
    assert '<p class="aviso"' in pagina
    assert "Configure seu veículo antes de fechar um turno" in pagina
    assert repositorio.listar_turnos(conn, logado) == []


def test_fechar_turno_valido_salva_e_vai_para_o_turno(cliente, conn, com_perfil):
    resposta = cliente.post("/turnos/novo", data=TURNO_PRD)

    turnos = repositorio.listar_turnos(conn, com_perfil)
    assert len(turnos) == 1
    assert turnos[0].data == date(2026, 12, 11)
    assert turnos[0].inicio == time(18, 0)
    assert turnos[0].fim == time(23, 0)
    assert turnos[0].resultado.ganho == Decimal("180.00")
    assert turnos[0].resultado.km == Decimal("120")
    assert resposta.status_code == 302
    assert resposta.headers["Location"] == f"/turnos/{turnos[0].id}"


def test_ganho_zero_e_aceito(cliente, conn, com_perfil):
    resposta = cliente.post("/turnos/novo", data={**TURNO_PRD, "ganho": "0"})

    assert resposta.status_code == 302
    assert len(repositorio.listar_turnos(conn, com_perfil)) == 1


@pytest.mark.parametrize(
    "mudanca, mensagem",
    [
        ({"inicio": "18:00", "fim": "18:00"}, "O fim precisa ser diferente do início"),  # CA3.3
        ({"km_inicial": "12120", "km_final": "12000"}, "O km final não pode ser menor que o inicial"),  # CA3.4
        ({"ganho": "-10,00"}, "Ganho: não pode ser negativo"),  # CA3.8
        ({"ganho": "abc"}, "Ganho: informe um número, como 12,50"),  # CA3.8
        ({"inicio": "abc"}, "Início: informe o horário como 18:30"),  # spec técnica P2
        ({"data": "abc"}, "Data: informe uma data, como 11/12/2026"),  # spec técnica P2
    ],
)
def test_turno_invalido_mostra_erro_e_nao_salva(cliente, conn, com_perfil, mudanca, mensagem):
    enviado = {**TURNO_PRD, **mudanca}

    resposta = cliente.post("/turnos/novo", data=enviado)

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert '<p class="erro"' in pagina
    assert mensagem in pagina
    assert repositorio.listar_turnos(conn, com_perfil) == []
    for campo, valor in enviado.items():
        assert f'name="{campo}"' in pagina
        assert f'value="{valor}"' in pagina


# D: resultado do turno (CA3.1, CA3.2, CA3.5, CA3.6, CA4.4, CA4.5, CA7.4)


def abrir_turno_fechado(cliente, dados):
    """Fecha o turno pelo formulário e abre a página para onde a rota levou."""
    resposta = cliente.post("/turnos/novo", data=dados)
    assert resposta.status_code == 302
    return html(cliente.get(resposta.headers["Location"]))


def linha(pagina, rotulo):
    """HTML da linha da tabela bruto × líquido cujo título é `rotulo`."""
    inicio = pagina.index(f"<tr><th>{rotulo}</th>")
    return pagina[inicio:pagina.index("</tr>", inicio)]


def test_fechar_turno_mostra_resultado_do_prd(cliente, com_perfil):
    pagina = abrir_turno_fechado(cliente, TURNO_PRD)

    # CA3.1, calculado à mão: 120 km ÷ 40 km/l = 3 l × R$ 6,00 = R$ 18,00;
    # 180 − 18 = 162; 180 ÷ 120 = 1,50; 162 ÷ 120 = 1,35; 180 ÷ 5 = 36; 162 ÷ 5 = 32,40.
    assert "<dd>120 km</dd>" in pagina
    assert "<dd>5h</dd>" in pagina
    assert "<dt>Combustível</dt><dd>R$ 18,00</dd>" in pagina
    assert '<span class="valor">R$ 162,00</span>' in pagina
    assert "<td>R$ 1,50</td>" in linha(pagina, "R$/km")
    assert "R$ 1,35" in linha(pagina, "R$/km")
    assert "<td>R$ 36,00</td>" in linha(pagina, "R$/hora")
    assert "R$ 32,40" in linha(pagina, "R$/hora")


def test_turno_da_madrugada_mostra_6h30_e_data_do_inicio(cliente, com_perfil):
    pagina = abrir_turno_fechado(cliente, {**TURNO_PRD, "inicio": "19:00", "fim": "01:30"})

    # CA3.2: 19:00 → 24:00 são 5h, mais 1h30 até 01:30 = 6h30, no dia em que começou.
    assert "<dd>6h30</dd>" in pagina
    assert "<h1>Turno de 11/12/2026</h1>" in pagina
    assert "19:00 às 01:30" in pagina


def test_turno_com_zero_km_mostra_traco_sem_veredito_de_km(cliente, com_perfil):
    pagina = abrir_turno_fechado(
        cliente,
        {**TURNO_PRD, "ganho": "30,00", "km_final": "12000", "inicio": "08:00", "fim": "11:00"},
    )

    # CA3.5: 0 km, combustível R$ 0,00 e R$/km "—" no bruto e no líquido, sem selo.
    assert "<dd>0 km</dd>" in pagina
    assert "<dt>Combustível</dt><dd>R$ 0,00</dd>" in pagina
    km = linha(pagina, "R$/km")
    assert km.count("—") == 2
    assert "veredito" not in km
    # A linha de R$/hora continua com veredito: R$ 30,00 ÷ 3h = R$ 10,00, abaixo de R$ 30,00.
    assert '<span class="veredito abaixo">abaixo</span>' in linha(pagina, "R$/hora")


def test_liquido_negativo_aparece_com_sinal(cliente, com_perfil):
    pagina = abrir_turno_fechado(
        cliente,
        {**TURNO_PRD, "ganho": "10,50", "km_final": "12100", "inicio": "08:00", "fim": "11:00"},
    )

    # CA3.6: 100 km ÷ 40 km/l = 2,5 l × R$ 6,00 = R$ 15,00; 10,50 − 15,00 = −4,50.
    assert "<dt>Combustível</dt><dd>R$ 15,00</dd>" in pagina
    assert '<span class="valor negativo">−R$ 4,50</span>' in pagina  # em vermelho (spec técnica 3.6)
    assert '<span class="veredito abaixo">abaixo</span>' in linha(pagina, "R$/km")
    assert '<span class="veredito abaixo">abaixo</span>' in linha(pagina, "R$/hora")


def test_sem_meta_nao_mostra_veredito_de_hora(cliente, conn, logado):
    repositorio.salvar_perfil(conn, logado, Perfil(Decimal("40"), Decimal("6.00"), Decimal("1.30"), None))

    pagina = abrir_turno_fechado(cliente, TURNO_PRD)

    # CA4.4: sem meta, R$ 32,40/h aparece sem selo; o mínimo continua: 1,35 ≥ 1,30.
    hora = linha(pagina, "R$/hora")
    assert "R$ 32,40" in hora
    assert "veredito" not in hora
    assert '<span class="veredito atingiu">atingiu</span>' in linha(pagina, "R$/km")


def test_veredito_fica_ao_lado_do_liquido(cliente, com_perfil):
    pagina = abrir_turno_fechado(cliente, TURNO_PRD)

    # CA4.5: bruto e líquido lado a lado; o selo fica na célula do líquido (1,35 ≥ 1,30).
    assert (
        '<td>R$ 1,50</td><td class="liquido">R$ 1,35 <span class="veredito atingiu">atingiu</span></td>'
        in linha(pagina, "R$/km")
    )


def test_resultado_mostra_linha_de_manutencao(cliente, conn, com_perfil):
    repositorio.salvar_itens_manutencao(
        conn, com_perfil, [ItemManutencao("Óleo e filtro", Decimal("150.00"), Decimal("1000"))]
    )

    pagina = abrir_turno_fechado(cliente, TURNO_PRD)

    # CA7.4: R$ 150,00 ÷ 1.000 km = R$ 0,15/km × 120 km = R$ 18,00; 180 − 18 − 18 = 144.
    assert "<dt>Manutenção</dt><dd>R$ 18,00</dd>" in pagina
    assert '<span class="valor">R$ 144,00</span>' in pagina
    assert "R$ 180,00 − R$ 18,00 combustível − R$ 18,00 manutenção" in pagina


# E: corridas do turno (CA5.1 a CA5.6)


def salvar_turno_prd(conn, usuario_id):
    """Grava direto no banco o turno do CA3.1 (R$ 180,00, 120 km, 18:00 → 23:00)."""
    return repositorio.salvar_turno(
        conn, usuario_id, date(2026, 12, 11), Decimal("180.00"), Decimal("12000"),
        Decimal("12120"), time(18, 0), time(23, 0), repositorio.obter_perfil(conn, usuario_id),
    )


def test_lancar_corrida_aparece_na_lista_com_veredito(cliente, conn, logado):
    repositorio.salvar_perfil(conn, logado, Perfil(Decimal("40"), Decimal("6.00"), Decimal("1.40"), None))
    turno_id = salvar_turno_prd(conn, logado)

    resposta = cliente.post(f"/turnos/{turno_id}/corridas", data={"valor": "12,00", "km": "8"})

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == f"/turnos/{turno_id}"
    pagina = html(cliente.get(f"/turnos/{turno_id}"))
    # CA5.1: 8 km ÷ 40 km/l = 0,2 l × R$ 6,00 = R$ 1,20; 12,00 − 1,20 = 10,80; 10,80 ÷ 8 = 1,35.
    # CA5.2: R$ 1,35 < mínimo de R$ 1,40 (o mínimo de 1,30 do CA5.1 daria "atingiu").
    assert "R$ 12,00 · 8 km" in pagina
    assert "líquido R$ 10,80 · R$ 1,35/km" in pagina
    assert '<span class="veredito abaixo">abaixo do mínimo</span>' in pagina


def test_avisos_das_corridas_aparecem_no_turno(cliente, conn, com_perfil):
    turno_id = salvar_turno_prd(conn, com_perfil)
    repositorio.adicionar_corrida(conn, com_perfil, turno_id, Decimal("170.00"), Decimal("130"))

    pagina = html(cliente.get(f"/turnos/{turno_id}"))

    # CA5.3: 170,00 ≠ 180,00, diferença 10,00. CA5.4: 130 km > 120 km do turno.
    assert (
        '<p class="aviso">As corridas somam R$ 170,00; o turno tem R$ 180,00 (diferença R$ 10,00)</p>'
        in pagina
    )
    assert '<p class="aviso">As corridas somam mais km do que o turno</p>' in pagina


def test_corrida_invalida_mostra_erro_e_nao_salva(cliente, conn, com_perfil):
    turno_id = salvar_turno_prd(conn, com_perfil)

    resposta = cliente.post(f"/turnos/{turno_id}/corridas", data={"valor": "12,00", "km": "0"})

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert '<p class="erro">Km da corrida: precisa ser maior que zero</p>' in pagina  # CA5.5
    assert 'name="valor" inputmode="decimal" value="12,00"' in pagina
    assert 'name="km" inputmode="decimal" value="0"' in pagina
    assert repositorio.obter_turno(conn, com_perfil, turno_id).corridas == []


def test_turno_sem_corridas_nao_mostra_aviso(cliente, conn, com_perfil):
    turno_id = salvar_turno_prd(conn, com_perfil)

    pagina = html(cliente.get(f"/turnos/{turno_id}"))

    # CA5.6: sem corridas, o turno funciona normalmente, sem avisos.
    assert 'class="aviso"' not in pagina
    assert f'action="/turnos/{turno_id}/corridas"' in pagina


# F: histórico e isolamento (CA6.1, CA6.3, CA6.4)


def test_historico_lista_do_mais_recente_ao_mais_antigo(cliente, conn, com_perfil):
    perfil = repositorio.obter_perfil(conn, com_perfil)
    antigo = repositorio.salvar_turno(
        conn, com_perfil, date(2026, 12, 9), Decimal("100.00"), Decimal("12000"),
        Decimal("12080"), time(8, 0), time(12, 0), perfil,
    )
    recente = salvar_turno_prd(conn, com_perfil)

    # D26: a lista de turnos saiu do histórico e fica no relatório (aqui, a semana de 07/12 a 13/12).
    pagina = html(cliente.get("/relatorio"))

    # CA6.1: 11/12 (CA3.1): líquido 162,00; 162 ÷ 120 = 1,35; 162 ÷ 5 = 32,40.
    # 09/12: 80 km ÷ 40 = 2 l × 6,00 = 12,00; 100 − 12 = 88,00; 88 ÷ 80 = 1,10; 88 ÷ 4 = 22,00.
    assert pagina.index("11/12/2026") < pagina.index("09/12/2026")
    assert (
        f'<a href="/turnos/{recente}"><span class="principal">11/12/2026 · 18:00–23:00</span>'
        '<span class="principal">R$ 162,00</span><span class="detalhe">R$ 1,35/km · R$ 32,40/h</span></a>'
    ) in pagina
    assert (
        f'<a href="/turnos/{antigo}"><span class="principal">09/12/2026 · 08:00–12:00</span>'
        '<span class="principal">R$ 88,00</span><span class="detalhe">R$ 1,10/km · R$ 22,00/h</span></a>'
    ) in pagina
    assert 'aria-current="page">Histórico' in pagina


def test_historico_vazio_mostra_botao_do_primeiro_turno(cliente, com_perfil):
    pagina = html(cliente.get("/turnos"))

    # CA6.4
    assert "Nenhum turno fechado ainda" in pagina
    assert '<a class="botao" href="/turnos/novo">Fechar o primeiro turno</a>' in pagina


def test_turno_de_outra_pessoa_responde_404(cliente, conn, com_perfil):
    bia = contas.criar_conta(conn, "bia@exemplo.com", "senha1234", "Bia Lima")
    repositorio.salvar_perfil(conn, bia, Perfil(Decimal("40"), Decimal("6.00")))
    turno_da_bia = salvar_turno_prd(conn, bia)

    # CA6.3: Ana (logada) não vê o turno da Bia, nem consegue lançar corrida nele.
    for resposta in (
        cliente.get(f"/turnos/{turno_da_bia}"),
        cliente.post(f"/turnos/{turno_da_bia}/corridas", data={"valor": "12,00", "km": "8"}),
        cliente.get("/turnos/9999"),  # turno que não existe: mesma resposta
    ):
        assert resposta.status_code == 404
        assert "Turno não encontrado" in html(resposta)
    assert repositorio.obter_turno(conn, bia, turno_da_bia).corridas == []
    assert "11/12/2026" not in html(cliente.get("/turnos"))


# C3: guia de consumo no perfil (CA2.5)


def test_perfil_tem_guia_de_consumo(cliente, logado):
    pagina = html(cliente.get("/perfil/combustivel"))

    # Abre e fecha sem JavaScript; "Como usar" aponta para /perfil/combustivel#guia-consumo (D25).
    assert '<details class="guia" id="guia-consumo">' in pagina
    assert "<summary>Não sei quanto meu veículo faz por litro</summary>" in pagina
    # Fica acima do consumo, na tela do combustível.
    assert pagina.index('id="guia-consumo"') < pagina.index('name="consumo"')
    for passo in (
        "Encha o tanque até o automático da bomba",
        "Zere o hodômetro parcial (trip)",
        "Rode normalmente até precisar abastecer, de preferência mais de meio tanque",
        "Encha de novo no mesmo posto e, se der, na mesma bomba",
        "Anote os litros que entraram e os km do parcial",
        "312 km ÷ 7,8 l = 40 km/l",
        "Repita duas ou três vezes e use a média",
    ):
        assert passo in pagina, passo


# C4 a C7: manutenção (CA7.1 a CA7.3, CA2.7)


def salvar_veiculo(conn, usuario_id, tipo):
    perfil = Perfil(Decimal("40"), Decimal("6.00"))
    repositorio.salvar_perfil(conn, usuario_id, perfil, validacao.Veiculo(tipo, ""))


# Itens do CA7.2 que só existem numa das duas listas prontas.
SO_DA_MOTO = ("Pneu dianteiro", "Pneu traseiro", "Relação (coroa, pinhão e corrente)")
SO_DO_CARRO = ("Filtro de ar", "Alinhamento e balanceamento", "Correia dentada")


@pytest.mark.parametrize(
    "tipo, tem, nao_tem, outro",
    [("moto", SO_DA_MOTO, SO_DO_CARRO, "carro"), ("carro", SO_DO_CARRO, SO_DA_MOTO, "moto")],
)
def test_manutencao_vazia_mostra_lista_pronta_do_tipo_do_veiculo(
    cliente, conn, logado, tipo, tem, nao_tem, outro
):
    salvar_veiculo(conn, logado, tipo)

    pagina = html(cliente.get("/manutencao"))

    # CA7.2 e CA2.7: sem itens salvos, vem a lista pronta do tipo do perfil.
    assert '<p class="aviso">Exemplo: confira no manual e na sua oficina</p>' in pagina
    assert 'name="nome" value="Óleo e filtro"' in pagina
    for nome in tem:
        assert f'value="{nome}"' in pagina, nome
    for nome in nao_tem:
        assert f'value="{nome}"' not in pagina, nome
    # "e ainda posso trocar"
    assert f'href="/manutencao?tipo={outro}"' in pagina
    assert 'href="/manutencao" aria-current="page">Manutenção' in pagina


def test_manutencao_troca_para_a_lista_do_outro_tipo(cliente, conn, logado):
    salvar_veiculo(conn, logado, "moto")

    pagina = html(cliente.get("/manutencao?tipo=carro"))

    assert 'value="Correia dentada"' in pagina
    assert 'value="Relação (coroa, pinhão e corrente)"' not in pagina
    assert 'href="/manutencao?tipo=moto"' in pagina


def test_manutencao_mostra_custo_por_km_de_cada_item(cliente, conn, logado):
    salvar_veiculo(conn, logado, "moto")

    resposta = cliente.post(
        "/manutencao",
        data={"acao": "salvar", "nome": ["Óleo e filtro", "Pneu traseiro"],
              "custo": ["120,00", "420"], "km_intervalo": ["1000", "8000"]},
    )

    assert resposta.status_code == 302
    assert resposta.headers["Location"] == "/manutencao"
    assert repositorio.listar_itens_manutencao(conn, logado) == [
        ItemManutencao("Óleo e filtro", Decimal("120.00"), Decimal("1000")),
        ItemManutencao("Pneu traseiro", Decimal("420"), Decimal("8000")),
    ]
    pagina = html(cliente.get("/manutencao"))
    # CA7.1 mostrado a cada 100 km (revisão D16): 120 ÷ 1.000 × 100 = R$ 12,00;
    # 420 ÷ 8.000 × 100 = R$ 5,25; soma R$ 17,25 a cada 100 km.
    # D26: a lista só tem os nomes; o custo de cada peça fica na tela dela.
    assert "<span>R$ 12,00 a cada 100 km</span>" in html(cliente.get("/manutencao/1"))
    assert "<span>R$ 5,25 a cada 100 km</span>" in html(cliente.get("/manutencao/2"))
    assert "a cada 100 km</span>" not in pagina.split('class="menu itens"')[1]
    assert '<div class="total"><span>Manutenção total</span><span>R$ 17,25 a cada 100 km</span></div>' in pagina
    assert "Exemplo: confira" not in pagina  # itens salvos já não são exemplo


def test_item_barato_aparece_em_centavos_a_cada_100_km(cliente, conn, logado):
    # Revisão D16 (no lugar da D1): R$ 71,99 a cada 20.000 km = R$ 0,0036/km,
    # que vira R$ 0,36 a cada 100 km, sem precisar de 4 casas decimais.
    salvar_veiculo(conn, logado, "moto")
    cliente.post(
        "/manutencao",
        data={"acao": "salvar", "nome": ["Fluido de freio"], "custo": ["71,99"], "km_intervalo": ["20000"]},
    )

    pagina = html(cliente.get("/manutencao/1"))  # D26: na tela da peça

    assert "<span>R$ 0,36 a cada 100 km</span>" in pagina
    assert "por km</span>" not in pagina


def test_manutencao_explica_o_que_e_o_custo_a_cada_100_km(cliente, conn, logado):
    salvar_veiculo(conn, logado, "moto")

    pagina = html(cliente.get("/manutencao"))

    assert "a cada 100 km rodados" in pagina
    # D26: a explicação vem recolhida e abre com um toque.
    assert '<details class="explica">' in pagina
    assert pagina.index('<details class="explica">') < pagina.index("a cada 100 km rodados")


@pytest.mark.parametrize(
    "custos, kms, mensagem",
    [
        (["120,00", "420"], ["1000", "0"], "Item 2: Km entre trocas: precisa ser maior que zero"),
        (["120,00", "420"], ["1000", "abc"], "Item 2: Km entre trocas: informe um número, como 12,50"),
        (["-5", "420"], ["1000", "8000"], "Item 1: Custo da troca: não pode ser negativo"),
    ],
)
def test_item_invalido_mostra_erro_e_nao_salva_nenhum(cliente, conn, logado, custos, kms, mensagem):
    salvar_veiculo(conn, logado, "moto")

    resposta = cliente.post(
        "/manutencao",
        data={"acao": "salvar", "nome": ["Óleo e filtro", "Pneu traseiro"],
              "custo": custos, "km_intervalo": kms},
    )

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert f'<p class="erro">{mensagem}</p>' in pagina  # CA7.3, spec técnica P5
    assert repositorio.listar_itens_manutencao(conn, logado) == []  # nenhum item salvo
    # D25: este envio da lista inteira é o "Usar esta lista"; a correção de um item
    # é feita na tela dele (tests/test_manutencao_lista.py).


DOIS_ITENS = {"nome": ["Óleo e filtro", "Pneu traseiro"], "custo": ["120,00", "420"],
              "km_intervalo": ["1000", "8000"]}


def test_adicionar_item_nao_salva_e_mostra_linha_vazia(cliente, conn, logado):
    # D25: "Adicionar item" abre a tela de um item em branco; abrir não salva nada.
    salvar_veiculo(conn, logado, "moto")

    assert 'href="/manutencao/novo"' in html(cliente.get("/manutencao"))
    pagina = html(cliente.get("/manutencao/novo"))

    assert repositorio.listar_itens_manutencao(conn, logado) == []
    assert 'id="nome" name="nome" value=""' in pagina
    assert 'action="/manutencao/novo"' in pagina


def test_remover_item_ao_salvar(cliente, conn, logado):
    salvar_veiculo(conn, logado, "moto")

    cliente.post("/manutencao", data={"acao": "salvar", **DOIS_ITENS})

    # D25: "Remover" fica na tela do item.
    assert 'action="/manutencao/1/remover"' in html(cliente.get("/manutencao/1"))
    resposta = cliente.post("/manutencao/1/remover")

    assert resposta.status_code == 302
    assert repositorio.listar_itens_manutencao(conn, logado) == [
        ItemManutencao("Pneu traseiro", Decimal("420"), Decimal("8000")),
    ]


# G: log de erros inesperados (design, Observabilidade)


def test_erro_inesperado_vai_para_o_log_e_mostra_pagina_amigavel(cliente, logado, monkeypatch, caplog):
    def banco_fora_do_ar(*args):
        raise RuntimeError("banco fora do ar")

    monkeypatch.setattr(repositorio, "listar_turnos", banco_fora_do_ar)

    with caplog.at_level(logging.ERROR):
        resposta = cliente.get("/turnos")

    pagina = html(resposta)
    assert resposta.status_code == 500
    assert "Algo deu errado" in pagina
    assert "Traceback" not in pagina and "banco fora do ar" not in pagina  # nada interno na tela
    erros = [r for r in caplog.records if r.levelno == logging.ERROR]
    assert len(erros) == 1  # um registro só, sem repetir o stack trace
    assert "Erro inesperado em GET /turnos" in erros[0].getMessage()
    assert erros[0].exc_info is not None  # com stack trace (log.exception)


def test_titulo_da_aba_do_fechar_turno_nao_tem_codigo(cliente, com_perfil):
    # Bug achado ao preparar o teste de clique (16/12): o <script> do fechar_turno.js
    # estava dentro do bloco do título, e a aba mostrava o código como texto.
    pagina = html(cliente.get("/turnos/novo"))

    titulo = re.search(r"<title>(.*?)</title>", pagina, re.S).group(1)
    assert titulo == "Fechar turno · FechaTurno"
    assert pagina.count("fechar_turno.js") == 1  # o script continua carregado, uma vez só
