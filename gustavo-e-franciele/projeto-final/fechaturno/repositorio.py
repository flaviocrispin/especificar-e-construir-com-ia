"""Acesso ao banco SQLite. Toda consulta usa parâmetros (?), nunca texto montado."""

import logging
import sqlite3
from dataclasses import dataclass, field
from datetime import date, time
from decimal import Decimal

from fechaturno import aplicativos
from fechaturno.aplicativos import GanhoApp
from fechaturno.calculos import (
    Perfil,
    ResultadoCorrida,
    ResultadoTurno,
    avaliar_corrida,
    conferir_corridas,
    fechar_turno,
)
from fechaturno.manutencao import ItemManutencao, custo_por_km, itens_exemplo
from fechaturno.validacao import Veiculo

log = logging.getLogger(__name__)

_TABELAS = """
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    hash_senha TEXT NOT NULL,
    nome TEXT NOT NULL DEFAULT '',
    telefone TEXT NOT NULL DEFAULT '',
    tipo_veiculo TEXT NOT NULL DEFAULT '',
    apelido TEXT NOT NULL DEFAULT '',
    apps TEXT NOT NULL DEFAULT '',
    periodos TEXT NOT NULL DEFAULT '',
    meta_semana TEXT NOT NULL DEFAULT ''
);

-- Um perfil por usuário. Dinheiro e medidas como texto ("5.89") para virar Decimal exato.
CREATE TABLE IF NOT EXISTS perfis (
    usuario_id INTEGER PRIMARY KEY REFERENCES usuarios (id),
    consumo TEXT NOT NULL,
    preco_combustivel TEXT NOT NULL,
    minimo_km TEXT,
    meta_hora TEXT,
    tipo_veiculo TEXT NOT NULL DEFAULT '',
    apelido TEXT NOT NULL DEFAULT ''
);

-- O turno guarda o que foi digitado e uma cópia do perfil usado (premissa 6).
-- Os resultados são recalculados na leitura, a partir desses dados.
CREATE TABLE IF NOT EXISTS turnos (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios (id),
    data TEXT NOT NULL,
    inicio TEXT NOT NULL,
    fim TEXT NOT NULL,
    ganho TEXT NOT NULL,
    km_inicial TEXT NOT NULL,
    km_final TEXT NOT NULL,
    consumo TEXT NOT NULL,
    preco_combustivel TEXT NOT NULL,
    minimo_km TEXT,
    meta_hora TEXT,
    manutencao_km TEXT NOT NULL DEFAULT '0'
);

CREATE TABLE IF NOT EXISTS turno_apps (
    id INTEGER PRIMARY KEY,
    turno_id INTEGER NOT NULL REFERENCES turnos (id),
    app TEXT NOT NULL,
    valor TEXT NOT NULL,
    corridas INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS corridas (
    id INTEGER PRIMARY KEY,
    turno_id INTEGER NOT NULL REFERENCES turnos (id),
    valor TEXT NOT NULL,
    km TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS manutencoes (
    id INTEGER PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios (id),
    nome TEXT NOT NULL,
    custo TEXT NOT NULL,
    km_intervalo TEXT NOT NULL,
    marca TEXT NOT NULL DEFAULT ''
);
"""


def conectar(caminho="fechaturno.db"):
    """Abre o banco (":memory:" nos testes) e garante que as tabelas existem."""
    conn = sqlite3.connect(caminho)
    conn.row_factory = sqlite3.Row  # linhas acessíveis por nome: linha["email"]
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(_TABELAS)
    _acrescentar_colunas_novas(conn)
    return conn


