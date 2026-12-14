# Design — Radar de Aderência de Prospects com IA

> Documento técnico derivado de [`prd.md`](prd.md). Tudo o que é **requisito** está no PRD. Este documento descreve **como** construir. As escolhas marcadas como *decisão proposta* são técnicas e podem ser revistas sem alterar o PRD.

## 1. Visão geral

Aplicação web interna, usada pelo time comercial, com três telas: **Prospecção**, **Qualificação** e **Ranking**.

O núcleo é um **motor de regra determinístico**, que calcula o Score base (regra). Em volta dele há três serviços de apoio:

- **Enriquecimento:** consulta de CNPJ na Receita Federal.
- **IA:** justificativa, sugestão de abordagem e Score atual (potencial).
- **Reanálise periódica:** roda a cada 30 dias.

Princípio central: **a IA nunca calcula o score base**. Ela só lê o resultado da regra e propõe um ajuste limitado e justificado, que o sistema valida antes de gravar.

## 2. Arquitetura

```
┌──────────────────────────── Front-end web ────────────────────────────┐
│  Prospecção (H1)      Qualificação (H2–H7)      Ranking/Histórico (H9–H10) │
└───────────────┬───────────────────┬───────────────────────┬───────────┘
                │ HTTP/JSON         │                       │
┌───────────────▼───────────────────▼───────────────────────▼───────────┐
│                               API (back-end)                          │
│  ┌─────────────┐  ┌──────────────────┐  ┌─────────────┐  ┌──────────┐ │
│  │ Prospecção  │  │ Motor de regra   │  │ Serviço IA  │  │ Ranking  │ │
│  │ (busca)     │  │ (score base)     │  │ (+validador)│  │ /filtros │ │
│  └──────┬──────┘  └────────┬─────────┘  └──────┬──────┘  └────┬─────┘ │
│         │         ┌────────▼─────────┐         │              │       │
│         │         │ Enriquecimento   │         │              │       │
│         │         │ (CNPJ)           │         │              │       │
│         │         └────────┬─────────┘         │              │       │
└─────────┼──────────────────┼───────────────────┼──────────────┼───────┘
          │                  │                   │              │
   ┌──────▼──────┐   ┌───────▼───────┐   ┌───────▼──────┐  ┌────▼─────┐
   │ Base de     │   │ API pública   │   │ Provedor de  │  │ Banco de │
   │ prospecção  │   │ CNPJ (Receita)│   │ IA (LLM)     │  │ dados    │
   │ (em aberto) │   └───────────────┘   └──────────────┘  └────▲─────┘
   └─────────────┘                                              │
                         Agendador (job diário) ─ reanálise 30 dias
```

**Decisões propostas**

| Tema | Decisão | Motivo |
|---|---|---|
| Tipo de aplicação | Web, desktop-first | Uso interno pelo time comercial, sem login (fora do escopo) |
| Back-end | API REST única (monólito simples) | Escopo pequeno; não justifica serviços separados |
| Banco | Relacional (SQLite em protótipo; PostgreSQL em produção) | Histórico, filtros e ordenação são consultas relacionais simples |
| Motor de regra | Módulo puro, sem I/O, com tabelas de pontos em constantes | Pesos fixos no código (premissa 3); fácil de testar |
| IA | LLM via API, com saída em JSON estruturado | A saída precisa ser validada por código antes de ser gravada |
| Reanálise | Job diário que seleciona as empresas com última análise há 30 dias ou mais | Distribui a carga e cumpre a periodicidade |

## 3. Componentes

### 3.1 Motor de regra (score base): H3, H4, H5, H6

Uma função pura, sem efeitos colaterais:

```
calcularScoreBase(entrada) -> ResultadoRegra
```

O cálculo segue esta ordem:

1. **Eliminatórios** (H6), na ordem: CNPJ inválido, depois situação cadastral inativa, depois volume menor que o piso (> 0 e < R$ 50 mil). Se algum se aplicar, o resultado é `score = 0`, `aderencia = baixa` e `eliminatorio = <motivo>`.
2. **Volume efetivo:** usa o valor em R$, se ele for maior que zero; senão, a faixa informada; senão, o dado fica ausente.
3. **Pontos por critério:** usa as tabelas do PRD (segmento, volume e pedidos/mês). "Não sei", zero, valor negativo ou valor vazio contam como dado ausente.
4. **Sem nenhum critério válido:** `score = null` e `incompleto = true` (premissa 7).
5. **Média** dos critérios válidos.
6. **Redução** de `10 × nº de critérios ausentes` (provisório; pergunta em aberto 1).
7. **Arredondamento** com meio para cima, limitado entre 0 e 100.
8. **Faixa:** 0–49 é baixa, 50–70 é média e 71–100 é alta.

