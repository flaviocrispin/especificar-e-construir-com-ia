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
    # --- empresas 16 a 30: ampliação para a busca por filtros (plano, seção 10.2) ---
    Empresa(
        cnpj="16161616000184", nome="Atacadista Amazônia", uf="AM", municipio="Manaus",
        situacao=Situacao.ATIVA, porte=Porte.EPP, capital_social=Decimal("3000000.00"),
        data_abertura=date(2010, 9, 14), cnae_principal="4639-7/01",
        analise=AnaliseContextual(
            pontos=21,
            topicos=("Atacado de alimentos com compras volumosas e recorrentes",
                     "Logística de abastecimento regional depende de vários fornecedores"),
            alertas=("Distância dos fornecedores pode exigir frete negociado",),
        ),
    ),
    Empresa(
        cnpj="17171717000107", nome="Supermercados Cerrado", uf="GO", municipio="Goiânia",
        situacao=Situacao.ATIVA, porte=Porte.DEMAIS, capital_social=Decimal("8000000.00"),
        data_abertura=date(2003, 4, 1), cnae_principal="4711-3/02",
        analise=AnaliseContextual(
            pontos=25,
            topicos=("Rede de varejo com milhares de itens e muitos fornecedores",
                     "Cotação e reposição frequentes justificam um processo S2P"),
        ),
    ),
    Empresa(
        cnpj="18181818000113", nome="Hospital Vida Plena", uf="PE", municipio="Recife",
        situacao=Situacao.ATIVA, porte=Porte.DEMAIS, capital_social=Decimal("25000000.00"),
        data_abertura=date(1995, 7, 20), cnae_principal="8610-1/01",
        analise=AnaliseContextual(
            pontos=27,
            topicos=("Hospital compra medicamentos, materiais e serviços continuamente",
                     "Exigência de rastreabilidade favorece compras formalizadas",
                     "Volume e criticidade das compras são altos"),
        ),
    ),
    Empresa(
        cnpj="19191919000138", nome="Clínica Sorriso", uf="CE", municipio="Fortaleza",
        situacao=Situacao.ATIVA, porte=Porte.ME, capital_social=Decimal("80000.00"),
        data_abertura=date(2021, 3, 15), cnae_principal="8630-5/04",
        analise=AnaliseContextual(
            pontos=9,
            topicos=("Clínica odontológica com compras de baixo volume",
                     "Fornecedores concentrados em poucas distribuidoras"),
            alertas=("Porte pequeno para uma plataforma S2P",),
        ),
    ),
    Empresa(
        cnpj="20202020000152", nome="Consultoria Gestão Sul", uf="RS", municipio="Caxias do Sul",
        situacao=Situacao.ATIVA, porte=Porte.EPP, capital_social=Decimal("500000.00"),
        data_abertura=date(2018, 8, 8), cnae_principal="7020-4/00",
        analise=AnaliseContextual(
            pontos=18,
            topicos=("Consultoria de gestão pode indicar a plataforma aos clientes",
                     "Compras próprias se limitam a serviços e software"),
        ),
    ),
    Empresa(
        cnpj="21212121000177", nome="Fazenda Boa Safra", uf="MT", municipio="Sorriso",
        situacao=Situacao.ATIVA, porte=Porte.DEMAIS, capital_social=Decimal("12000000.00"),
        data_abertura=date(2000, 1, 10), cnae_principal="0115-6/00",
        analise=AnaliseContextual(
            pontos=23,
            topicos=("Compras sazonais grandes de insumos agrícolas",
                     "Negociação de safra com vários fornecedores"),
            alertas=("Compras concentradas em poucos meses do ano",),
        ),
    ),
    Empresa(
        cnpj="22222222000191", nome="Cooperativa Grãos do Oeste", uf="PR", municipio="Cascavel",
        situacao=Situacao.ATIVA, porte=Porte.EPP, capital_social=Decimal("1500000.00"),
        data_abertura=date(2013, 11, 30), cnae_principal="0161-0/03",
        analise=AnaliseContextual(
            pontos=11,
            topicos=("Serviços agrícolas com compras de peças e combustível",
                     "Decisão de compra coletiva entre cooperados"),
        ),
    ),
    Empresa(
        cnpj="23232323000106", nome="Transportadora Rota Norte", uf="PA", municipio="Marabá",
        situacao=Situacao.ATIVA, porte=Porte.EPP, capital_social=Decimal("900000.00"),
        data_abertura=date(2017, 2, 1), cnae_principal="4930-2/02",
        analise=AnaliseContextual(
            pontos=14,
            topicos=("Frota exige compra recorrente de pneus, peças e combustível",
                     "Fornecedores dispersos ao longo das rotas"),
        ),
    ),
    Empresa(
        cnpj="24242424000120", nome="Logística Planalto", uf="DF", municipio="Brasília",
        situacao=Situacao.ATIVA, porte=Porte.DEMAIS, capital_social=Decimal("6000000.00"),
        data_abertura=date(2009, 6, 30), cnae_principal="5211-7/99",
        analise=AnaliseContextual(
            pontos=16,
            topicos=("Armazéns compram embalagens, equipamentos e manutenção",
                     "Contratos de serviço com vários prestadores"),
        ),
    ),
    Empresa(
        cnpj="25252525000145", nome="Financeira Capital Seguro", uf="RJ", municipio="Rio de Janeiro",
        situacao=Situacao.ATIVA, porte=Porte.DEMAIS, capital_social=Decimal("50000000.00"),
        data_abertura=date(1999, 10, 10), cnae_principal="6499-9/99",
        analise=AnaliseContextual(
            pontos=8,
            topicos=("Compras se concentram em tecnologia e serviços",
                     "Pouca compra de materiais"),
            alertas=("Área de compras pode já usar outra plataforma",),
        ),
    ),
    Empresa(
        cnpj="26262626000160", nome="Colégio Saber", uf="BA", municipio="Salvador",
        situacao=Situacao.ATIVA, porte=Porte.EPP, capital_social=Decimal("300000.00"),
        data_abertura=date(2008, 2, 1), cnae_principal="8513-9/00",
        analise=AnaliseContextual(
            pontos=13,
            topicos=("Compras anuais de material escolar e manutenção",
                     "Volume moderado e concentrado no início do ano"),
        ),
    ),
    Empresa(
        cnpj="27272727000184", nome="Software Nuvem", uf="SC", municipio="Joinville",
        situacao=Situacao.ATIVA, porte=Porte.EPP, capital_social=Decimal("2000000.00"),
        data_abertura=date(2019, 5, 5), cnae_principal="6201-5/01",
        analise=AnaliseContextual(
            pontos=15,
            topicos=("Empresa de software compra sobretudo licenças e nuvem",
                     "Poderia ser parceira de integração"),
            alertas=("CNAE principal fora dos segmentos-alvo",),
        ),
    ),
    Empresa(
        cnpj="28282828000107", nome="Mercadinho Bom Preço", uf="MA", municipio="São Luís",
        situacao=Situacao.ATIVA, porte=Porte.ME, capital_social=Decimal("30000.00"),
        data_abertura=date(2025, 6, 1), cnae_principal="4712-1/00",
        analise=AnaliseContextual(
            pontos=7,
            topicos=("Varejo de bairro com compras diretas do atacado",
                     "Decisão de compra concentrada no dono"),
            alertas=("Empresa aberta há menos de 2 anos",),
        ),
    ),
    Empresa(
        cnpj="29292929000113", nome="Hotel Serra Gaúcha", uf="RS", municipio="Gramado",
        situacao=Situacao.ATIVA, porte=Porte.EPP, capital_social=Decimal("1200000.00"),
        data_abertura=date(2011, 12, 16), cnae_principal="5510-8/01",
        analise=AnaliseContextual(
            pontos=12,
            topicos=("Hotel compra alimentos, enxoval e manutenção o ano todo",
                     "Pico de compras na alta temporada"),
        ),
    ),
    Empresa(
        cnpj="30303030000138", nome="Laticínios Minas", uf="MG", municipio="Juiz de Fora",
        situacao=Situacao.ATIVA, porte=Porte.ME, capital_social=Decimal("150000.00"),
        data_abertura=date(2022, 12, 17), cnae_principal="1052-0/00",
        analise=AnaliseContextual(
            pontos=20,
            topicos=("Indústria de laticínios compra leite, embalagens e insumos diariamente",
                     "Cadeia de fornecedores regional e recorrente"),
            alertas=("Microempresa: confirmar quem decide as compras",),
        ),
    ),
)
