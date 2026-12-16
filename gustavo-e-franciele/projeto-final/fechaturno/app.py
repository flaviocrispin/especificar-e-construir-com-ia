"""Rotas e sessão do FechaTurno (front-end).

As rotas só leem o formulário, chamam validacao, calculos, contas e
repositorio, e escolhem a tela. Nenhuma regra de negócio fica aqui.
"""

import logging
import os
from datetime import date, timedelta
from math import ceil
from decimal import ROUND_HALF_UP, Decimal

from flask import Flask, flash, redirect, render_template, request, session

from werkzeug.exceptions import HTTPException

from fechaturno import aplicativos, calculos, contas, manutencao, repositorio, validacao
from fechaturno.calculos import Perfil

log = logging.getLogger(__name__)

PAGINAS_PUBLICAS = {"entrar", "criar_conta", "como_usar", "static"}
CAMPOS_VEICULO = ("tipo_veiculo", "apelido")
# Revisão D25: as partes do perfil, na ordem da lista, com o título de cada tela.
SECOES_DO_PERFIL = {
    "veiculo": "Veículo",
    "combustivel": "Combustível",
    "aplicativos": "Seus aplicativos",
    "turnos": "Seus turnos",
    "metas": "Suas metas",
}
CAMPOS_TURNO = ("data", "inicio", "fim", "ganho", "km_inicial", "km_final")


