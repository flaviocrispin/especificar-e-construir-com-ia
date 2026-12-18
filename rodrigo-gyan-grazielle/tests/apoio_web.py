"""Dados e dublê compartilhados pelos testes da SPEC-003 (tela de validação)."""
from datetime import date

from validador.brasilapi import CnpjNaoEncontrado, FalhaConsulta
from validador.modelos import Empresa, TipoCompra

HOJE = date(2026, 12, 10)

# Os mesmos tipos do tipos_compra.toml, com os CNAEs já normalizados.
TIPOS = {
    "material_escritorio": TipoCompra(
        "material_escritorio", "Material de escritório", frozenset({"4761003", "4647801"})
    ),
    "informatica": TipoCompra("informatica", "Informática", frozenset({"4751201", "4651601"})),
    "limpeza": TipoCompra("limpeza", "Limpeza", frozenset({"4649408", "8121400"})),
}

# Os 14 secundários da Atacadista que NÃO atendem ao ramo (o 15º, 4647801, atende).
SECUNDARIOS_ATACADISTA_RECUSADOS = (
    "4693100", "4649499", "4689399", "4672900", "4679699",
    "4741500", "4744099", "4753900", "4755502", "4759899",
    "4763601", "4772500", "4789099", "5211799",
)

# Empresas da SPEC-002, como a SPEC-001 as entrega, indexadas pelos 14 dígitos.
EMPRESAS = {
    "11222333000181": Empresa(
        razao_social="Tech Norte Informática Ltda",
        situacao="ATIVA",
        data_abertura=date(2024, 6, 13),
        cnae_principal="4751201",
        cnaes_secundarios=(),
    ),
    "12345678000195": Empresa(
        razao_social="Papelaria Horizonte Ltda",
        situacao="ATIVA",
        data_abertura=date(2020, 7, 14),
        cnae_principal="4789099",
        cnaes_secundarios=("4647801",),
    ),
    "13579246000101": Empresa(
        razao_social="Atacadista Multisetor Exemplo Ltda",
        situacao="ATIVA",
        data_abertura=date(2023, 8, 28),
        cnae_principal="4639701",
        cnaes_secundarios=SECUNDARIOS_ATACADISTA_RECUSADOS + ("4647801",),
    ),
    "45987321000160": Empresa(
        razao_social="Comercial Vale Azul Ltda",
        situacao="BAIXADA",
        data_abertura=date(2026, 9, 11),
        cnae_principal="4711302",
        cnaes_secundarios=(),
    ),
    "55666777000181": Empresa(
        razao_social="Nova Escrita Papelaria ME",
        situacao="ATIVA",
        data_abertura=date(2026, 6, 14),
        cnae_principal="4761003",
        cnaes_secundarios=(),
    ),
}


class DubleBusca:
    """Dublê de buscar_empresa: devolve a empresa pelo CNPJ e registra as chamadas.

    Configure `nao_encontrados` (CNPJs que lançam CnpjNaoEncontrado) ou
    `falhas` (CNPJ -> causa de FalhaConsulta).
    """

    def __init__(self):
        self.empresas = dict(EMPRESAS)
        self.nao_encontrados = set()
        self.falhas = {}
        self.chamadas = []

    def __call__(self, cnpj: str) -> Empresa:
        self.chamadas.append(cnpj)
        if cnpj in self.nao_encontrados:
            raise CnpjNaoEncontrado(cnpj)
        if cnpj in self.falhas:
            raise FalhaConsulta(self.falhas[cnpj])
        return self.empresas[cnpj]


def pagina(resposta) -> str:
    return resposta.get_data(as_text=True)