# Colunas que entraram depois da primeira versão do banco (CA1.6 e CA1.7).
_COLUNAS_NOVAS = {
    "usuarios": {
        "nome": "TEXT NOT NULL DEFAULT ''",
        "telefone": "TEXT NOT NULL DEFAULT ''",
        "tipo_veiculo": "TEXT NOT NULL DEFAULT ''",  # revisão D17: o veículo é da conta
        "apelido": "TEXT NOT NULL DEFAULT ''",
        "apps": "TEXT NOT NULL DEFAULT ''",  # revisão D18: aplicativos em que a pessoa trabalha
        "periodos": "TEXT NOT NULL DEFAULT ''",  # revisão D19: horários de manhã, almoço, janta e madrugada
        "meta_semana": "TEXT NOT NULL DEFAULT ''",  # revisão D25: meta da semana, sobre o líquido
    },
    "manutencoes": {"marca": "TEXT NOT NULL DEFAULT ''"},  # revisão D20
    "perfis": {"tipo_veiculo": "TEXT NOT NULL DEFAULT ''", "apelido": "TEXT NOT NULL DEFAULT ''"},
}


def _acrescentar_colunas_novas(conn):
    """Banco antigo ganha as colunas novas com valor vazio, sem perder dados."""
    with conn:
        for tabela, colunas in _COLUNAS_NOVAS.items():
            existentes = {linha["name"] for linha in conn.execute(f"PRAGMA table_info({tabela})")}
            for nome, tipo in colunas.items():
                if nome not in existentes:
                    # Nomes fixos do código, não vêm do usuário: pode montar o texto.
                    conn.execute(f"ALTER TABLE {tabela} ADD COLUMN {nome} {tipo}")
        # Revisão D17: o veículo saiu de perfis e foi para usuarios. Quem já tinha
        # escolhido no perfil (bancos entre o N3 e a D17) leva a escolha para a conta.
        conn.execute(
            """
            UPDATE usuarios SET
                tipo_veiculo = (SELECT p.tipo_veiculo FROM perfis p WHERE p.usuario_id = usuarios.id),
                apelido = (SELECT p.apelido FROM perfis p WHERE p.usuario_id = usuarios.id)
            WHERE tipo_veiculo = ''
              AND EXISTS (SELECT 1 FROM perfis p WHERE p.usuario_id = usuarios.id AND p.tipo_veiculo <> '')
            """
        )


def inserir_usuario(conn, email, hash_senha, nome="", telefone="", tipo_veiculo=""):
    """Grava um usuário e devolve o id. E-mail repetido levanta sqlite3.IntegrityError."""
    with conn:  # confirma a gravação (commit) ou desfaz se der erro
        cursor = conn.execute(
            "INSERT INTO usuarios (email, hash_senha, nome, telefone, tipo_veiculo) VALUES (?, ?, ?, ?, ?)",
            (email, hash_senha, nome, telefone, tipo_veiculo),
        )
    return cursor.lastrowid


def obter_usuario(conn, usuario_id):
    """Devolve a linha do usuário (id, email, nome, telefone), sem o hash, ou None."""
    return conn.execute(
        "SELECT id, email, nome, telefone FROM usuarios WHERE id = ?", (usuario_id,)
    ).fetchone()


def buscar_usuario_por_email(conn, email):
    """Devolve a linha do usuário (id, email, hash_senha) ou None."""
    return conn.execute(
        "SELECT id, email, hash_senha FROM usuarios WHERE email = ?", (email,)
    ).fetchone()


def _texto(valor):
    """Decimal -> texto para gravar; None continua None (NULL no banco)."""
    return None if valor is None else str(valor)


def _decimal(texto):
    """Texto lido do banco -> Decimal; NULL vira None."""
    return None if texto is None else Decimal(texto)


def salvar_veiculo(conn, usuario_id, veiculo):
    """Grava só tipo e apelido do veículo, na conta (CA2.6, D17, D25)."""
    with conn:
        conn.execute(
            "UPDATE usuarios SET tipo_veiculo = ?, apelido = ? WHERE id = ?",
            (veiculo.tipo, veiculo.apelido, usuario_id),
        )