def criar_app(conn, secret_key=None):
    """Cria o app usando a conexão SQLite recebida (nos testes, banco em memória)."""
    chave = secret_key or os.environ.get("SECRET_KEY")
    if not chave:
        # Sem a chave, a sessão não funciona: melhor parar aqui do que no meio do cadastro.
        raise RuntimeError("Defina a variável de ambiente SECRET_KEY antes de rodar o app")
    app = Flask(__name__)
    app.config.update(
        SECRET_KEY=chave,
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
    )
    app.config["CONN"] = conn
    app.add_template_filter(numero_br)
    app.add_template_filter(calculos.formatar_reais, "reais")
    app.add_template_filter(km_br)
    app.add_template_filter(reais_a_cada_100_km)
    app.add_template_filter(horas)
    app.add_template_filter(data_br)
    app.add_template_filter(horario)
    app.add_template_filter(decimal_html)
    app.jinja_env.globals["zero"] = Decimal("0")  # R$ 0,00 em período sem turnos (CA12.4)

    @app.before_request
    def login_obrigatorio():
        # CA1.5: fora de entrar, criar conta e o CSS, só com login. Vale também
        # para endereços que não existem, para não revelar quais existem.
        if request.endpoint in PAGINAS_PUBLICAS or "usuario_id" in session:
            return None
        return redirect("/entrar")

    @app.context_processor
    def dados_do_topo():
        # CA1.8: com login, toda página mostra "Olá", o primeiro nome e o veículo.
        if "usuario_id" not in session:
            return {}
        usuario_id = session["usuario_id"]
        usuario = repositorio.obter_usuario(conn, usuario_id)
        nome = usuario["nome"] if usuario else ""
        return {"ola": saudacao(nome, repositorio.obter_veiculo(conn, usuario_id))}

    @app.errorhandler(Exception)
    def erro_inesperado(erro):
        # Erros HTTP (404, 405...) seguem o caminho normal do Flask.
        if isinstance(erro, HTTPException):
            return erro
        # Design, Observabilidade: stack trace no log, nunca na tela.
        log.exception("Erro inesperado em %s %s", request.method, request.path)
        return render_template("erro.html"), 500

    @app.get("/")
    def inicio():
        return redirect("/turnos/novo")

    @app.get("/como-usar")
    def como_usar():
        return render_template("como_usar.html")  # H8: abre com ou sem login (CA1.5)

    @app.route("/criar-conta", methods=["GET", "POST"])
    def criar_conta():
        # A senha nunca volta para a tela; o resto volta preenchido se der erro.
        digitado = {
            campo: request.form.get(campo, "") for campo in ("nome", "telefone", "tipo_veiculo", "email")
        }
        if request.method == "POST":
            try:
                usuario_id = contas.criar_conta(
                    conn,
                    digitado["email"],
                    request.form.get("senha", ""),
                    digitado["nome"],
                    digitado["telefone"],
                    tipo_veiculo=digitado["tipo_veiculo"],  # obrigatório na tela (revisão D17)
                )
            except ValueError as erro:
                return render_template(
                    "criar_conta.html", **digitado, erro=str(erro), tutorial=request.form.get("tutorial") == "1"
                )
            _entrar_na_sessao(usuario_id)
            # Revisão D22: quem veio pelo "Começar o tutorial" segue nele depois do cadastro.
            return redirect("/perfil?tutorial=1" if request.form.get("tutorial") == "1" else "/perfil")
        return render_template("criar_conta.html", **digitado, tutorial=request.args.get("tutorial") == "1")

    @app.route("/entrar", methods=["GET", "POST"])
    def entrar():
        email = request.form.get("email", "")
        if request.method == "POST":
            usuario_id = contas.autenticar(conn, email, request.form.get("senha", ""))
            if usuario_id is None:
                # CA1.4: não diz se o erro foi no e-mail ou na senha.
                return render_template("entrar.html", email=email, erro="E-mail ou senha inválidos")
            _entrar_na_sessao(usuario_id)
            return redirect("/turnos/novo")
        return render_template("entrar.html", email=email)

    @app.get("/perfil")
    def perfil():
        """CA11.1 (D25): a lista das cinco partes, cada uma com o resumo do que está salvo."""
        usuario_id = session["usuario_id"]
        salvo = repositorio.obter_perfil(conn, usuario_id)
        return render_template(
            "perfil.html", linhas=_linhas_do_perfil(conn, usuario_id, salvo), perfil_novo=salvo is None,
        )

    @app.route("/perfil/<secao>", methods=["GET", "POST"])
    def perfil_secao(secao):
        """CA11.2: a tela de uma parte do perfil; salvar volta à lista com "Salvo"."""
        if secao not in SECOES_DO_PERFIL:
            return render_template("nao_encontrado.html", mensagem="Página não encontrada"), 404
        usuario_id = session["usuario_id"]
        salvo = repositorio.obter_perfil(conn, usuario_id)
        if secao == "metas" and salvo is None:
            flash("Preencha o combustível antes das metas")  # CA11.3
            return redirect("/perfil/combustivel")
        if request.method == "POST":
            try:
                _salvar_secao(conn, usuario_id, secao, salvo)
            except ValueError as erro:
                return render_template(
                    "perfil_secao.html", secao=secao, titulo=SECOES_DO_PERFIL[secao],
                    erro=str(erro), **_campos_digitados(conn, usuario_id, secao),
                )
            flash("Salvo")
            return redirect("/perfil")
        return render_template(
            "perfil_secao.html", secao=secao, titulo=SECOES_DO_PERFIL[secao],
            **_campos_salvos(conn, usuario_id, secao, salvo),
        )

    @app.route("/manutencao", methods=["GET", "POST"])
    def manutencao_itens():
        """CA11.4 (D25): a lista, uma linha por item. O POST é o "Usar esta lista" (CA11.5)."""
        usuario_id = session["usuario_id"]
        if request.method == "POST":
            linhas = _linhas_do_formulario()
            itens = []
            # CA7.3: valida a lista inteira antes de salvar; com um erro, nada é salvo.
            for numero, linha in enumerate(linhas, start=1):
                try:
                    itens.append(validacao.validar_item(
                        linha["nome"], linha["custo"], linha["km_intervalo"], linha["marca"]))
                except ValueError as erro:
                    return render_template(
                        "manutencao.html", **_tela_da_manutencao(conn, usuario_id), erro=f"Item {numero}: {erro}",
                    )
            repositorio.salvar_itens_manutencao(conn, usuario_id, itens)
            return redirect("/manutencao")
        return render_template("manutencao.html", **_tela_da_manutencao(conn, usuario_id))

    @app.route("/manutencao/<item>", methods=["GET", "POST"])
    def manutencao_item(item):
        """CA11.4 e CA11.5: a tela de um item; salvar grava a lista inteira com a mudança."""
        usuario_id = session["usuario_id"]
        itens, e_exemplo, tipo = _itens_e_tipo(conn, usuario_id)
        if item == "novo":
            indice, atual = None, None
        elif item.isdigit() and 1 <= int(item) <= len(itens):
            indice = int(item) - 1
            atual = itens[indice]
        else:
            return render_template("nao_encontrado.html", mensagem="Item não encontrado"), 404
        acao = f"/manutencao/{item}" + _sufixo_do_tipo(e_exemplo, tipo)
        if request.method == "POST":
            digitado = {campo: request.form.get(campo, "") for campo in ("nome", "marca", "custo", "km_intervalo")}
            try:
                novo = validacao.validar_item(digitado["nome"], digitado["custo"], digitado["km_intervalo"], digitado["marca"])
            except ValueError as erro:
                return render_template("manutencao_item.html", item=digitado, acao=acao, indice=indice, erro=str(erro))
            itens = list(itens)
            if indice is None:
                itens.append(novo)
            else:
                itens[indice] = novo
            repositorio.salvar_itens_manutencao(conn, usuario_id, itens)
            flash("Item salvo")
            return redirect("/manutencao")
        campos = {"nome": "", "marca": "", "custo": "", "km_intervalo": ""} if atual is None else {
            "nome": atual.nome, "marca": atual.marca, "custo": numero_br(atual.custo),
            "km_intervalo": numero_br(atual.km_intervalo)}
        detalhe = None if atual is None else {**campos, "custo_km": manutencao.custo_do_item(atual)}
        return render_template("manutencao_item.html", item=campos, acao=acao, indice=indice, detalhe=detalhe,
                               remover=f"/manutencao/{item}/remover" + _sufixo_do_tipo(e_exemplo, tipo))

    @app.post("/manutencao/<int:numero>/remover")
    def manutencao_remover(numero):
        usuario_id = session["usuario_id"]
        itens, _, _ = _itens_e_tipo(conn, usuario_id)
        if not 1 <= numero <= len(itens):
            return render_template("nao_encontrado.html", mensagem="Item não encontrado"), 404
        repositorio.salvar_itens_manutencao(conn, usuario_id, [i for n, i in enumerate(itens, start=1) if n != numero])
        flash("Item removido")
        return redirect("/manutencao")

    @app.route("/turnos/novo", methods=["GET", "POST"])
    def fechar_turno():
        usuario_id = session["usuario_id"]
        perfil_atual = repositorio.obter_perfil(conn, usuario_id)
        if perfil_atual is None:
            flash("Configure seu veículo antes de fechar um turno")  # CA3.7
            return redirect("/perfil")
        valores = {campo: request.form.get(campo, "") for campo in CAMPOS_TURNO}
        linhas_app = _linhas_app_do_formulario()
        if request.method == "GET":
            valores["data"] = date.today().isoformat()  # quem fecha o turno de ontem troca a data
            # Revisão D18: uma linha para cada aplicativo do perfil, mais uma em branco.
            linhas_app = [{"app": app, "valor": "", "corridas": ""} for app in repositorio.obter_apps(conn, usuario_id)]
        linhas_app = linhas_app + [{"app": "", "valor": "", "corridas": ""}] * max(0, 1 - _linhas_vazias(linhas_app))
        tela = {"valores": valores, "linhas_app": linhas_app, "sugestoes": aplicativos.APLICATIVOS}
        tela["periodos"] = _periodos_para_tela(repositorio.obter_periodos(conn, usuario_id))
        escolhido = request.form.get("periodo")
        if request.method == "POST" and escolhido:
            # Revisão D19, sem JavaScript: o toque no período só preenche início e fim.
            for periodo in tela["periodos"]:
                if periodo["nome"] == escolhido:
                    valores["inicio"], valores["fim"] = periodo["inicio"], periodo["fim"]
            return render_template("fechar_turno.html", **tela, passos=_primeiros_passos(conn, usuario_id))
        if request.method == "POST":
            try:
                digitado = _turno_digitado(valores, linhas_app)
                turno_id = repositorio.salvar_turno(conn, usuario_id, perfil=perfil_atual, **digitado)
            except ValueError as erro:
                return render_template(
                    "fechar_turno.html", **tela, erro=str(erro), passos=_primeiros_passos(conn, usuario_id),
                )
            return redirect(f"/turnos/{turno_id}")
        return render_template("fechar_turno.html", **tela, passos=_primeiros_passos(conn, usuario_id))

    @app.get("/turnos")
    def historico():
        usuario_id = session["usuario_id"]
        turnos = repositorio.listar_turnos(conn, usuario_id)
        # CA12.2: a semana do turno mais recente (D23), ou a escolhida pelas setas ou pela lista.
        referencia = _data_do_parametro(request.args.get("semana")) or (turnos[0].data if turnos else date.today())
        inicio, fim = calculos.semana_de(referencia)
        da_semana = [t for t in turnos if inicio <= t.data <= fim]
        soma = calculos.somar(t.resultado for t in da_semana) if da_semana else None
        semana = {
            "inicio": inicio, "fim": fim, "soma": soma,
            "anterior": inicio - timedelta(days=7), "seguinte": inicio + timedelta(days=7),
            "opcoes": _opcoes_de_semana(turnos),
            "meta": _meta_da_semana(repositorio.obter_meta_semana(conn, usuario_id), soma),
        }
        return render_template("historico.html", turnos=turnos, semana=semana)

    @app.get("/relatorio")
    def relatorio():
        """CA12.3 e CA12.4: Dia, Semana ou Mês, com setas, barras do líquido por dia e o detalhe."""
        turnos = repositorio.listar_turnos(conn, session["usuario_id"])
        periodo = request.args.get("periodo")
        periodo = periodo if periodo in ("dia", "semana", "mes") else "semana"
        referencia = _data_do_parametro(request.args.get("data")) or (turnos[0].data if turnos else date.today())
        tela = _periodo_do_relatorio(periodo, referencia)
        do_periodo = [t for t in turnos if tela["inicio"] <= t.data <= tela["fim"]]
        tela["turnos"] = do_periodo
        tela["dias"] = _por_dia(do_periodo)  # CA6.1 e CA6.5 (D26): a lista de turnos fica aqui
        tela["soma"] = calculos.somar(t.resultado for t in do_periodo) if do_periodo else None
        tela["corridas"] = sum(_corridas_feitas(t) for t in do_periodo)
        tela["barras"] = _barras(periodo, tela["inicio"], tela["fim"], do_periodo)
        return render_template("relatorio.html", periodo=periodo, **tela)

    @app.get("/turnos/<int:turno_id>")
    def ver_turno(turno_id):
        turno = repositorio.obter_turno(conn, session["usuario_id"], turno_id)
        if turno is None:
            return _turno_nao_encontrado()
        return render_template(
            "resultado.html", turno=turno, corrida={}, por_app=aplicativos.resumir([turno.apps]),
            total_do_dia=_total_do_dia(conn, session["usuario_id"], turno.data),
        )

    @app.route("/turnos/<int:turno_id>/editar", methods=["GET", "POST"])
    def editar_turno(turno_id):
        """CA6.8: o formulário de fechar turno, preenchido; salva com o perfil da época (D24)."""
        usuario_id = session["usuario_id"]
        turno = repositorio.obter_turno(conn, usuario_id, turno_id)
        if turno is None:
            return _turno_nao_encontrado()  # CA6.11
        if request.method == "GET":
            valores, linhas_app = _valores_do_turno(turno)
        else:
            valores = {campo: request.form.get(campo, "") for campo in CAMPOS_TURNO}
            linhas_app = _linhas_app_do_formulario()
        linhas_app = linhas_app + [{"app": "", "valor": "", "corridas": ""}] * max(0, 1 - _linhas_vazias(linhas_app))
        tela = {
            "valores": valores, "linhas_app": linhas_app, "sugestoes": aplicativos.APLICATIVOS, "editando": turno,
            "periodos": _periodos_para_tela(repositorio.obter_periodos(conn, usuario_id)),
        }
        escolhido = request.form.get("periodo")
        if request.method == "POST" and escolhido:
            for periodo in tela["periodos"]:
                if periodo["nome"] == escolhido:
                    valores["inicio"], valores["fim"] = periodo["inicio"], periodo["fim"]
            return render_template("fechar_turno.html", **tela)
        if request.method == "POST":
            try:
                repositorio.editar_turno(conn, usuario_id, turno_id, **_turno_digitado(valores, linhas_app))
            except ValueError as erro:
                return render_template("fechar_turno.html", **tela, erro=str(erro))
            flash("Turno atualizado")
            return redirect(f"/turnos/{turno_id}")
        return render_template("fechar_turno.html", **tela)

    @app.route("/turnos/<int:turno_id>/apagar", methods=["GET", "POST"])
    def apagar_turno(turno_id):
        """CA6.9: GET mostra o que vai sumir; só o POST do botão de confirmar apaga."""
        usuario_id = session["usuario_id"]
        turno = repositorio.obter_turno(conn, usuario_id, turno_id)
        if turno is None:
            return _turno_nao_encontrado()  # CA6.11
        if request.method == "POST":
            repositorio.apagar_turno(conn, usuario_id, turno_id)
            flash("Turno apagado")
            return redirect("/turnos")
        return render_template(
            "confirmar_apagar.html",
            titulo="Apagar este turno?",
            descricao=f"{data_br(turno.data)} · {horario(turno.inicio)}–{horario(turno.fim)}",
            liquido=turno.resultado.liquido,
            aviso="As corridas e os aplicativos deste turno também somem. Não dá para desfazer.",
            acao=f"/turnos/{turno_id}/apagar", botao="Apagar turno", voltar=f"/turnos/{turno_id}",
        )

    @app.get("/dias/<dia>")
    def ver_dia(dia):
        """CA6.10: o painel com a conta inteira do dia e os turnos dele."""
        data, turnos = _turnos_do_dia(conn, session["usuario_id"], dia)
        if not turnos:
            return _dia_vazio()
        soma = calculos.somar(t.resultado for t in turnos)
        return render_template("dia.html", data=data, turnos=turnos, soma=soma)

    @app.route("/dias/<dia>/apagar", methods=["GET", "POST"])
    def apagar_dia(dia):
        usuario_id = session["usuario_id"]
        data, turnos = _turnos_do_dia(conn, usuario_id, dia)
        if not turnos:
            return _dia_vazio()  # CA6.11: dia sem turnos da pessoa, mesmo que outra tenha
        if request.method == "POST":
            repositorio.apagar_dia(conn, usuario_id, data)
            flash("Dia apagado")
            return redirect("/turnos")
        soma = calculos.somar(t.resultado for t in turnos)
        plural = "turno" if soma.turnos == 1 else "turnos"
        return render_template(
            "confirmar_apagar.html",
            titulo=f"Apagar o dia {data_br(data)}?",
            descricao=f"{soma.turnos} {plural}", liquido=soma.liquido,
            aviso="Todos os turnos deste dia somem, com as corridas e os aplicativos. Não dá para desfazer.",
            acao=f"/dias/{dia}/apagar", botao="Apagar o dia", voltar=f"/dias/{dia}",
        )

    @app.post("/turnos/<int:turno_id>/corridas")
    def lancar_corrida(turno_id):
        usuario_id = session["usuario_id"]
        turno = repositorio.obter_turno(conn, usuario_id, turno_id)
        if turno is None:
            return _turno_nao_encontrado()
        corrida = {campo: request.form.get(campo, "") for campo in ("valor", "km")}
        try:
            repositorio.adicionar_corrida(
                conn,
                usuario_id,
                turno_id,
                validacao.para_decimal(corrida["valor"], "Valor da corrida"),
                validacao.para_decimal(corrida["km"], "Km da corrida"),
            )
        except ValueError as erro:
            # CA5.5: o erro aparece no cartão de corridas, com o que foi digitado.
            return render_template(
                "resultado.html", turno=turno, corrida=corrida, erro=str(erro), por_app=aplicativos.resumir([turno.apps])
            )
        return redirect(f"/turnos/{turno_id}")

    @app.get("/aplicativos")
    def comparar_aplicativos():
        # Revisão D18: onde vale mais a pena trabalhar, somando os turnos separados por app.
        return render_template("aplicativos.html", resumo=repositorio.resumo_por_app(conn, session["usuario_id"]))

    @app.post("/sair")
    def sair():
        session.clear()
        return redirect("/entrar")

    return app


