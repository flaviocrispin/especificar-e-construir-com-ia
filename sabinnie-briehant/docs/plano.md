# Plano técnico — Score de Aderência de Prospects

**Projeto:** Radar de Aderência de Prospects com IA · **Dupla:** Sabinnie e Briehant · **Data:** 16/12/2026
**Entradas:** `docs/spec.md` (o quê) · `docs/constituicao.md` (princípios) · **Saída:** `docs/tasks.md` (como executar)

## 1. Resumo da abordagem: caminho intermediário

- **Implementamos:** o motor determinístico do score, com estes passos:
  1. gatekeeper;
  2. cadastro completo;
  3. score objetivo;
  4. validação da análise contextual registrada;
  5. faixas;
  6. ranking;
  7. composição explicada.

  O motor roda sobre uma **lista fixa e versionada** de 15 empresas de demonstração.
- **Não implementamos:**
  - busca por filtros;
  - consulta a APIs de CNPJ;
  - chamadas a modelo de IA;
  - persistência;
  - interface gráfica.

  Tudo isso está em `spec.md`, seção 6.
- **A base real em `data/`:** 13 milhões de estabelecimentos ativos, num Parquet gerado com DuckDB. Ela fica **só na máquina local** e serve para calibrar os exemplos: códigos CNAE e datas de abertura realistas. O código e os testes **não leem** `data/` (constituição, princípio 4).

## 2. Stack

| Item | Escolha | Por quê |
|---|---|---|
| Linguagem | Python 3.10+ (instalar 3.12 via `winget install Python.Python.3.12`) | Sintaxe simples e `dataclasses` para os modelos. É a stack sugerida no laboratório. |
| Testes | `pytest` (única dependência) | Usado na apresentação: `pytest -q` ou `pytest -v`. |
| Valores monetários | `decimal.Decimal` | Evita erro de ponto flutuante nas fronteiras de capital (R$ 9.999.999,99 e R$ 10.000.000,00). |
| Datas | `datetime.date` | Anos completos com a data de referência passada como parâmetro: nada de "hoje" implícito (princípio 4). |
| Pontos | `int` | A spec exige pontos inteiros (invariante 3). |
| Execução | `python -m radar --data-referencia AAAA-MM-DD` | Demonstração em texto no terminal, para a Aula 10. |

Sem banco, sem framework web, sem rede e sem bibliotecas além do `pytest`.

## 3. Estrutura de arquivos

Todos os caminhos são relativos a `sabinnie-briehant/`:

```
sabinnie-briehant/
├── pyproject.toml            # metadados + configuração do pytest (pythonpath, testpaths)
├── requirements-dev.txt      # pytest
├── radar/
│   ├── __init__.py
│   ├── modelos.py            # Enums e dataclasses (entrada e saída)
│   ├── regras.py             # funções puras: R1, R2, R3, R4, faixas
│   ├── score.py              # avaliar_empresa e gerar_resultado (gatekeeper, incompletos, R5-R8)
│   ├── dados_prospects.py    # EMPRESAS_DEMO: lista fixa de 15 empresas fictícias
│   └── __main__.py           # demonstração em texto
└── tests/
    ├── test_regras.py
    ├── test_score.py
    ├── test_dados_prospects.py
    └── test_cli.py
```

Arquivo alterado fora da pasta: o `.gitignore` da raiz ganha `.pytest_cache/`.

## 4. Contratos

### 4.1 Entrada (`radar/modelos.py`)

```python
class Situacao(Enum):  ATIVA, BAIXADA, SUSPENSA, INAPTA, NULA
class Porte(Enum):     ME, EPP, DEMAIS
class Faixa(Enum):     BAIXA, MEDIA, ALTA

@dataclass(frozen=True)
class AnaliseContextual:
    pontos: int
    topicos: tuple[str, ...]
    alertas: tuple[str, ...] = ()

@dataclass(frozen=True)
class Empresa:
    cnpj: str                          # 14 dígitos, fictício
    nome: str                          # fictício
    situacao: Situacao | None
    porte: Porte | None
    capital_social: Decimal | None
    data_abertura: date | None
    cnae_principal: str | None         # aceita "6911-7/01" ou "6911701"
    cnaes_secundarios: tuple[str, ...] = ()
    analise: AnaliseContextual | None = None
```

