# Radar de Aderência de Prospects com IA

**Dupla:** Sabinnie e Briehant · **Módulo:** Especificar e Construir com IA · **Branch:** `aluno/sabinnie-briehant`

Ferramenta interna para o time comercial (SDR, executivo de contas e gestor) priorizar prospects de uma plataforma Source-to-Pay. Cada empresa recebe um **Score de Aderência de 0 a 100**:

- **Score objetivo (Receita), até 70 pontos:** regra fixa sobre dados públicos (CNAE, porte, capital social e tempo de abertura), com fonte citada.
- **Score contextual (IA), até 30 pontos:** análise da IA validada por regra. A IA explica e resume, mas não decide sozinha.
- **Gatekeeper:** empresa com situação cadastral diferente de **ATIVA** não é pontuada nem ranqueada. Empresa sem porte, capital ou data de abertura válida vai para **"dados incompletos a revisar"**.
- **Faixas:** baixa (0–49), média (50–70) e alta (71–100). Sem análise da IA válida, vale só o score objetivo (alternativa A): a empresa fica no máximo em "média".

## O que foi implementado: caminho intermediário

| Dentro do laboratório | Fora (documentado em `docs/spec.md`, seção 6) |
|---|---|
| Motor determinístico do score: gatekeeper, cadastro completo, R1–R9, faixas, ranking com desempates e composição explicada | Busca por região, segmento e porte (Tela 1 do PRD) |
| Lista fixa de **15 empresas fictícias**, com CNAEs e datas inspirados em registros reais da Receita | Consulta de CNPJ em APIs públicas |
| Análise contextual **já registrada** na lista e validada pela regra R4 | Chamada a modelo de IA em tempo real |
| Demonstração em texto no terminal | Interface gráfica, histórico e cache de 30 dias |

A base real da Receita (13 milhões de estabelecimentos ativos, convertidos para Parquet com DuckDB) fica **só na máquina local**, em `data/`, que o Git ignora. Ela serviu para calibrar os exemplos. **O código e os testes não dependem dela** (constituição, princípio 4).

## Como rodar

Pré-requisito: Python 3.10 ou mais recente. Todos os comandos rodam a partir desta pasta (`sabinnie-briehant/`).

```powershell
py -m pip install -r requirements-dev.txt     # instala o pytest (única dependência)
py -m pytest -q                               # 100 testes
py -m radar --data-referencia 2026-12-16      # demonstração do ranking
```

A data de referência é obrigatória: ela torna o resultado reproduzível. Resultado esperado com 16/12/2026:

- ranking de 10 empresas, com aderências 94, 89, 74, 70, 70, 67, 44, 37, 34 e 14;
- 2 empresas descartadas por situação;
- 3 empresas em dados incompletos a revisar.

Os valores foram calculados à mão em `docs/plano.md`, seção 6.

## Estrutura

```
sabinnie-briehant/
├── README.md                 # este arquivo
├── pyproject.toml            # configuração do pytest
├── requirements-dev.txt
├── radar/
│   ├── modelos.py            # Empresa, AnaliseContextual, Avaliacao, Resultado
│   ├── regras.py             # regras puras: faixas, porte, capital, maturidade, CNAE, validação da análise
│   ├── score.py              # avaliar_empresa, gerar_resultado, filtrar_por_faixa
│   ├── dados_prospects.py    # lista fixa de demonstração (fictícia)
│   └── __main__.py           # demonstração no terminal
├── tests/                    # test_regras, test_score, test_dados_prospects, test_cli
└── docs/                     # artefatos SDD (abaixo)
```

## Artefatos

| Etapa | Arquivo | Conteúdo |
|---|---|---|
| Produto (Aula 03) | [`docs/prd.md`](docs/prd.md) | Objetivos, contexto, premissas, histórias H1–H9 e perguntas em aberto |
| Design (Aula 03) | [`docs/design.md`](docs/design.md) | Visão técnica da versão completa: pipeline, fontes de dados, tabelas e telas |
| Protótipo (Aula 04) | [`docs/prototipo/`](docs/prototipo/README.md) | Fluxo navegável em 2 telas e alternativas A e B do score sem IA |
| Teste de clique (Aula 04) | [`docs/teste-de-clique.md`](docs/teste-de-clique.md) | Roteiro T1–T7 e tabelas de registro |
| Especificação (Aula 07) | [`docs/spec.md`](docs/spec.md) | Regras R1–R9, histórias HS1–HS7 em Dado/Quando/Então, invariantes, erros e fora do escopo |
| Constituição (Aula 07) | [`docs/constituicao.md`](docs/constituicao.md) | 5 princípios inegociáveis |
| Plano (Aula 08) | [`docs/plano.md`](docs/plano.md) | Stack, contratos, lista de demonstração calculada à mão e rastreabilidade spec → testes |
| Tarefas (Aula 08) | [`docs/tasks.md`](docs/tasks.md) | T01–T12 no ciclo Red → Green → Diff → Commit |
| Revisão (Aula 09) | [`docs/revisao.md`](docs/revisao.md) | Decisões rejeitadas, corrigidas e aceitas com ressalva, e a saída real do `pytest -v` |

**Protótipo no Claude Design:** https://claude.ai/artifact/GyxnaB1g5XB2qVSNWbwvnV

## Commits

Os commits seguem **Conventional Commits** (`tipo(escopo): descrição`, em português), com um commit por tarefa do `tasks.md`. Os 4 primeiros commits da dupla (Aulas 03 e 04) são anteriores à adoção do padrão. Eles foram mantidos como estão, para não reescrever um histórico já publicado.