def numero_br(valor):
    """Número para um campo de formulário, com vírgula: Decimal("6.00") vira "6,00"."""
    if valor is None:
        return ""
    return format(valor, "f").replace(".", ",")


def reais_a_cada_100_km(valor):
    """Custo de manutenção a cada 100 km (revisão D16): Decimal("0.12") vira "R$ 12,00 a cada 100 km".

    Por km, os valores eram pequenos demais para ler ("R$ 0,0036 por km").
    """
    return f"{calculos.formatar_reais(valor * 100)} a cada 100 km"


def _itens_e_tipo(conn, usuario_id):
    """Itens da manutenção, se são a lista pronta e de qual tipo (CA2.7: ?tipo= troca a lista pronta)."""
    itens, e_exemplo = repositorio.itens_para_editar(conn, usuario_id)
    veiculo = repositorio.obter_veiculo(conn, usuario_id)
    tipo = veiculo.tipo if veiculo else "moto"
    if e_exemplo and request.args.get("tipo") in validacao.TIPOS_DE_VEICULO:
        tipo = request.args["tipo"]
        itens = manutencao.itens_exemplo(tipo)
    return itens, e_exemplo, tipo


def _sufixo_do_tipo(e_exemplo, tipo):
    """Na lista pronta de outro tipo (?tipo=carro), os links levam o tipo junto para a tela do item."""
    return f"?tipo={tipo}" if e_exemplo and request.args.get("tipo") == tipo else ""