### 4.2 Saída

```python
@dataclass(frozen=True)
class ItemScore:
    criterio: str      # "CNAE" | "Porte" | "Capital social" | "Tempo de abertura" | "Contextual"
    pontos: int
    maximo: int
    fonte: str         # "Receita Federal — cadastro CNPJ" | "Análise contextual (IA)"

@dataclass(frozen=True)
class Avaliacao:
    empresa: Empresa
    grupo: str                     # "ranking" | "descartada_situacao" | "dados_incompletos"
    itens: tuple[ItemScore, ...]   # composição (inclui itens com 0 quando incompleta)
    score_objetivo: int | None
    score_contextual: int | None
    score_aderencia: int | None
    faixa: Faixa | None
    ia_pendente: bool
    motivos: tuple[str, ...]       # ex.: "capital social não informado pela Receita"
    topicos: tuple[str, ...]
    alertas: tuple[str, ...]

@dataclass(frozen=True)
class Resultado:
    ranking: tuple[Avaliacao, ...]               # já ordenado (R7)
    descartadas_situacao: tuple[Avaliacao, ...]
    dados_incompletos: tuple[Avaliacao, ...]
    mensagem: str | None                         # "Nenhuma empresa ativa encontrada"
```

### 4.3 Funções públicas

| Função | Arquivo | Regra |
|---|---|---|
| `faixa(score: int) -> Faixa` | `regras.py` | 2.5 |
| `pontos_porte(p: Porte) -> int` | `regras.py` | R2 |
| `pontos_capital(c: Decimal) -> int` | `regras.py` | R2 |
| `anos_completos(abertura: date, referencia: date) -> int` | `regras.py` | R3 |
| `pontos_maturidade(anos: int) -> int` | `regras.py` | R3 |
| `pontos_cnae(principal: str \| None, secundarios: tuple[str, ...]) -> int` | `regras.py` | R1 |
| `analise_valida(a: AnaliseContextual) -> bool` | `regras.py` | R4 |
| `avaliar_empresa(e: Empresa, referencia: date) -> Avaliacao` | `score.py` | 2.1, R5, R6, R8 |
| `gerar_resultado(empresas, referencia: date \| None) -> Resultado` | `score.py` | R7, invariantes 1 e 9, seção 5 |
| `filtrar_por_faixa(ranking, faixa: Faixa) -> tuple[Avaliacao, ...]` | `score.py` | HS5 |

Erro: `gerar_resultado(..., referencia=None)` lança `ValueError("A data de referência é obrigatória.")`.

## 5. Decisões de implementação (dentro da spec)

1. **Normalização do CNAE:** remove tudo que não é dígito antes de enquadrar. `"6911-7/01"` vira `"6911701"`: a divisão é `69` e o grupo é `691`.
2. **Anos completos:** `referencia.year - abertura.year`, menos 1 se `(mês, dia)` da referência for anterior a `(mês, dia)` da abertura. Consequência: quem abriu em **29/02** completa o ano em **01/03** nos anos não bissextos. A spec não trata esse caso; ele será registrado em `revisao.md`.
3. **Metade do CNAE secundário:** divisão inteira (`// 2`), que arredonda para baixo (R1).
4. **Ordem do ranking:** chave `(-aderencia, -objetivo, -capital_social, cnpj)`. A ordenação é estável e determinística (invariante 8).
5. **Validação da análise:** com análise recusada, os tópicos e alertas **não são exibidos**. Só o selo "análise da IA pendente" aparece.

## 6. Lista de demonstração (calculada à mão)

Data de referência: **16/12/2026**. As fontes são Receita Federal para CNAE, porte, capital e tempo, e Análise contextual (IA) para o score contextual.

