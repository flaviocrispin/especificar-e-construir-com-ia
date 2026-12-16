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