def _tela_da_manutencao(conn, usuario_id):
    """Lista da manutenção (CA11.4): uma linha por item, com o custo a cada 100 km e o total."""
    itens, e_exemplo, tipo = _itens_e_tipo(conn, usuario_id)
    linhas = [
        {"numero": numero, "nome": item.nome, "marca": item.marca, "custo": numero_br(item.custo),
         "km_intervalo": numero_br(item.km_intervalo), "custo_km": manutencao.custo_do_item(item)}
        for numero, item in enumerate(itens, start=1)
    ]
    return {"linhas": linhas, "e_exemplo": e_exemplo, "tipo": tipo, "total": manutencao.custo_por_km(itens),
            "sufixo": _sufixo_do_tipo(e_exemplo, tipo)}


def _linhas_do_formulario():
    """Itens de manutenção como vieram do formulário, na ordem da tela."""
    nomes = request.form.getlist("nome")
    marcas = request.form.getlist("marca") + [""] * len(nomes)  # sem o campo, marca em branco
    return [
        {"nome": nome, "marca": marca, "custo": custo, "km_intervalo": km}
        for nome, marca, custo, km in zip(
            nomes, marcas, request.form.getlist("custo"), request.form.getlist("km_intervalo"),
        )
    ]


def km_br(valor):
    """Km para a tela: sem casas quando inteiro ("120 km"), com vírgula se não."""
    if valor == valor.to_integral_value():
        return f"{int(valor)} km"
    return f"{numero_br(valor.normalize())} km"