def salvar_perfil(conn, usuario_id, perfil, veiculo=None):
    """Grava o perfil do usuário; se já existir, substitui (CA2.1).

    Com veiculo, grava também tipo e apelido (CA2.6); sem veiculo, mantém os que já tinha.
    """
    with conn:
        conn.execute(
            """
            INSERT INTO perfis (usuario_id, consumo, preco_combustivel, minimo_km, meta_hora)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (usuario_id) DO UPDATE SET
                consumo = excluded.consumo,
                preco_combustivel = excluded.preco_combustivel,
                minimo_km = excluded.minimo_km,
                meta_hora = excluded.meta_hora
            """,
            (
                usuario_id,
                _texto(perfil.consumo),
                _texto(perfil.preco_combustivel),
                _texto(perfil.minimo_km),
                _texto(perfil.meta_hora),
            ),
        )
        if veiculo is not None:  # mesma transação: perfil e veículo juntos, ou nada
            conn.execute(
                "UPDATE usuarios SET tipo_veiculo = ?, apelido = ? WHERE id = ?",
                (veiculo.tipo, veiculo.apelido, usuario_id),
            )


def obter_veiculo(conn, usuario_id):
    """Devolve o Veiculo do usuário, ou None se ainda não escolheu o tipo (CA2.6).

    O veículo é da conta (revisão D17): existe desde o cadastro, antes do perfil.
    """
    linha = conn.execute(
        "SELECT tipo_veiculo, apelido FROM usuarios WHERE id = ?", (usuario_id,)
    ).fetchone()
    if linha is None or not linha["tipo_veiculo"]:
        return None
    return Veiculo(tipo=linha["tipo_veiculo"], apelido=linha["apelido"])


def obter_perfil(conn, usuario_id):
    """Devolve o Perfil do usuário, ou None se ele ainda não configurou (CA3.7)."""
    linha = conn.execute(
        "SELECT consumo, preco_combustivel, minimo_km, meta_hora FROM perfis "
        "WHERE usuario_id = ?",
        (usuario_id,),
    ).fetchone()
    if linha is None:
        return None
    return Perfil(
        consumo=_decimal(linha["consumo"]),
        preco_combustivel=_decimal(linha["preco_combustivel"]),
        minimo_km=_decimal(linha["minimo_km"]),
        meta_hora=_decimal(linha["meta_hora"]),
        manutencao_km=custo_por_km(listar_itens_manutencao(conn, usuario_id)),
    )


def salvar_itens_manutencao(conn, usuario_id, itens):
    """Troca a lista de itens de manutenção do usuário pela lista nova (H7)."""
    with conn:  # apagar e inserir na mesma transação: ou faz tudo, ou nada
        conn.execute("DELETE FROM manutencoes WHERE usuario_id = ?", (usuario_id,))
        conn.executemany(
            "INSERT INTO manutencoes (usuario_id, nome, custo, km_intervalo, marca) VALUES (?, ?, ?, ?, ?)",
            [
                (usuario_id, item.nome, _texto(item.custo), _texto(item.km_intervalo), item.marca)
                for item in itens
            ],
        )


def listar_itens_manutencao(conn, usuario_id):
    """Itens de manutenção do usuário, na ordem em que foram cadastrados."""
    linhas = conn.execute(
        "SELECT nome, custo, km_intervalo, marca FROM manutencoes WHERE usuario_id = ? ORDER BY id",
        (usuario_id,),
    ).fetchall()
    return [
        ItemManutencao(linha["nome"], _decimal(linha["custo"]), _decimal(linha["km_intervalo"]), linha["marca"])
        for linha in linhas
    ]


def itens_para_editar(conn, usuario_id):
    """Itens da tela de manutenção e se são a lista pronta (CA2.7, CA7.2).

    Sem itens salvos, devolve a lista pronta do tipo do veículo (moto, se ainda não escolheu).
    """
    salvos = listar_itens_manutencao(conn, usuario_id)
    if salvos:
        return salvos, False
    veiculo = obter_veiculo(conn, usuario_id)
    return itens_exemplo(veiculo.tipo if veiculo else "moto"), True


@dataclass(frozen=True)
class CorridaSalva:
    id: int
    valor: Decimal
    km: Decimal
    resultado: ResultadoCorrida