| # | Empresa (fictícia) | Situação | CNAE princ. → pts | Sec. → pts | Porte | Capital | Abertura → anos | Obj. | IA | Aderência | Faixa | Grupo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Plásticos Horizonte | ATIVA | 2229-3/99 → 30 | — | Demais 15 | 12.000.000 → 10 | 10/03/2008 → 18 → 15 | 70 | 24 | **94** | Alta | ranking |
| 2 | Metalúrgica Vale Forte | ATIVA | 2539-0/01 → 30 | — | EPP 8 | 2.500.000 → 7 | 20/05/2014 → 12 → 15 | 60 | 29 | **89** | Alta | ranking |
| 3 | Construtora Litoral | ATIVA | 4120-4/00 → 22 | 4744-0/01 → 15 | Demais 15 | 5.000.000 → 7 | 17/12/2016 → 9 → 10 | 54 | 20 | **74** | Alta | ranking |
| 4 | Química Fina | ATIVA | 2029-1/00 → 30 | — | Demais 15 | 15.000.000 → 10 | 05/08/2001 → 25 → 15 | 70 | sem análise → pendente | **70** | Média | ranking |
| 5 | Têxtil Ipiranga | ATIVA | 1321-9/00 → 30 | — | Demais 15 | 10.000.000 → 10 | 15/01/2011 → 15 → 15 | 70 | 31 pontos, recusada → pendente | **70** | Média | ranking |
| 6 | Eletrônicos Atibaia | ATIVA | 9511-8/00 → 0 | 2610-8/00 → 15 | EPP 8 | 1.000.000 → 7 | 16/12/2016 → 10 → 15 | 45 | 22 | **67** | Média | ranking |
| 7 | Advocacia Prado | ATIVA | 6911-7/01 → 15 | — | ME 3 | 100.000 → 4 | 29/02/2020 → 6 → 10 | 32 | 12 | **44** | Baixa | ranking |
| 8 | Comércio Sem Código | ATIVA | — → 0 | — | Demais 15 | 3.000.000 → 7 | 01/04/2012 → 14 → 15 | 37 | 1 tópico, recusada → pendente | **37** | Baixa | ranking |
| 9 | Pousada Recanto | ATIVA | 5510-8/01 → 15 | — | ME 3 | 50.000 → 1 | 01/06/2023 → 3 → 5 | 24 | 10 | **34** | Baixa | ranking |
| 10 | Contábil Norte | ATIVA | 6920-6/01 → 0 | — | EPP 8 | 99.999,99 → 1 | 10/01/2025 → 1 → 0 | 9 | 5 | **14** | Baixa | ranking |
| 11 | Cerâmica Bandeirante | BAIXADA | — | — | — | — | — | — | — | — | — | descartada_situacao |
| 12 | Distribuidora Rio Claro | INAPTA (sem capital) | — | — | — | — | — | — | — | — | — | descartada_situacao |
| 13 | Alimentos Serra Azul | ATIVA, capital ausente | — | — | — | — | — | — | — | — | — | dados_incompletos ("capital social não informado pela Receita") |
| 14 | Móveis Paraná | ATIVA, capital R$ 0,00 | — | — | — | — | — | — | — | — | — | dados_incompletos (idem) |
| 15 | Gráfica Aurora | ATIVA, sem porte, abertura 01/01/2027 | — | — | — | — | — | — | — | — | — | dados_incompletos ("porte não informado pela Receita", "data de abertura inválida") |

**Ranking esperado:** 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10.
- A Química Fina fica à frente da Têxtil Ipiranga: as duas têm aderência 70 e objetivo 70, e a Química tem mais capital (R$ 15 mi contra R$ 10 mi).
- Contagens: 3 empresas na faixa alta, 3 na média e 4 na baixa. São 2 descartadas por situação e 3 em dados incompletos, num total de 15.

## 7. Rastreabilidade