O resultado traz `pontosPorCriterio`, `criteriosAusentes`, `eliminatorio`, `score` e `aderencia`. O componente 3.4 usa esses campos para montar a justificativa de fallback.

> As tabelas de pontos, o piso, a redução e as faixas ficam em **um único arquivo de constantes**. Assim, quando as perguntas em aberto 1–3 forem respondidas, a mudança acontece num lugar só.

### 3.2 Enriquecimento por CNPJ: H2

- **Validação local** do dígito verificador antes de qualquer chamada externa. CNPJ inválido é eliminatório e dispensa a consulta.
- **Consulta à API pública**, que retorna razão social, UF/município, CNAE, porte e situação cadastral.
- **Timeout curto** (ex.: 5 s) e 1 nova tentativa. Se falhar de novo, a resposta é `enriquecimento = falhou`: a tela libera o preenchimento manual e a empresa é marcada como **dados incompletos a revisar** (premissa 10).
- **Cache por CNPJ** (ex.: 24 h) para não repetir consultas durante a qualificação.

### 3.3 Prospecção ativa: H1

- Recebe os filtros porte, região (país, macrorregião, UF, município) e segmento.
- Exclui as empresas que já têm avaliação.
- **Dependência em aberto (pergunta 4):** a API de CNPJ não aceita busca por filtro. O desenho isola a fonte atrás de uma interface `FonteDeProspeccao.buscar(filtros)`, para trocar a implementação sem mexer no resto. Candidata: a base de **dados abertos de CNPJ da Receita**, importada para o banco, com uma tabela de **mapeamento CNAE → segmento**.

### 3.4 Serviço de IA: H7, H8

**Entrada:** dados da empresa e o `ResultadoRegra`. A IA não recebe dados de fora da aplicação (premissa 14).

**Saída esperada**, em JSON:

```json
{
  "justificativa": "texto",
  "sugestaoAbordagem": "texto",
  "ajuste": { "pontos": 8, "motivo": "texto" }
}
```

O campo `ajuste` só é usado na reanálise periódica; na primeira qualificação é ignorado.

**Validador**, em código, aplicado antes de gravar:

| Regra | Ação se violada |
|---|---|
| JSON válido no formato esperado | Usa o fallback da regra |
| `ajuste.pontos` entre −15 e +15 | Ajuste descartado |
| `ajuste.motivo` preenchido | Ajuste descartado (premissa 15) |
| Empresa eliminada | Ajuste descartado (premissa 16) |
| Score base mais ajuste fora de 0–100 | Resultado limitado a 0–100 |

**Fallback** (H7): se a IA falhar ou passar do tempo limite, o sistema mostra a justificativa montada a partir do `ResultadoRegra` e o aviso "análise da IA indisponível".

### 3.5 Reanálise periódica: H8

O job roda todo dia. Para cada empresa cuja última análise tem 30 dias ou mais:

1. Reconsulta o CNPJ (enriquecimento).
2. **Recalcula o score base pela regra.** Se o eliminatório deixou de valer (ex.: CNPJ reativado), a empresa volta a ser pontuada.
3. Se a empresa não estiver eliminada, chama a IA e valida o ajuste.
4. Grava uma **nova avaliação** no histórico (origem `reanalise`).

### 3.6 Ranking e filtros: H9, H10

- **Score de ordenação:** `scoreAtual ?? scoreBase` (premissa 17).
- **Ordem:** score decrescente; empate pelo maior volume anual; depois, a avaliação mais recente.
- O ranking considera **apenas a avaliação mais recente** de cada empresa. O histórico completo fica na tela da empresa.
- **Filtros:** região, segmento, porte, faixa de aderência e categoria **"dados incompletos a revisar"**.

## 4. Modelo de dados

```
empresa
  id, cnpj (único), razao_social, uf, municipio, macrorregiao, pais,
  cnae, porte, situacao_cadastral,
  enriquecimento_status (ok | falhou | manual), atualizado_em

avaliacao                         -- uma linha por cálculo (histórico, H10)
  id, empresa_id → empresa.id, criada_em, origem (manual | reanalise),
  segmento, segmento_outro_texto,          -- texto não é reaproveitado (premissa 8)
  volume_anual_valor, volume_faixa, pedidos_mes,
  pontos_segmento, pontos_volume, pontos_pedidos,   -- null = ausente
  criterios_ausentes (lista), eliminatorio (null | motivo),
  score_base (0–100 | null), aderencia_base,
  ajuste_ia_pontos (null | -15..15), ajuste_ia_motivo,
  score_atual (null | 0–100), aderencia_atual,
  justificativa, sugestao_abordagem, justificativa_origem (ia | regra),
  incompleto (bool)                        -- "dados incompletos a revisar"
```