def horas(tempo):
    """Duração do turno para a tela: "5h" ou "6h30"."""
    horas_inteiras, segundos = divmod(int(tempo.total_seconds()), 3600)
    minutos = segundos // 60
    return f"{horas_inteiras}h{minutos:02d}" if minutos else f"{horas_inteiras}h"


def data_br(dia):
    """Data para a tela: "11/12/2026"."""
    return dia.strftime("%d/%m/%Y")


def horario(hora):
    """Horário para a tela: "18:00"."""
    return hora.strftime("%H:%M")


def saudacao(nome, veiculo):
    """Texto do topo (CA1.8): "Olá, Gustavo · Moto · Crosser 150".

    Sem nome (conta antiga), fica "Olá!"; sem veículo, só a saudação.
    """
    partes = (nome or "").split()
    textos = [f"Olá, {partes[0]}" if partes else "Olá!"]
    if veiculo is not None:
        textos.append(veiculo.tipo.capitalize())
        if veiculo.apelido:
            textos.append(veiculo.apelido)
    return " · ".join(textos)


def decimal_html(valor):
    """Número para atributos HTML, com ponto: Decimal("1.35") vira "1.35" (medidores)."""
    return format(valor, "f")


def _primeiros_passos(conn, usuario_id):
    """Guia dentro do uso: o que já foi feito e o que falta, na ordem de uso.

    Some quando os três estão feitos. Só lê o que já existe no banco.
    """
    passos = [
        ("Configure o veículo", "/perfil", repositorio.obter_perfil(conn, usuario_id) is not None),
        ("Salve a manutenção", "/manutencao", bool(repositorio.listar_itens_manutencao(conn, usuario_id))),
        ("Feche o primeiro turno", "#fechar", bool(repositorio.listar_turnos(conn, usuario_id))),
    ]
    if all(feito for _, _, feito in passos):
        return None
    return passos