| Requisito da spec | Função ou arquivo | Testes | Tarefa |
|---|---|---|---|
| 2.5 Faixas, HS4, inv. 6 | `regras.faixa` | `test_regras.py::test_faixa_*` | T02 |
| R2 Porte e capital | `regras.pontos_porte`, `pontos_capital` | `test_regras.py::test_porte_*`, `test_capital_*` | T03 |
| R3 Maturidade | `regras.anos_completos`, `pontos_maturidade` | `test_regras.py::test_anos_*`, `test_maturidade_*` | T04 |
| R1 CNAE | `regras.pontos_cnae` | `test_regras.py::test_cnae_*` | T05 |
| R4 Validação da análise | `regras.analise_valida` | `test_regras.py::test_analise_*` | T06 |
| 2.1 Gatekeeper, HS1, inv. 2 | `score.avaliar_empresa` | `test_score.py::test_gatekeeper_*` | T07 |
| 2.1 Incompletos, HS7, seção 5 | `score.avaliar_empresa` | `test_score.py::test_incompleta_*` | T07 |
| 2.2, R5, R6, R8, HS2, HS3, HS6, inv. 3, 4, 5 e 7 | `score.avaliar_empresa` | `test_score.py::test_score_*`, `test_composicao_*`, `test_pendente_*` | T08 |
| R7 Ranking, HS5, inv. 1, 8 e 9, seção 5 | `score.gerar_resultado`, `filtrar_por_faixa` | `test_score.py::test_ranking_*`, `test_resultado_*` | T09 |
| Seção 6 do plano (lista de demonstração) | `dados_prospects.EMPRESAS_DEMO` | `test_dados_prospects.py` | T10 |
| R9 Nomes e descrições, demonstração | `radar/__main__.py` | `test_cli.py` | T11 |

## 8. Riscos

| Risco | Mitigação |
|---|---|
| O agente copiar o valor esperado da saída do código | Todos os valores esperados vêm da seção 6 e da spec, calculados à mão (princípio 5). |
| Fronteiras de capital com `float` | Usar `Decimal` construído a partir de string. |
| Teste depender da data de hoje | A data de referência é sempre um parâmetro. |
| Escopo crescer: busca, API, IA | Qualquer proposta assim é rejeitada e registrada em `revisao.md`. |

## 9. Evolução futura (fora do laboratório)

- Calibrar as faixas de porte e capital com o arquivo de **Empresas** da Receita. Ele traz o porte e o capital social, que não estão no arquivo de Estabelecimentos.
- Adaptar uma fonte de busca real sobre o Parquet local, e a IA com validação R4 em tempo real.

## 10. Extensão: busca por filtros (spec 2.8, R10 a R14, HS8 a HS10)

### 10.1 Mudanças de contrato

- `Empresa` ganha `uf: str` e `municipio: str`. A macrorregião é derivada da UF por uma tabela fixa e não é guardada na empresa.
- `regras.py`: a tabela de CNAE passa a ser **por segmento**, com nome e pontos. Ganha `segmento_do_cnae(cnae) -> str | None` e `pontos_cnae` passa a usá-la. É uma refatoração: os testes de R1 não mudam.
- Novo `radar/busca.py`:

```python
@dataclass(frozen=True)
class Filtros:
    macrorregiao: str | None = None          # "Sul", "centro oeste", "Todas"...
    ufs: tuple[str, ...] = ()
    municipio: str | None = None
    segmento_ou_cnae: str | None = None      # "Saúde" ou "6201-5/01"
    portes: tuple[str, ...] = ()             # "MEI", "Médio/Grande"...

@dataclass(frozen=True)
class ResultadoBusca:
    resultado: Resultado                     # o mesmo de gerar_resultado (R7)
    filtros_usados: Filtros                  # depois dos relaxamentos
    avisos: tuple[str, ...]                  # R12 e R13, na ordem
    aproximado: bool                         # True se houve relaxamento (R13)

def buscar(empresas, filtros: Filtros, referencia: date) -> ResultadoBusca
```

- A busca só seleciona empresas e depois chama `gerar_resultado`. Ela **não cria nem altera** nenhuma `Empresa` (invariante 10).
- **Normalização (R11):** `unicodedata.normalize("NFKD")` sem os caracteres combinantes, depois minúsculas, depois espaços colapsados. No CNAE, ficam só os dígitos.
- **Relaxamento (R13):** é uma lista ordenada de 6 passos. Cada passo recebe os filtros e devolve os filtros relaxados e o aviso, ou nada, se não se aplica. O laço para no primeiro passo que leva alguma empresa ao ranking.
- **CLI:** `--regiao`, `--uf` (pode repetir), `--municipio`, `--segmento` (nome ou CNAE) e `--porte` (pode repetir). A saída mostra os filtros usados, os avisos e o selo "resultado aproximado".

