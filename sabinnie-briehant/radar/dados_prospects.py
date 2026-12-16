"""Lista fixa de demonstração (docs/plano.md, seção 6).

CNPJs e nomes são FICTÍCIOS. Os CNPJs usam um padrão repetido (01010101..., 02020202...)
com dígitos verificadores válidos. CNAEs e datas reproduzem padrões vistos em registros
reais da Receita Federal. A análise contextual (IA) já vem registrada.
"""
from datetime import date
from decimal import Decimal

from radar.modelos import AnaliseContextual, Empresa, Porte, Situacao

EMPRESAS_DEMO: tuple[Empresa, ...] = (
    Empresa(
        cnpj="01010101000106", nome="Plásticos Horizonte", uf="SP", municipio="Campinas",
        situacao=Situacao.ATIVA,
        porte=Porte.DEMAIS, capital_social=Decimal("12000000.00"),
        data_abertura=date(2008, 3, 10), cnae_principal="2229-3/99",
        analise=AnaliseContextual(
            pontos=24,
            topicos=("Fabricação de peças plásticas com compras recorrentes de resina",
                     "Cadeia de fornecedores ampla, típica de indústria de transformação",
                     "Porte compatível com um processo formal de compras"),
            alertas=(),
        ),
    ),
    Empresa(
        cnpj="02020202000120", nome="Metalúrgica Vale Forte", uf="SP", municipio="São Bernardo do Campo",
        situacao=Situacao.ATIVA,
        porte=Porte.EPP, capital_social=Decimal("2500000.00"),
        data_abertura=date(2014, 5, 20), cnae_principal="2539-0/01",
        analise=AnaliseContextual(
            pontos=29,
            topicos=("Usinagem sob encomenda depende de compra de aço e insumos",
                     "Muitos pedidos pequenos: ganho claro com catálogo e cotação"),
            alertas=("EPP: confirmar se há área de compras dedicada",),
        ),
    ),
    Empresa(
        cnpj="03030303000145", nome="Construtora Litoral", uf="SC", municipio="Florianópolis",
        situacao=Situacao.ATIVA,
        porte=Porte.DEMAIS, capital_social=Decimal("5000000.00"),
        data_abertura=date(2016, 12, 17), cnae_principal="4120-4/00",
        cnaes_secundarios=("4744-0/01",),
        analise=AnaliseContextual(
            pontos=20,
            topicos=("Obras exigem cotação de materiais por projeto",
                     "Loja de materiais (CNAE secundário) indica volume de compras"),
            alertas=("Compras podem ser descentralizadas por obra",),
        ),
    ),
    Empresa(
        cnpj="04040404000160", nome="Química Fina", uf="SP", municipio="Cubatão",
        situacao=Situacao.ATIVA,
        porte=Porte.DEMAIS, capital_social=Decimal("15000000.00"),
        data_abertura=date(2001, 8, 5), cnae_principal="2029-1/00",
        analise=None,  # análise ainda não registrada -> pendente (alternativa A)
    ),
    Empresa(
        cnpj="05050505000184", nome="Têxtil Ipiranga", uf="SP", municipio="São Paulo",
        situacao=Situacao.ATIVA,
        porte=Porte.DEMAIS, capital_social=Decimal("10000000.00"),
        data_abertura=date(2011, 1, 15), cnae_principal="1321-9/00",
        analise=AnaliseContextual(  # 31 pontos: recusada pela R4 -> pendente
            pontos=31,
            topicos=("Fiação com compra contínua de algodão e fios",
                     "Indústria madura com fornecedores homologados"),
        ),
    ),
    Empresa(
        cnpj="06060606000107", nome="Eletrônicos Atibaia", uf="SP", municipio="Atibaia",
        situacao=Situacao.ATIVA,
        porte=Porte.EPP, capital_social=Decimal("1000000.00"),
        data_abertura=date(2016, 12, 16), cnae_principal="9511-8/00",
        cnaes_secundarios=("2610-8/00",),
        analise=AnaliseContextual(
            pontos=22,
            topicos=("Fabricação de componentes (secundário) exige compra de insumos",
                     "Atividade principal de reparo reduz a aderência"),
            alertas=("CNAE principal fora dos segmentos-alvo",),
        ),
    ),
    Empresa(
        cnpj="07070707000113", nome="Advocacia Prado", uf="MG", municipio="Belo Horizonte",
        situacao=Situacao.ATIVA,
        porte=Porte.ME, capital_social=Decimal("100000.00"),
        data_abertura=date(2020, 2, 29), cnae_principal="6911-7/01",
        analise=AnaliseContextual(
            pontos=12,
            topicos=("Compras se limitam a material de escritório e serviços",
                     "Volume baixo para uma plataforma S2P"),
        ),
    ),
    Empresa(
        cnpj="08080808000138", nome="Comércio Sem Código", uf="RJ", municipio="Rio de Janeiro",
        situacao=Situacao.ATIVA,
        porte=Porte.DEMAIS, capital_social=Decimal("3000000.00"),
        data_abertura=date(2012, 4, 1), cnae_principal=None,
        analise=AnaliseContextual(  # 1 tópico: recusada pela R4 -> pendente
            pontos=15,
            topicos=("Atividade não identificada",),
        ),
    ),
    Empresa(
        cnpj="09090909000152", nome="Pousada Recanto", uf="BA", municipio="Porto Seguro",
        situacao=Situacao.ATIVA,
        porte=Porte.ME, capital_social=Decimal("50000.00"),
        data_abertura=date(2023, 6, 1), cnae_principal="5510-8/01",
        analise=AnaliseContextual(
            pontos=10,
            topicos=("Compras de alimentos e enxoval em baixo volume",
                     "Decisão de compra concentrada no proprietário"),
            alertas=("Empresa pequena e recente",),
        ),
    ),
    Empresa(
        cnpj="10101010000177", nome="Contábil Norte", uf="PA", municipio="Belém",
        situacao=Situacao.ATIVA,
        porte=Porte.EPP, capital_social=Decimal("99999.99"),
        data_abertura=date(2025, 1, 10), cnae_principal="6920-6/01",
        analise=AnaliseContextual(
            pontos=5,
            topicos=("Serviço de contabilidade com poucas compras diretas",
                     "Possível parceiro de indicação, não comprador"),
            alertas=("Empresa aberta há menos de 2 anos",
                     "Capital social baixo para o porte"),
        ),
    ),
    # --- descartadas por situação (gatekeeper) ---
    Empresa(
        cnpj="11111111000191", nome="Cerâmica Bandeirante", uf="SP", municipio="Porto Ferreira",
        situacao=Situacao.BAIXADA,
        porte=Porte.DEMAIS, capital_social=Decimal("8000000.00"),
        data_abertura=date(1998, 9, 1), cnae_principal="2342-7/02",
    ),
    Empresa(
        cnpj="12121212000106", nome="Distribuidora Rio Claro", uf="SP", municipio="Rio Claro",
        situacao=Situacao.INAPTA,
        porte=Porte.EPP, capital_social=None,
        data_abertura=date(2015, 2, 3), cnae_principal="4639-7/01",
    ),
    # --- ativas com dados incompletos ---
    Empresa(
        cnpj="13131313000120", nome="Alimentos Serra Azul", uf="MG", municipio="Uberlândia",
        situacao=Situacao.ATIVA,
        porte=Porte.DEMAIS, capital_social=None,
        data_abertura=date(2005, 7, 12), cnae_principal="1091-1/01",
    ),
    Empresa(
        cnpj="14141414000145", nome="Móveis Paraná", uf="PR", municipio="Arapongas",
        situacao=Situacao.ATIVA,
        porte=Porte.EPP, capital_social=Decimal("0"),
        data_abertura=date(2010, 10, 10), cnae_principal="3101-2/00",
    ),
    Empresa(
        cnpj="15151515000160", nome="Gráfica Aurora", uf="RS", municipio="Porto Alegre",
        situacao=Situacao.ATIVA,
        porte=None, capital_social=Decimal("400000.00"),
        data_abertura=date(2027, 1, 1), cnae_principal="1813-0/01",
    ),
)
