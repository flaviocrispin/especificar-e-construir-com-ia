# Radar de Aderência de Prospects com IA

Calcula, para cada empresa, um **Score de Aderência de 0 a 100** a uma plataforma Source-to-Pay e entrega um ranking explicado, com regras fixas sobre dados públicos da Receita Federal.

**Dupla:** Sabinnie e Briehant · **Módulo:** Especificar e Construir com IA · **Branch:** `aluno/sabinnie-briehant`

## Comece aqui (tutorial)

Pré-requisitos: Git e Python 3.10 ou mais recente. No Windows, o comando `py` vem com o instalador do python.org; em Linux e macOS, troque `py` por `python3`.

1. Baixe o projeto e entre na pasta da dupla:
   ```powershell
   git clone https://github.com/flaviocrispin/especificar-e-construir-com-ia.git
   cd especificar-e-construir-com-ia
   git checkout aluno/sabinnie-briehant
   cd sabinnie-briehant
   ```
2. Instale a única dependência, o `pytest`, usado nos testes:
   ```powershell
   py -m pip install -r requirements-dev.txt
   ```
3. Gere o ranking da lista de demonstração:
   ```powershell
   py -m radar --data-referencia 2026-12-16
   ```
4. Confira o resultado:
   - **2 empresas descartadas** por situação cadastral;
   - **3 empresas em dados incompletos a revisar**, com o motivo de cada uma;
   - um **ranking de 25 empresas**, do Hospital Vida Plena (97, alta) à Contábil Norte (14, baixa);
   - no fim, a composição do score da 1ª colocada, item a item, com a fonte de cada ponto.

## Como fazer (guias)

**Rodar os testes**
```powershell
py -m pytest -q        # resumo: 152 passed (cerca de 20 s)
py -m pytest -v        # um teste por linha
node --test tests/prototipo   # busca do protótipo e do redesenho: 19 testes
```
O `tests/test_prototipo.py` executa a busca do protótipo com o Node.js e compara com a do código. Sem Node.js instalado (`winget install OpenJS.NodeJS.LTS`), esse teste é pulado e o resumo mostra `151 passed, 1 skipped`.

**Filtrar por região, segmento ou CNAE e porte.** Os filtros são opcionais e podem ser combinados:
```powershell
py -m radar --data-referencia 2026-12-16 --regiao Nordeste
py -m radar --data-referencia 2026-12-16 --uf SP --uf MG --porte MEI
py -m radar --data-referencia 2026-12-16 --segmento saude
py -m radar --data-referencia 2026-12-16 --segmento 6201-5/01
```
Se nenhuma empresa atender a todos os filtros, eles são relaxados nesta ordem: município, porte, UF (vira macrorregião), macrorregião, CNAE (vira segmento) e segmento. Cada passo aparece como `Aviso:`, e o resultado é marcado como **aproximado**. Teste com `--uf SP --municipio Campinas --segmento Hotelaria`. Os dados e o score das empresas nunca mudam por causa do filtro.

**Calcular com outra data de referência.** O tempo de abertura é contado até a data informada, então a mesma lista pode mudar de pontos e de posição.
```powershell
py -m radar --data-referencia 2030-01-01
```

**Ver por que uma empresa está em determinada posição.** Leia a linha dela no ranking: faixa, score objetivo + score contextual = aderência. O selo `[análise da IA pendente]` indica que só o score objetivo foi somado. A composição detalhada é impressa para a 1ª colocada.

**Incluir uma empresa na lista de demonstração**
1. Acrescente um `Empresa(...)` em `radar/dados_prospects.py`, com CNPJ e nome **fictícios**.
2. Calcule à mão o score esperado, pelas tabelas de [`docs/spec.md`](docs/spec.md).
3. Atualize os valores esperados em `tests/test_dados_prospects.py`.
4. Rode `py -m pytest -q`.

## Referência

### Linha de comando

```
py -m radar --data-referencia AAAA-MM-DD
```

| Opção | Descrição | Padrão |
|---|---|---|
| `--data-referencia` | Data até a qual se contam os anos de abertura (formato ISO, ex.: `2026-12-16`) | Nenhum: **obrigatória** |
| `--regiao` | Macrorregião: Norte, Nordeste, Centro-Oeste, Sudeste ou Sul | Todas |
| `--uf` | Sigla da UF; pode repetir (`--uf SP --uf MG`) | Todas |
| `--municipio` | Nome do município (maiúsculas e acentos não importam) | Todos |
| `--segmento` | Nome do segmento (ex.: `saude`) ou código CNAE com ou sem máscara (`6201-5/01`, `6201501`, `47`) | Todos |
| `--porte` | `ME` (ou `MEI`, `Micro`), `EPP` (ou `Pequena`), `Demais` (ou `Médio/Grande`); pode repetir | Todos |
| `-h`, `--help` | Mostra a ajuda | — |

| Código de saída | Quando |
|---|---|
| `0` | Ranking gerado |
| `2` | Data ausente ("A data de referência é obrigatória.") ou fora do formato AAAA-MM-DD |

### Regras de pontuação (resumo da spec)