### 10.2 Lista de demonstração ampliada para 30 empresas

UF e município das 15 empresas atuais (os scores não mudam):

| # | Empresa | UF | Município |
|---|---|---|---|
| 1 | Plásticos Horizonte | SP | Campinas |
| 2 | Metalúrgica Vale Forte | SP | São Bernardo do Campo |
| 3 | Construtora Litoral | SC | Florianópolis |
| 4 | Química Fina | SP | Cubatão |
| 5 | Têxtil Ipiranga | SP | São Paulo |
| 6 | Eletrônicos Atibaia | SP | Atibaia |
| 7 | Advocacia Prado | MG | Belo Horizonte |
| 8 | Comércio Sem Código | RJ | Rio de Janeiro |
| 9 | Pousada Recanto | BA | Porto Seguro |
| 10 | Contábil Norte | PA | Belém |
| 11 | Cerâmica Bandeirante (BAIXADA) | SP | Porto Ferreira |
| 12 | Distribuidora Rio Claro (INAPTA) | SP | Rio Claro |
| 13 | Alimentos Serra Azul (incompleta) | MG | Uberlândia |
| 14 | Móveis Paraná (incompleta) | PR | Arapongas |
| 15 | Gráfica Aurora (incompleta) | RS | Porto Alegre |

15 empresas novas, todas ativas e completas. Referência: 16/12/2026.

| # | Empresa (fictícia) | UF / Município | CNAE → pts | Porte | Capital → pts | Abertura → anos → pts | Obj. | IA | Aderência | Faixa |
|---|---|---|---|---|---|---|---|---|---|---|
| 16 | Atacadista Amazônia | AM / Manaus | 4639-7/01 Distribuição → 30 | EPP 8 | 3.000.000 → 7 | 14/09/2010 → 16 → 15 | 60 | 21 | **81** | Alta |
| 17 | Supermercados Cerrado | GO / Goiânia | 4711-3/02 Varejo → 30 | Demais 15 | 8.000.000 → 7 | 01/04/2003 → 23 → 15 | 67 | 25 | **92** | Alta |
| 18 | Hospital Vida Plena | PE / Recife | 8610-1/01 Saúde → 30 | Demais 15 | 25.000.000 → 10 | 20/07/1995 → 31 → 15 | 70 | 27 | **97** | Alta |
| 19 | Clínica Sorriso | CE / Fortaleza | 8630-5/04 Saúde → 30 | ME 3 | 80.000 → 1 | 15/03/2021 → 5 → 10 | 44 | 9 | **53** | Média |
| 20 | Consultoria Gestão Sul | RS / Caxias do Sul | 7020-4/00 Serviços → 30 | EPP 8 | 500.000 → 4 | 08/08/2018 → 8 → 10 | 52 | 18 | **70** | Média |
| 21 | Fazenda Boa Safra | MT / Sorriso | 0115-6/00 Agronegócio → 22 | Demais 15 | 12.000.000 → 10 | 10/01/2000 → 26 → 15 | 62 | 23 | **85** | Alta |
| 22 | Cooperativa Grãos do Oeste | PR / Cascavel | 0161-0/03 Agronegócio → 22 | EPP 8 | 1.500.000 → 7 | 30/11/2013 → 13 → 15 | 52 | 11 | **63** | Média |
| 23 | Transportadora Rota Norte | PA / Marabá | 4930-2/02 Logística → 15 | EPP 8 | 900.000 → 4 | 01/02/2017 → 9 → 10 | 37 | 14 | **51** | Média |
| 24 | Logística Planalto | DF / Brasília | 5211-7/99 Logística → 15 | Demais 15 | 6.000.000 → 7 | 30/06/2009 → 17 → 15 | 52 | 16 | **68** | Média |
| 25 | Financeira Capital Seguro | RJ / Rio de Janeiro | 6499-9/99 Serv. Financeiros → 15 | Demais 15 | 50.000.000 → 10 | 10/10/1999 → 27 → 15 | 55 | 8 | **63** | Média |
| 26 | Colégio Saber | BA / Salvador | 8513-9/00 Educacional → 15 | EPP 8 | 300.000 → 4 | 01/02/2008 → 18 → 15 | 42 | 13 | **55** | Média |
| 27 | Software Nuvem | SC / Joinville | 6201-5/01 (div. 62, fora) → 0 | EPP 8 | 2.000.000 → 7 | 05/05/2019 → 7 → 10 | 25 | 15 | **40** | Baixa |
| 28 | Mercadinho Bom Preço | MA / São Luís | 4712-1/00 Varejo → 30 | ME 3 | 30.000 → 1 | 01/06/2025 → 1 → 0 | 34 | 7 | **41** | Baixa |
| 29 | Hotel Serra Gaúcha | RS / Gramado | 5510-8/01 Hotelaria → 15 | EPP 8 | 1.200.000 → 7 | 16/12/2011 → 15 → 15 | 45 | 12 | **57** | Média |
| 30 | Laticínios Minas | MG / Juiz de Fora | 1052-0/00 Manufatura → 30 | ME 3 | 150.000 → 4 | 17/12/2022 → 3 → 5 | 42 | 20 | **62** | Média |