def _linhas_app_do_formulario():
    """Linhas "aplicativo, ganho, corridas" como foram digitadas (para voltar na tela)."""
    apps = request.form.getlist("app")
    valores = request.form.getlist("valor_app")
    corridas = request.form.getlist("corridas_app")
    return [
        {"app": a, "valor": v, "corridas": c}
        for a, v, c in zip(apps, valores + [""] * len(apps), corridas + [""] * len(apps))
    ]


def _periodos_para_tela(periodos):
    """Lista na ordem do dia: [{"nome": "manha", "rotulo": "Manhã", "inicio": "06:00", "fim": "11:00"}, ...]."""
    return [
        {"nome": nome, "rotulo": rotulo,
         "inicio": periodos[nome][0].strftime("%H:%M"), "fim": periodos[nome][1].strftime("%H:%M")}
        for nome, rotulo in validacao.PERIODOS
    ]


def _periodos_digitados(textos, conn, usuario_id):
    """Na tela de erro do perfil, os horários voltam como foram digitados."""
    salvos = _periodos_para_tela(repositorio.obter_periodos(conn, usuario_id))
    for periodo in salvos:
        periodo["inicio"] = textos.get(f"{periodo['nome']}_inicio", periodo["inicio"])
        periodo["fim"] = textos.get(f"{periodo['nome']}_fim", periodo["fim"])
    return salvos


def _por_dia(turnos):
    """Turnos agrupados por dia, na ordem do histórico; "soma" só com dois turnos ou mais (CA6.5)."""
    dias = []
    for turno in turnos:
        if not dias or dias[-1]["data"] != turno.data:
            dias.append({"data": turno.data, "turnos": []})
        dias[-1]["turnos"].append(turno)
    for dia in dias:
        dia["soma"] = calculos.somar(t.resultado for t in dia["turnos"]) if len(dia["turnos"]) > 1 else None
    return dias


MESES = ("Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro",
         "Outubro", "Novembro", "Dezembro")
DIAS_DA_SEMANA = ("Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom")


def _data_do_parametro(texto):
    """Data de um parâmetro da URL ("2026-12-14"); texto inválido vira None."""
    try:
        return date.fromisoformat(texto or "")
    except ValueError:
        return None


def _intervalo(inicio, fim):
    return f"{inicio.strftime('%d/%m')} a {fim.strftime('%d/%m')}"


def _opcoes_de_semana(turnos):
    """Semanas para escolher (CA12.2): as que têm turnos, a atual e a passada, da mais nova à mais velha."""
    contagem = {}
    for turno in turnos:
        segunda = calculos.semana_de(turno.data)[0]
        contagem[segunda] = contagem.get(segunda, 0) + 1
    atual = calculos.semana_de(date.today())[0]
    nomes = {atual: "Semana atual", atual - timedelta(days=7): "Semana passada"}
    opcoes = []
    for segunda in sorted(set(contagem) | set(nomes), reverse=True):
        rotulo = _intervalo(segunda, segunda + timedelta(days=6))
        if segunda in contagem:
            rotulo += f" · {contagem[segunda]} turno{'s' if contagem[segunda] > 1 else ''}"
        else:
            rotulo = f"{nomes[segunda]} · {rotulo}"
        opcoes.append({"segunda": segunda, "rotulo": rotulo})
    return opcoes


def _meta_da_semana(meta, soma):
    """Progresso contra a meta da semana, sobre o líquido (CA12.1, D25); None sem meta."""
    if meta is None:
        return None
    liquido = soma.liquido if soma else Decimal("0")
    faltam = meta - liquido
    ritmo = soma.rs_hora_liquido if soma and soma.rs_hora_liquido > 0 else None
    return {
        "valor": meta,
        "liquido": liquido,
        "porcento": int(min(max(liquido, Decimal("0")) / meta * 100, Decimal("100"))),
        "faltam": faltam if faltam > 0 else None,
        "ritmo": ritmo,
        "horas": ceil(faltam / ritmo) if faltam > 0 and ritmo else None,
    }


def _periodo_do_relatorio(periodo, referencia):
    """Início, fim, título e as datas das setas do período do relatório (CA12.3)."""
    if periodo == "dia":
        return {"inicio": referencia, "fim": referencia, "titulo": data_br(referencia),
                "anterior": referencia - timedelta(days=1), "seguinte": referencia + timedelta(days=1)}
    if periodo == "semana":
        inicio, fim = calculos.semana_de(referencia)
        return {"inicio": inicio, "fim": fim, "titulo": _intervalo(inicio, fim),
                "anterior": inicio - timedelta(days=7), "seguinte": inicio + timedelta(days=7)}
    inicio = referencia.replace(day=1)
    seguinte = (inicio + timedelta(days=32)).replace(day=1)
    return {"inicio": inicio, "fim": seguinte - timedelta(days=1),
            "titulo": f"{MESES[inicio.month - 1]} de {inicio.year}",
            "anterior": (inicio - timedelta(days=1)).replace(day=1), "seguinte": seguinte}