@dataclass(frozen=True)
class TurnoSalvo:
    """Tudo o que a tela de um turno precisa mostrar."""

    id: int
    data: date
    inicio: time
    fim: time
    perfil: Perfil  # cópia do perfil usado no fechamento (CA6.2)
    resultado: ResultadoTurno
    corridas: list  # lista de CorridaSalva, na ordem em que foram lançadas
    avisos: list  # textos de conferir_corridas (CA5.3, CA5.4)
    apps: list = field(default_factory=list)  # GanhoApp de cada aplicativo (revisão D18)
    km_inicial: Decimal | None = None  # o que foi digitado, para a tela de editar (CA6.8)
    km_final: Decimal | None = None


def salvar_turno(conn, usuario_id, data, ganho, km_inicial, km_final, inicio, fim, perfil, apps=()):
    """Valida e grava o turno com a cópia do perfil; devolve o id.

    Se o turno for inválido, fechar_turno levanta ValueError e nada é gravado.
    Com apps (lista de GanhoApp), a soma deles precisa ser igual ao ganho (revisão D18).
    """
    fechar_turno(ganho, km_inicial, km_final, inicio, fim, perfil)
    if apps and sum((a.valor for a in apps), Decimal("0")) != ganho:
        raise ValueError("A soma dos aplicativos precisa ser igual ao ganho do turno")
    with conn:
        cursor = conn.execute(
            """
            INSERT INTO turnos (usuario_id, data, inicio, fim, ganho, km_inicial, km_final,
                                consumo, preco_combustivel, minimo_km, meta_hora,
                                manutencao_km)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                usuario_id,
                data.isoformat(),
                inicio.isoformat(timespec="minutes"),
                fim.isoformat(timespec="minutes"),
                _texto(ganho),
                _texto(km_inicial),
                _texto(km_final),
                _texto(perfil.consumo),
                _texto(perfil.preco_combustivel),
                _texto(perfil.minimo_km),
                _texto(perfil.meta_hora),
                _texto(perfil.manutencao_km),
            ),
        )
        conn.executemany(
            "INSERT INTO turno_apps (turno_id, app, valor, corridas) VALUES (?, ?, ?, ?)",
            [(cursor.lastrowid, a.app, _texto(a.valor), a.corridas) for a in apps],
        )
    log.info("Turno fechado: turno %s, usuário %s", cursor.lastrowid, usuario_id)
    return cursor.lastrowid


def _corridas_do_turno(conn, turno_id, perfil):
    linhas = conn.execute(
        "SELECT id, valor, km FROM corridas WHERE turno_id = ? ORDER BY id", (turno_id,)
    ).fetchall()
    corridas = []
    for linha in linhas:
        valor, km = _decimal(linha["valor"]), _decimal(linha["km"])
        corridas.append(CorridaSalva(linha["id"], valor, km, avaliar_corrida(valor, km, perfil)))
    return corridas


def _apps_do_turno(conn, turno_id):
    linhas = conn.execute(
        "SELECT app, valor, corridas FROM turno_apps WHERE turno_id = ? ORDER BY id", (turno_id,)
    ).fetchall()
    return [GanhoApp(linha["app"], _decimal(linha["valor"]), linha["corridas"]) for linha in linhas]


def _montar_turno(conn, linha):
    """Transforma uma linha da tabela turnos em TurnoSalvo, recalculando os números."""
    perfil = Perfil(
        consumo=_decimal(linha["consumo"]),
        preco_combustivel=_decimal(linha["preco_combustivel"]),
        minimo_km=_decimal(linha["minimo_km"]),
        meta_hora=_decimal(linha["meta_hora"]),
        manutencao_km=_decimal(linha["manutencao_km"]),
    )
    inicio = time.fromisoformat(linha["inicio"])
    fim = time.fromisoformat(linha["fim"])
    resultado = fechar_turno(
        _decimal(linha["ganho"]),
        _decimal(linha["km_inicial"]),
        _decimal(linha["km_final"]),
        inicio,
        fim,
        perfil,
    )
    corridas = _corridas_do_turno(conn, linha["id"], perfil)
    avisos = conferir_corridas(resultado, [(c.valor, c.km) for c in corridas])
    return TurnoSalvo(
        id=linha["id"],
        data=date.fromisoformat(linha["data"]),
        inicio=inicio,
        fim=fim,
        perfil=perfil,
        resultado=resultado,
        corridas=corridas,
        avisos=avisos,
        apps=_apps_do_turno(conn, linha["id"]),
        km_inicial=_decimal(linha["km_inicial"]),
        km_final=_decimal(linha["km_final"]),
    )


def editar_turno(conn, usuario_id, turno_id, data, ganho, km_inicial, km_final, inicio, fim, apps=()):
    """Troca o que foi digitado no turno e recalcula com o perfil da época (CA6.8, revisão D24).

    Devolve False se o turno não existe ou é de outra pessoa (CA6.11). Com erro, levanta
    ValueError como salvar_turno e nada muda. As corridas lançadas continuam.
    """
    turno = obter_turno(conn, usuario_id, turno_id)
    if turno is None:
        return False
    fechar_turno(ganho, km_inicial, km_final, inicio, fim, turno.perfil)
    if apps and sum((a.valor for a in apps), Decimal("0")) != ganho:
        raise ValueError("A soma dos aplicativos precisa ser igual ao ganho do turno")
    with conn:
        conn.execute(
            """
            UPDATE turnos SET data = ?, inicio = ?, fim = ?, ganho = ?, km_inicial = ?, km_final = ?
            WHERE id = ? AND usuario_id = ?
            """,
            (
                data.isoformat(),
                inicio.isoformat(timespec="minutes"),
                fim.isoformat(timespec="minutes"),
                _texto(ganho),
                _texto(km_inicial),
                _texto(km_final),
                turno_id,
                usuario_id,
            ),
        )
        conn.execute("DELETE FROM turno_apps WHERE turno_id = ?", (turno_id,))
        conn.executemany(
            "INSERT INTO turno_apps (turno_id, app, valor, corridas) VALUES (?, ?, ?, ?)",
            [(turno_id, a.app, _texto(a.valor), a.corridas) for a in apps],
        )
    log.info("Turno editado: turno %s, usuário %s", turno_id, usuario_id)
    return True


def _apagar_turnos(conn, ids):
    """Apaga os turnos e o que é deles (corridas e aplicativos), numa transação só."""
    with conn:
        for tabela in ("corridas", "turno_apps"):
            conn.executemany(f"DELETE FROM {tabela} WHERE turno_id = ?", [(i,) for i in ids])
        conn.executemany("DELETE FROM turnos WHERE id = ?", [(i,) for i in ids])


def apagar_turno(conn, usuario_id, turno_id):
    """Apaga um turno da pessoa (CA6.9); False se não existe ou é de outra pessoa (CA6.11)."""
    if obter_turno(conn, usuario_id, turno_id) is None:
        return False
    _apagar_turnos(conn, [turno_id])
    log.info("Turno apagado: turno %s, usuário %s", turno_id, usuario_id)
    return True


def apagar_dia(conn, usuario_id, dia):
    """Apaga todos os turnos da pessoa naquela data (CA6.10); devolve quantos."""
    ids = [
        linha["id"]
        for linha in conn.execute(
            "SELECT id FROM turnos WHERE usuario_id = ? AND data = ?", (usuario_id, dia.isoformat())
        ).fetchall()
    ]
    _apagar_turnos(conn, ids)
    log.info("Dia apagado: %s, %s turnos, usuário %s", dia.isoformat(), len(ids), usuario_id)
    return len(ids)


def obter_turno(conn, usuario_id, turno_id):
    """Devolve o turno, ou None se não existe ou é de outro usuário (CA6.3)."""
    linha = conn.execute(
        "SELECT * FROM turnos WHERE id = ? AND usuario_id = ?", (turno_id, usuario_id)
    ).fetchone()
    return None if linha is None else _montar_turno(conn, linha)


def listar_turnos(conn, usuario_id):
    """Turnos do usuário, do mais recente para o mais antigo (CA6.1, CA6.4)."""
    linhas = conn.execute(
        "SELECT * FROM turnos WHERE usuario_id = ? ORDER BY data DESC, inicio DESC, id DESC",
        (usuario_id,),
    ).fetchall()
    return [_montar_turno(conn, linha) for linha in linhas]


def adicionar_corrida(conn, usuario_id, turno_id, valor, km):
    """Valida e grava uma corrida num turno do próprio usuário; devolve o id."""
    turno = obter_turno(conn, usuario_id, turno_id)
    if turno is None:
        raise ValueError("Turno não encontrado")
    avaliar_corrida(valor, km, turno.perfil)  # levanta ValueError se for inválida
    with conn:
        cursor = conn.execute(
            "INSERT INTO corridas (turno_id, valor, km) VALUES (?, ?, ?)",
            (turno_id, _texto(valor), _texto(km)),
        )
    return cursor.lastrowid


def salvar_apps(conn, usuario_id, apps):
    """Guarda na conta os aplicativos em que a pessoa trabalha (revisão D18)."""
    with conn:
        conn.execute("UPDATE usuarios SET apps = ? WHERE id = ?", ("|".join(apps), usuario_id))


def obter_apps(conn, usuario_id):
    """Aplicativos da conta, na ordem em que foram escolhidos; lista vazia se nenhum."""
    linha = conn.execute("SELECT apps FROM usuarios WHERE id = ?", (usuario_id,)).fetchone()
    return [app for app in (linha["apps"] if linha else "").split("|") if app]


def resumo_por_app(conn, usuario_id):
    """Comparação entre aplicativos em todos os turnos do usuário (revisão D18)."""
    return aplicativos.resumir(turno.apps for turno in listar_turnos(conn, usuario_id))


# Revisão D19: horários-padrão dos turnos do dia, até a pessoa trocar no perfil.
PERIODOS_PADRAO = {
    "manha": (time(6, 0), time(11, 0)),
    "almoco": (time(11, 0), time(15, 0)),
    "janta": (time(18, 0), time(23, 0)),
    "madrugada": (time(23, 0), time(3, 0)),
}


def salvar_periodos(conn, usuario_id, periodos):
    """Guarda os horários como "manha=06:00-11:00|almoco=...", na conta."""
    texto = "|".join(
        f"{nome}={inicio.strftime('%H:%M')}-{fim.strftime('%H:%M')}" for nome, (inicio, fim) in periodos.items()
    )
    with conn:
        conn.execute("UPDATE usuarios SET periodos = ? WHERE id = ?", (texto, usuario_id))


def obter_periodos(conn, usuario_id):
    """Horários dos turnos do dia da pessoa; os padrão para o que ela não trocou."""
    linha = conn.execute("SELECT periodos FROM usuarios WHERE id = ?", (usuario_id,)).fetchone()
    periodos = dict(PERIODOS_PADRAO)
    for parte in (linha["periodos"] if linha else "").split("|"):
        if "=" in parte:
            nome, horas = parte.split("=", 1)
            inicio, fim = horas.split("-", 1)
            if nome in periodos:
                periodos[nome] = (time.fromisoformat(inicio), time.fromisoformat(fim))
    return periodos


def salvar_meta_semana(conn, usuario_id, meta):
    """Guarda a meta da semana na conta (CA12.1); None apaga a meta."""
    with conn:
        conn.execute("UPDATE usuarios SET meta_semana = ? WHERE id = ?", (_texto(meta) or "", usuario_id))


def obter_meta_semana(conn, usuario_id):
    """Meta da semana da pessoa, ou None se ela não definiu."""
    linha = conn.execute("SELECT meta_semana FROM usuarios WHERE id = ?", (usuario_id,)).fetchone()
    return _decimal(linha["meta_semana"]) if linha and linha["meta_semana"] else None