**Ranking esperado sem filtros (25 empresas):**

| Pos. | Empresa | Aderência | Desempate |
|---|---|---|---|
| 1 | Hospital Vida Plena | 97 | |
| 2 | Plásticos Horizonte | 94 | |
| 3 | Supermercados Cerrado | 92 | |
| 4 | Metalúrgica Vale Forte | 89 | |
| 5 | Fazenda Boa Safra | 85 | |
| 6 | Atacadista Amazônia | 81 | |
| 7 | Construtora Litoral | 74 | |
| 8 | Química Fina | 70 | objetivo 70, capital 15 mi |
| 9 | Têxtil Ipiranga | 70 | objetivo 70, capital 10 mi |
| 10 | Consultoria Gestão Sul | 70 | objetivo 52 |
| 11 | Logística Planalto | 68 | |
| 12 | Eletrônicos Atibaia | 67 | |
| 13 | Financeira Capital Seguro | 63 | objetivo 55 |
| 14 | Cooperativa Grãos do Oeste | 63 | objetivo 52 |
| 15 | Laticínios Minas | 62 | |
| 16 | Hotel Serra Gaúcha | 57 | |
| 17 | Colégio Saber | 55 | |
| 18 | Clínica Sorriso | 53 | |
| 19 | Transportadora Rota Norte | 51 | |
| 20 | Advocacia Prado | 44 | |
| 21 | Mercadinho Bom Preço | 41 | |
| 22 | Software Nuvem | 40 | |
| 23 | Comércio Sem Código | 37 | |
| 24 | Pousada Recanto | 34 | |
| 25 | Contábil Norte | 14 | |

- Faixas: **7 altas, 12 médias e 6 baixas**. Fora do ranking: 2 descartadas por situação e 3 incompletas, num total de 30.
- **Cobertura (R14):**
  - as 5 macrorregiões e 15 UFs (AM, PA, BA, CE, MA, PE, DF, GO, MT, MG, RJ, SP, PR, RS, SC);
  - os 12 segmentos da tabela R1, mais CNAEs fora da tabela (62, 69.2, 95);
  - os 3 portes.

### 10.3 Casos de busca calculados à mão (lista de 30, referência 16/12/2026)