def _corridas_feitas(turno):
    """Corridas informadas nos aplicativos; sem aplicativos, as lançadas uma a uma (D25)."""
    if turno.apps:
        return sum(a.corridas for a in turno.apps)
    return len(turno.corridas)


def _barras(periodo, inicio, fim, turnos):
    """Líquido de cada dia, com a altura da barra em %: 7 na semana, um por dia no mês, nenhuma no dia."""
    if periodo == "dia":
        return []
    dias = [inicio + timedelta(days=i) for i in range((fim - inicio).days + 1)]
    valores = [sum((t.resultado.liquido for t in turnos if t.data == d), Decimal("0")) for d in dias]
    maior = max(valores) if valores and max(valores) > 0 else None
    return [
        {"rotulo": DIAS_DA_SEMANA[d.weekday()] if periodo == "semana" else d.strftime("%d/%m"),
         "curto": DIAS_DA_SEMANA[d.weekday()] if periodo == "semana" else str(d.day),
         "valor": v, "altura": int(max(v, Decimal("0")) / maior * 100) if maior else 0}
        for d, v in zip(dias, valores)
    ]


def _turno_digitado(valores, linhas_app):
    """Converte o formulário de turno (fechar ou editar); levanta ValueError citando o campo.

    Com aplicativos, o ganho é a soma deles; sem, vale o campo "Ganho" (revisão D18).
    """
    data = validacao.para_data(valores["data"], "Data")
    ganhos = validacao.validar_ganhos_app(
        [l["app"] for l in linhas_app], [l["valor"] for l in linhas_app], [l["corridas"] for l in linhas_app]
    )
    ganho = sum((g.valor for g in ganhos), Decimal("0")) if ganhos else validacao.para_decimal(valores["ganho"], "Ganho")
    return {
        "data": data,
        "ganho": ganho,
        "km_inicial": validacao.para_decimal(valores["km_inicial"], "Km inicial"),
        "km_final": validacao.para_decimal(valores["km_final"], "Km final"),
        "inicio": validacao.para_horario(valores["inicio"], "Início"),
        "fim": validacao.para_horario(valores["fim"], "Fim"),
        "apps": ganhos,
    }


def _valores_do_turno(turno):
    """O turno salvo como apareceria no formulário (CA6.8): números com vírgula."""
    valores = {
        "data": turno.data.isoformat(),
        "inicio": horario(turno.inicio),
        "fim": horario(turno.fim),
        "ganho": "" if turno.apps else numero_br(turno.resultado.ganho),
        "km_inicial": numero_br(turno.km_inicial),
        "km_final": numero_br(turno.km_final),
    }
    linhas_app = [
        {"app": a.app, "valor": numero_br(a.valor), "corridas": str(a.corridas) if a.corridas else ""}
        for a in turno.apps
    ]
    return valores, linhas_app


def _turnos_do_dia(conn, usuario_id, texto):
    """Data do endereço ("2026-12-15") e os turnos da pessoa nela; data inválida não tem turnos."""
    try:
        data = date.fromisoformat(texto)
    except ValueError:
        return None, []
    return data, [t for t in repositorio.listar_turnos(conn, usuario_id) if t.data == data]


def _dia_vazio():
    return render_template("nao_encontrado.html", mensagem="Nenhum turno neste dia"), 404


def _total_do_dia(conn, usuario_id, dia):
    """Total do dia no resultado de um turno, quando o dia tem dois turnos ou mais (CA6.7)."""
    do_dia = [t.resultado for t in repositorio.listar_turnos(conn, usuario_id) if t.data == dia]
    return calculos.somar(do_dia) if len(do_dia) > 1 else None


def _linhas_do_perfil(conn, usuario_id, salvo):
    """Linhas da lista do perfil (CA11.1): rota, ícone, título e o resumo do que está salvo."""
    veiculo = repositorio.obter_veiculo(conn, usuario_id)
    apps = repositorio.obter_apps(conn, usuario_id)
    meta_semana = repositorio.obter_meta_semana(conn, usuario_id)
    metas = []
    if salvo and salvo.minimo_km is not None:
        metas.append(f"{calculos.formatar_reais(salvo.minimo_km)}/km")
    if salvo and salvo.meta_hora is not None:
        metas.append(f"{calculos.formatar_reais(salvo.meta_hora)}/h")
    if meta_semana is not None:
        metas.append(f"{calculos.formatar_reais(meta_semana)}/semana")
    resumos = {
        "veiculo": (" · ".join(p for p in (veiculo.tipo.capitalize(), veiculo.apelido) if p)
                    if veiculo else None),
        "combustivel": (f"{numero_br(salvo.consumo)} km/l · {calculos.formatar_reais(salvo.preco_combustivel)} o litro"
                        if salvo else None),
        "aplicativos": ", ".join(apps) if apps else "Nenhum marcado ainda",
        "turnos": "Manhã, almoço, janta e madrugada",
        "metas": " · ".join(metas) if metas else "Opcional: mínimo por km, meta por hora e da semana",
    }
    icones = {"veiculo": "motorbike" if not veiculo or veiculo.tipo == "moto" else "car",
              "combustivel": "gas-station", "aplicativos": "list-details", "turnos": "clock", "metas": "target"}
    return [
        {"secao": secao, "titulo": titulo, "icone": icones[secao], "resumo": resumos[secao]}
        for secao, titulo in SECOES_DO_PERFIL.items()
    ]