| Item | Máximo | Regra |
|---|---|---|
| CNAE | 30 | Pelo segmento da divisão (2 dígitos; Jurídico pelo grupo `691`). Secundário vale metade, para baixo. Usa o maior |
| Porte | 15 | Demais 15, EPP 8, ME 3 |
| Capital social | 10 | A partir de R$ 10 mi: 10. De R$ 1 mi: 7. De R$ 100 mil: 4. Abaixo: 1 |
| Tempo de abertura | 15 | 10 anos ou mais: 15. 5 a 9: 10. 2 a 4: 5. 0 a 1: 0 (anos completos) |
| Contextual (IA) | 30 | Análise registrada, aceita só com pontos inteiros de 0 a 30, de 2 a 5 tópicos e até 3 alertas. Sem ela, vale 0 e a empresa fica "pendente" |

**Faixas:** baixa 0–49, média 50–70 e alta 71–100.

**Ranking:** maior aderência; em empate, maior objetivo, depois maior capital, depois menor CNPJ.

**Fora do ranking:**
- empresa com situação diferente de ATIVA: descartada por situação;
- empresa sem porte, capital (ou com capital R$ 0) ou data de abertura válida: vai para dados incompletos a revisar.

### Código

| Módulo | Conteúdo |
|---|---|
| `radar/modelos.py` | `Empresa`, `AnaliseContextual`, `Avaliacao`, `Resultado`, `ItemScore`, `Situacao`, `Porte`, `Faixa` |
| `radar/regras.py` | Regras puras: `faixa`, `pontos_porte`, `pontos_capital`, `anos_completos`, `pontos_maturidade`, `pontos_cnae`, `analise_valida` |
| `radar/score.py` | `avaliar_empresa`, `gerar_resultado`, `filtrar_por_faixa` |
| `radar/busca.py` | `Filtros`, `buscar` (filtros, comparação tolerante e relaxamento com aviso), `MACRORREGIOES` |
| `radar/dados_prospects.py` | `EMPRESAS_DEMO`: 30 empresas fictícias, cobrindo as 5 macrorregiões, 15 UFs, os 12 segmentos e os 3 portes |
| `radar/__main__.py` | Demonstração no terminal |
| `tests/` | `test_regras.py`, `test_score.py`, `test_busca.py`, `test_dados_prospects.py`, `test_cli.py`, `test_prototipo.py` (protótipo = código) |
| `tests/prototipo/` | Testes em JavaScript (`node --test`) da busca do protótipo e do redesenho (`Redesenho.dc.html`), e o carregador que extrai a lógica do `Main.dc.html` |

## Por que funciona assim (explicação)

- **Regra fixa e IA validada.** A IA explica e resume, mas não decide: o score objetivo é calculado por regra, e a análise da IA só soma depois de validada. Sem análise válida, vale o score parcial (alternativa A), e uma falha da IA nunca promove uma empresa. Ver [`docs/constituicao.md`](docs/constituicao.md) e [`docs/design.md`](docs/design.md), seção 9.1.
- **A busca nunca adapta dados.** Para a demonstração não ficar vazia, os filtros são relaxados com aviso, em vez de "ajustar" UF, CNAE ou porte da empresa ao que foi pedido. CNAE e porte pontuam, então adaptá-los mentiria no score. Ver [`docs/spec.md`](docs/spec.md), seção 2.8.
- **Data de referência obrigatória.** Sem ela, o resultado mudaria a cada dia que passa. Com ela, os mesmos dados dão sempre o mesmo resultado (constituição, princípio 4).
- **Caminho intermediário.** O laboratório implementa só o motor de score, sobre uma lista fixa. A base real da Receita (13 milhões de estabelecimentos ativos, num Parquet local em `data/`, que o Git ignora) serviu para calibrar os exemplos. O código e os testes não dependem dela. Ver [`docs/design.md`](docs/design.md), seções 9.2 e 10.
- **Decisões e correções** feitas durante o desenvolvimento: [`docs/revisao.md`](docs/revisao.md).

### Artefatos

| Etapa | Arquivo |
|---|---|
| Produto (Aula 03) | [`docs/prd.md`](docs/prd.md) |
| Design (Aula 03) | [`docs/design.md`](docs/design.md) |
| Protótipo (Aula 04) | [`docs/prototipo/`](docs/prototipo/README.md) · [Claude Design](https://claude.ai/artifact/GyxnaB1g5XB2qVSNWbwvnV) |
| Teste de clique (Aula 04) | [`docs/teste-de-clique.md`](docs/teste-de-clique.md) |
| Especificação (Aula 07) | [`docs/spec.md`](docs/spec.md) |
| Constituição (Aula 07) | [`docs/constituicao.md`](docs/constituicao.md) |
| Plano (Aula 08) | [`docs/plano.md`](docs/plano.md) e [`docs/tasks.md`](docs/tasks.md) |
| Revisão (Aula 09) | [`docs/revisao.md`](docs/revisao.md) |

### Histórico de commits

Os commits seguem **Conventional Commits** (`tipo(escopo): descrição`, em português), com um commit por tarefa do `tasks.md`. Os 4 primeiros commits da dupla (Aulas 03 e 04) são anteriores à adoção do padrão. Eles foram mantidos como estão, para não reescrever um histórico já publicado.