- `incompleto = true` quando há critério ausente **ou** quando `enriquecimento_status` é `falhou` ou `manual`.
- Índices: `empresa.cnpj`; `avaliacao(empresa_id, criada_em desc)`; filtros por `uf`, `porte` e `segmento`.

## 5. Telas e estados

| Tela | Estados a desenhar | Histórias |
|---|---|---|
| **Prospecção** | filtros vazios · carregando · lista de resultados · nenhum resultado ("Nenhuma empresa encontrada…") · erro da fonte | H1 |
| **Qualificação** | formulário vazio · CNPJ inválido · enriquecendo · enriquecido · falha no enriquecimento (preenchimento manual) · campo "Outro" com texto · resultado | H2, H3 |
| **Resultado** | aderência alta / média / baixa · eliminado (motivo) · dados incompletos a revisar (lista do que falta) · sem score (nenhum critério válido) · IA indisponível (justificativa da regra) | H4–H7 |
| **Bloco de scores** | Score base (regra) · Ajuste da IA: ±X · Score atual (potencial) · "—" sem ajuste da IA · mudança de faixa destacada | H8 |
| **Ranking** | lista ordenada · filtros aplicados · lista vazia · visão "dados incompletos a revisar" | H9 |
| **Histórico da empresa** | lista de avaliações da mais recente para a mais antiga, com a origem (manual / reanálise) | H10 |

**Nomenclatura obrigatória na interface:** os rótulos "Score base (regra)" e "Score atual (potencial)", cada um sempre acompanhado da sua descrição curta (PRD, seção *Os dois scores exibidos*). Isso evita que os dois valores sejam confundidos.

## 6. Tratamento de erros

| Situação | Comportamento |
|---|---|
| CNPJ inválido | Eliminatório; sem consulta externa |
| API de CNPJ fora do ar ou lenta | Nova tentativa, depois preenchimento manual e marcação "dados incompletos a revisar" |
| IA fora do ar, lenta ou com resposta inválida | Justificativa da regra e aviso; score base inalterado |
| Ajuste da IA fora das regras | Ajuste descartado; mantém o Score atual anterior (ou "—") |
| Falha no job de reanálise | Empresa reprocessada no próximo ciclo diário; erro registrado em log |
| Fonte de prospecção indisponível | Estado de erro na tela de Prospecção; a qualificação manual por CNPJ continua funcionando |

## 7. Estratégia de testes

- **Motor de regra (unitários):** cada critério de aceite numérico do PRD vira um teste:
  - 100/50/75 → 75, alta;
  - "Não sei" + 50 + 75 → 53, média;
  - limites 49/50/70/71;
  - 70,5 → 71;
  - os 3 eliminatórios;
  - nenhum critério válido → sem score;
  - valor em R$ prevalecendo sobre a faixa.
- **Validador da IA:** ajuste de ±16, motivo vazio, empresa eliminada e JSON malformado, todos rejeitados.
- **Integração:** enriquecimento com sucesso, falha e timeout; IA indisponível levando ao fallback.
- **Ranking:** ordenação com empates, combinação de filtros e uso de `scoreAtual ?? scoreBase`.
- **Job de reanálise:** relógio simulado (29 e 30 dias); CNPJ reativado removendo o eliminatório.

## 8. Riscos e dependências

| Risco | Impacto | Mitigação |
|---|---|---|
| Sem fonte de dados para a prospecção ativa (pergunta 4) | H1 não pode ser entregue | Interface `FonteDeProspeccao` isolada; começar com os dados abertos de CNPJ |
| Limite de requisições da API pública de CNPJ | Lentidão e falhas no enriquecimento | Cache, nova tentativa e preenchimento manual |
| Custo da reanálise a cada 30 dias (pergunta 9) | Custo de IA cresce com a base | Processar em lotes diários; enviar à IA só o necessário |
| Ajuste da IA tornar o resultado imprevisível | Perda de confiança do comercial | Teto de ±15, justificativa obrigatória e score base sempre visível |
| Valores provisórios (perguntas 1–3) | Retrabalho | Constantes centralizadas e testes parametrizados |
| Sem dados de conversão (CRM fora do escopo) | Não dá para medir se a IA acerta | Registrado como pergunta em aberto 6 |
