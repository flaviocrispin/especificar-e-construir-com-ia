"""Manutenção em lista, com uma tela para cada item (CA11.4 e CA11.5, revisão D25).

Lista pronta de moto: Óleo e filtro (R$ 120,00 a cada 1.000 km), Pneu traseiro,
Pneu dianteiro, Pastilhas de freio, Relação e Fluido de freio.
Óleo a R$ 150,00 a cada 1.000 km: R$ 15,00 a cada 100 km.
"""

from decimal import Decimal

import pytest

from fechaturno import contas, manutencao, repositorio
from fechaturno.app import criar_app
from fechaturno.manutencao import ItemManutencao

NOMES_MOTO = ["Óleo e filtro", "Pneu traseiro", "Pneu dianteiro", "Pastilhas de freio",
              "Relação (coroa, pinhão e corrente)", "Fluido de freio"]


def html(resposta):
    return resposta.get_data(as_text=True)


@pytest.fixture
def ana(conn):
    return contas.criar_conta(conn, "ana@exemplo.com", "senha1234", "Ana Souza", tipo_veiculo="moto")


@pytest.fixture
def cliente(conn, ana):
    aplicacao = criar_app(conn, secret_key="chave-de-teste")
    aplicacao.config["TESTING"] = True
    cliente = aplicacao.test_client()
    with cliente.session_transaction() as sessao:
        sessao["usuario_id"] = ana
    return cliente


def oleo(custo="150,00", marca="Mobil"):
    return {"nome": "Óleo e filtro", "marca": marca, "custo": custo, "km_intervalo": "1000"}


# Lista (CA11.4)
def test_lista_tem_uma_linha_por_item_que_abre_a_tela_dele(cliente):
    pagina = html(cliente.get("/manutencao"))

    posicoes = [pagina.index(f"<strong>{nome}</strong>") for nome in NOMES_MOTO]
    assert posicoes == sorted(posicoes)
    for numero in range(1, 7):
        assert f'href="/manutencao/{numero}"' in pagina
    assert 'href="/manutencao/novo"' in pagina
    assert 'inputmode="decimal"' not in pagina  # nenhum campo para digitar na lista
    lista = pagina.split('class="menu itens"')[1]
    assert "a cada 100 km" not in lista and "Troca de" not in lista  # D26: só o nome


def test_lista_pronta_tem_usar_esta_lista(cliente, conn, ana):
    pagina = html(cliente.get("/manutencao"))

    assert '<form method="post" action="/manutencao">' in pagina
    assert "Usar esta lista" in pagina

    cliente.post("/manutencao", data={
        "acao": "salvar",
        **{campo: [getattr(i, campo) for i in manutencao.itens_exemplo("moto")]
           for campo in ("nome", "marca")},
        "custo": [str(i.custo) for i in manutencao.itens_exemplo("moto")],
        "km_intervalo": [str(i.km_intervalo) for i in manutencao.itens_exemplo("moto")],
    })
    assert [i.nome for i in repositorio.listar_itens_manutencao(conn, ana)] == NOMES_MOTO


def test_lista_de_carro_leva_o_tipo_para_a_tela_do_item(cliente):
    pagina = html(cliente.get("/manutencao?tipo=carro"))

    assert 'href="/manutencao/7?tipo=carro"' in pagina  # o carro tem 7 itens
    assert "<strong>Correia dentada</strong>" in pagina


# Tela do item (CA11.4)
def test_tela_do_item_vem_preenchida(cliente):
    pagina = html(cliente.get("/manutencao/1"))

    assert "<h1>Óleo e filtro</h1>" in pagina
    assert '<form class="formulario" method="post" action="/manutencao/1">' in pagina
    assert 'id="nome" name="nome" value="Óleo e filtro"' in pagina
    assert 'id="custo" name="custo" inputmode="decimal" value="120,00"' in pagina
    assert 'id="km_intervalo" name="km_intervalo" inputmode="decimal" value="1000"' in pagina
    assert '<a class="voltar" href="/manutencao">' in pagina
    assert 'aria-current="page">Manutenção' in pagina


def test_salvar_um_item_da_lista_pronta_salva_a_lista_inteira(cliente, conn, ana):
    resposta = cliente.post("/manutencao/1", data=oleo())

    assert resposta.headers["Location"] == "/manutencao"
    itens = repositorio.listar_itens_manutencao(conn, ana)
    assert [i.nome for i in itens] == NOMES_MOTO  # CA11.5
    assert itens[0] == ItemManutencao("Óleo e filtro", Decimal("150.00"), Decimal("1000"), "Mobil")
    pagina = html(cliente.get("/manutencao"))
    assert '<p class="aviso">Item salvo</p>' in pagina
    assert "Usar esta lista" not in pagina
    item = html(cliente.get("/manutencao/1"))
    assert "<span>R$ 15,00 a cada 100 km</span>" in item
    assert "Mobil · troca de R$ 150,00 a cada 1000 km" in item


def test_salvar_item_de_carro_da_lista_pronta(cliente, conn, ana):
    cliente.post("/manutencao/2?tipo=carro", data={"nome": "Filtro de ar", "marca": "", "custo": "70", "km_intervalo": "10000"})

    itens = repositorio.listar_itens_manutencao(conn, ana)
    assert len(itens) == 7
    assert itens[1] == ItemManutencao("Filtro de ar", Decimal("70"), Decimal("10000"))


def test_item_invalido_mostra_o_erro_e_nao_salva(cliente, conn, ana):
    resposta = cliente.post("/manutencao/1", data=oleo(custo="-5"))

    pagina = html(resposta)
    assert resposta.status_code == 200
    assert '<p class="erro">Custo da troca: não pode ser negativo</p>' in pagina
    assert 'id="custo" name="custo" inputmode="decimal" value="-5"' in pagina
    assert repositorio.listar_itens_manutencao(conn, ana) == []


def test_adicionar_item(cliente, conn, ana):
    repositorio.salvar_itens_manutencao(conn, ana, [ItemManutencao("Óleo e filtro", Decimal("120"), Decimal("1000"))])

    cliente.post("/manutencao/novo", data={"nome": "Lavagem", "marca": "", "custo": "30", "km_intervalo": "500"})

    assert [i.nome for i in repositorio.listar_itens_manutencao(conn, ana)] == ["Óleo e filtro", "Lavagem"]


def test_remover_item(cliente, conn, ana):
    repositorio.salvar_itens_manutencao(conn, ana, [
        ItemManutencao("Óleo e filtro", Decimal("120"), Decimal("1000")),
        ItemManutencao("Lavagem", Decimal("30"), Decimal("500")),
    ])

    resposta = cliente.post("/manutencao/2/remover")

    assert resposta.headers["Location"] == "/manutencao"
    assert [i.nome for i in repositorio.listar_itens_manutencao(conn, ana)] == ["Óleo e filtro"]
    assert '<p class="aviso">Item removido</p>' in html(cliente.get("/manutencao"))


@pytest.mark.parametrize("caminho", ["/manutencao/0", "/manutencao/99"])
def test_item_que_nao_existe(cliente, caminho):
    resposta = cliente.get(caminho)

    assert resposta.status_code == 404
    assert "Item não encontrado" in html(resposta)