def _campos_salvos(conn, usuario_id, secao, salvo):
    """O que a tela de uma parte mostra preenchido, do que está salvo."""
    if secao == "veiculo":
        veiculo = repositorio.obter_veiculo(conn, usuario_id)
        return {"veiculo": {"tipo_veiculo": veiculo.tipo if veiculo else "", "apelido": veiculo.apelido if veiculo else ""}}
    if secao == "combustivel":
        veiculo = repositorio.obter_veiculo(conn, usuario_id)
        return {"valores": {campo: numero_br(getattr(salvo, campo, None)) for campo in ("consumo", "preco_combustivel")},
                "tipo": veiculo.tipo if veiculo else ""}
    if secao == "aplicativos":
        apps = repositorio.obter_apps(conn, usuario_id)
        outros = [app for app in apps if app not in aplicativos.APLICATIVOS]
        return {"sugestoes": aplicativos.APLICATIVOS, "apps": apps, "outro_app": outros[0] if outros else ""}
    if secao == "turnos":
        return {"periodos": _periodos_para_tela(repositorio.obter_periodos(conn, usuario_id))}
    return {"valores": {
        "minimo_km": numero_br(salvo.minimo_km), "meta_hora": numero_br(salvo.meta_hora),
        "meta_semana": numero_br(repositorio.obter_meta_semana(conn, usuario_id)),
    }}


def _campos_digitados(conn, usuario_id, secao):
    """Na tela com erro, os campos voltam como foram digitados (CA11.2)."""
    if secao == "veiculo":
        return {"veiculo": {campo: request.form.get(campo, "") for campo in CAMPOS_VEICULO}}
    if secao == "combustivel":
        veiculo = repositorio.obter_veiculo(conn, usuario_id)
        return {"valores": {campo: request.form.get(campo, "") for campo in ("consumo", "preco_combustivel")},
                "tipo": veiculo.tipo if veiculo else ""}
    if secao == "aplicativos":
        return {"sugestoes": aplicativos.APLICATIVOS, "apps": request.form.getlist("apps"),
                "outro_app": request.form.get("outro_app", "")}
    if secao == "turnos":
        textos = {chave: request.form[chave] for chave in request.form if chave.endswith(("_inicio", "_fim"))}
        return {"periodos": _periodos_digitados(textos, conn, usuario_id)}
    return {"valores": {campo: request.form.get(campo, "") for campo in ("minimo_km", "meta_hora", "meta_semana")}}


def _salvar_secao(conn, usuario_id, secao, salvo):
    """Valida e grava só a parte da tela; com erro, levanta ValueError e nada é salvo."""
    form = request.form
    if secao == "veiculo":
        repositorio.salvar_veiculo(conn, usuario_id, validacao.validar_veiculo(form.get("tipo_veiculo", ""), form.get("apelido", "")))
    elif secao == "combustivel":
        consumo, preco = validacao.validar_combustivel(form.get("consumo", ""), form.get("preco_combustivel", ""))
        # As metas que já estavam continuam (CA11.2).
        novo = Perfil(consumo, preco, salvo.minimo_km if salvo else None, salvo.meta_hora if salvo else None)
        repositorio.salvar_perfil(conn, usuario_id, novo)
    elif secao == "aplicativos":
        repositorio.salvar_apps(conn, usuario_id, validacao.validar_lista_apps(form.getlist("apps"), form.get("outro_app", "")))
    elif secao == "turnos":
        textos = {chave: form[chave] for chave in form if chave.endswith(("_inicio", "_fim"))}
        repositorio.salvar_periodos(conn, usuario_id, validacao.validar_periodos(textos))
    else:
        minimo, meta_hora, meta_semana = validacao.validar_metas(
            form.get("minimo_km", ""), form.get("meta_hora", ""), form.get("meta_semana", ""))
        repositorio.salvar_perfil(conn, usuario_id, Perfil(salvo.consumo, salvo.preco_combustivel, minimo, meta_hora))
        repositorio.salvar_meta_semana(conn, usuario_id, meta_semana)


def _linhas_vazias(linhas):
    return sum(1 for l in linhas if not (l["app"] or l["valor"] or l["corridas"]))


def _turno_nao_encontrado():
    """CA6.3: turno de outra pessoa ou que não existe tem a mesma resposta (design, Segurança)."""
    return render_template("nao_encontrado.html"), 404


def _entrar_na_sessao(usuario_id):
    """Guarda na sessão só o id do usuário (design, Login)."""
    session.clear()
    session["usuario_id"] = usuario_id


if __name__ == "__main__":
    # Conta criada, login com falha, turno fechado e erros inesperados vão para o terminal.
    logging.basicConfig(level=logging.INFO)
    # Uma conexão SQLite só pode ser usada na thread que a abriu: servidor sem threads.
    criar_app(repositorio.conectar()).run(threaded=False)