| Filtros | Ranking esperado | Avisos |
|---|---|---|
| Macrorregião "Norte" | Atacadista Amazônia (81), Transportadora Rota Norte (51), Contábil Norte (14) | — |
| UF "SP", "MG" | Plásticos (94), Metalúrgica (89), Química (70), Têxtil (70), Eletrônicos (67), Laticínios (62), Advocacia (44) | — |
| Município "sao paulo" | Têxtil Ipiranga (70) | — |
| Segmento "saude" | Hospital Vida Plena (97), Clínica Sorriso (53) | — |
| CNAE "6201-5/01" ou "6201501" | Software Nuvem (40) | — |
| CNAE "47" | Supermercados Cerrado (92), Construtora Litoral (74, secundário 4744), Mercadinho Bom Preço (41) | — |
| Porte "MEI" | Laticínios (62), Clínica Sorriso (53), Advocacia (44), Mercadinho (41), Pousada (34) | — |
| Macrorregião "Sul" + UF "DF" | Logística Planalto (68) | "UF DF pertence ao Centro-Oeste; macrorregião Sul desconsiderada" |
| UF "SP" + município "Campinas" + segmento "Hotelaria" | Exato: nenhum → sem município (SP + Hotelaria): nenhum → SP trocada por Sudeste (Sudeste + Hotelaria): nenhum → sem macrorregião (só Hotelaria): Hotel Serra Gaúcha (57), Pousada Recanto (34) | 3 avisos: município, UF → Sudeste, macrorregião |
| Município "Campinas" + porte "ME" | Campinas + ME: nenhum → sem município, porte ME: Laticínios (62), Clínica (53), Advocacia (44), Mercadinho (41), Pousada (34) | 1 aviso: município |
| Segmento "Tecnologia" | Nenhuma por segmento → removido: as 25 do ranking completo | 1 aviso: "segmento 'Tecnologia' não reconhecido" |

> Na linha de Campinas + Hotelaria, o passo 2 (remover porte) não se aplica, porque não há filtro de porte. Passos que não se aplicam não geram aviso.

## 11. Tarefas

Cada tarefa é pequena: um ciclo Red → Green → Diff, com um commit `test` e um commit `feat`/`fix` (Conventional Commits). O passo a passo de cada uma (arquivos, testes do Red, critério de pronto) está em [`tasks.md`](tasks.md).

| Tarefa | Entrega | Testes |
|---|---|---|
| T01 | Projeto Python e pytest | `test_sanidade.py` |
| T02 | Faixas de aderência: `faixa(score)` | `test_regras.py` |
| T03 | Porte e capital social (R2) | `test_regras.py` |
| T04 | Maturidade operacional (R3) | `test_regras.py` |
| T05 | Aderência do CNAE (R1) | `test_regras.py` |
| T06 | Validação da análise contextual (R4) | `test_regras.py` |
| T07 | Gatekeeper e dados incompletos (2.1, HS1, HS7) | `test_score.py` |
| T08 | Score, composição e alternativa A (2.2, R5, R6, R8) | `test_score.py` |
| T09 | Ranking, grupos e erros (R7, HS5) | `test_score.py` |
| T10 | Lista de demonstração com 15 empresas (seção 6) | `test_dados_prospects.py` |
| T11 | Demonstração no terminal (R9) | `test_cli.py` |
| T12 | Fechar `revisao.md` | revisão manual |
| T13 | Segmento do CNAE (refatoração de R1) | `test_regras.py` |
| T14 | UF, município e macrorregião | `test_busca.py` |
| T15 | Lista ampliada para 30 empresas (10.2) | `test_dados_prospects.py` |
| T16 | Filtros exatos e comparação tolerante (R10 a R12) | `test_busca.py` |
| T17 | Relaxamento com aviso (R13, R14) | `test_busca.py` |
| T18 | Filtros na demonstração do terminal | `test_cli.py` |
| T19 | Revisão, evidência e README | revisão manual |

Depois da T19, duas correções do protótipo seguiram o mesmo ciclo, fora do `tasks.md`:

| Correção | Entrega | Testes |
|---|---|---|
| P1 | Protótipo (`Main.dc.html`) com a lista e a busca do código | `tests/prototipo/busca.test.mjs`, `tests/test_prototipo.py` |
| P2 | Redesenho do teste de usabilidade (`Redesenho.dc.html`) com a mesma lista e busca | `tests/prototipo/redesenho.test.mjs` |
