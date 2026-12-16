# Design — Radar de Aderência de Prospects com IA

> Documento técnico derivado de [`prd.md`](prd.md). Tudo o que é **requisito** está no PRD. Este documento descreve **como** construir. As escolhas marcadas como *decisão proposta* são técnicas e podem ser revistas sem alterar o PRD.

## 1. Visão geral

Aplicação web interna, com **duas telas**:

1. **Filtros de busca:** o usuário informa região, segmento/CNAE, porte e, se quiser, uma frase sobre a solução ofertada.
2. **Ranking e dossiê:** o sistema entrega as empresas ordenadas por aderência, sem nenhum preenchimento manual.

Entre as duas telas há um **pipeline automático**: buscar → descartar não ativas → enriquecer → pontuar → ordenar.

Princípios:
- **Só dados públicos.** Nenhum campo depende de informação interna do prospect.
- **Explicável.** O Score objetivo (Receita), de 70 pontos, é uma regra fixa e rastreável. O Score contextual (IA), de 30 pontos, sempre vem com tópicos e alertas.
- **Enxuto.** Uma API, um banco e três integrações: a base de busca, a API de CNPJ (BrasilAPI com fallback ReceitaWS) e o provedor de IA. Não há job agendado: o prazo de 30 dias é controlado pela data de consulta guardada no cache.

### 1.1 Objetivos

- Calcular um score de aderência de 0 a 100, **reproduzível** e **explicável** item a item, só com dados públicos.
- Separar a regra objetiva (70 pontos) da análise da IA (30 pontos). Uma falha da IA nunca promove uma empresa.
- Entregar ranking e dossiê sem nenhum preenchimento manual de dados de empresa.

### 1.2 Não objetivos

- Não substituir o CRM nem integrar com ele.
- Não usar métricas internas do prospect (volume de compras, pedidos por mês).
- Não deixar a IA decidir a faixa sozinha nem alterar o score objetivo.
- Não ter login, perfis, tela de administração de pesos nem importação em lote nesta versão.
- Não pontuar pelo QSA.

## 2. Arquitetura

```
┌──────────────────────── Front-end web ─────────────────────────┐
│   Tela 1: Filtros de busca      Tela 2: Ranking + Dossiê        │
└───────────────┬─────────────────────────────▲──────────────────┘
                │ POST /buscas                │ GET /buscas/{id}
┌───────────────▼─────────────────────────────┴──────────────────┐
│                         API (back-end)                         │
│                                                                │
│  1. Busca ─▶ 2. Gatekeeper ─▶ 3. Enriquecimento ─▶ 4. Score    │
│  (candidatos)  (ATIVA?)        (cache 30 dias)     objetivo    │
│                                                      │         │
│                          6. Ranking ◀─ 5. Score contextual (IA)│
│                                          + validador           │
└───────┬──────────────────────┬──────────────────────┬──────────┘
        │                      │                      │
 ┌──────▼───────┐   ┌──────────▼──────────┐   ┌───────▼──────┐   ┌──────────┐
 │ Base de busca│   │ API de CNPJ         │   │ Provedor de  │   │ Banco de │
 │ (em aberto)  │   │ BrasilAPI           │   │ IA (LLM)     │   │ dados    │
 └──────────────┘   │  └▶ fallback        │   └──────────────┘   │ + cache  │
                    │     ReceitaWS       │                      └──────────┘
                    └─────────────────────┘
```

**Decisões propostas**

| Tema | Decisão | Motivo |
|---|---|---|
| Tipo de aplicação | Web, desktop-first | Uso interno, sem login (fora do escopo) |
| Back-end | API REST única (monólito simples) | Escopo pequeno |
| Banco | Relacional (SQLite no protótipo; PostgreSQL em produção) | Buscas, empresas e análises são relacionais; o cache usa as mesmas tabelas |
| Processamento da busca | A busca é criada e processada em segundo plano; a Tela 2 acompanha o progresso | Enriquecer e analisar dezenas de empresas leva tempo e esbarra no limite de requisições |
| Motor de regra | Módulo puro, sem I/O, com as tabelas em um arquivo de constantes | Pesos fixos no código (premissa 3); fácil de testar |
| IA | LLM via API, com saída em JSON estruturado e validada por código | Os 30 pontos e os tópicos precisam ser verificáveis antes de gravar |
| Prazo de 30 dias | Campo `consultado_em` na empresa e `criada_em` na análise | Dispensa job agendado (premissa 7) |

## 3. Componentes

### 3.1 Busca de candidatos: H1, H2

- **Entrada:** região (macrorregião, UF e/ou município), segmento ou CNAE, porte (um ou mais de ME, EPP e Demais) e a frase da solução, que é opcional.
- **Validação:** pelo menos um nível de região, um segmento/CNAE e um porte. A frase tem no máximo 200 caracteres.
- **Conversão de segmento em CNAEs** pela tabela CNAE → segmento do PRD.
- A fonte fica atrás da interface `FonteDeBusca.buscar(filtros) -> lista de CNPJs`. Assim, trocar a fonte não mexe no resto (pergunta em aberto 1). Candidata: os **dados abertos de CNPJ da Receita**, importados periodicamente para uma tabela local e indexados por UF, município, CNAE e porte.
- **Limite de candidatos por busca** (*decisão proposta*: 50), por causa do limite de requisições e do custo de IA (pergunta em aberto 6).

### 3.2 Gatekeeper: H2

- O filtro é `situacao_cadastral == "ATIVA"`, aplicado sobre o valor **normalizado**.
- Nos dados abertos da Receita, a situação vem como código em texto. Na base de busca, o filtro é `situacao_cadastral = '02'`, e a `FonteDeBusca` converte o código: `01` NULA, `02` ATIVA, `03` SUSPENSA, `04` INAPTA, `08` BAIXADA.
- Se a base de busca já tiver a situação, o filtro é aplicado antes do enriquecimento, o que economiza consultas. O enriquecimento **confirma** a situação: uma empresa que deixou de estar ativa é descartada.
- O sistema conta as descartadas e mostra o número na Tela 2.

### 3.3 Enriquecimento: H2, H8, H9

- **Cache:** se a empresa foi consultada há menos de 30 dias, os dados salvos são reaproveitados.
- **Ordem de consulta:** BrasilAPI → ReceitaWS (fallback), com timeout curto (ex.: 5 s) em cada uma.
- **Normalização** das duas respostas num único formato `DadosCadastrais`:

| Campo normalizado | BrasilAPI | ReceitaWS |
|---|---|---|
| razão social | `razao_social` | `nome` |
| situação | `descricao_situacao_cadastral` | `situacao` |
| porte | `porte` | `porte` |
| capital social | `capital_social` | `capital_social` |
| data de abertura | `data_inicio_atividade` | `abertura` |
| CNAE principal | `cnae_fiscal` + `cnae_fiscal_descricao` | `atividade_principal` |
| CNAEs secundários | `cnaes_secundarios` | `atividades_secundarias` |
| QSA | `qsa` | `qsa` |
| município, UF | `municipio`, `uf` | `municipio`, `uf` |

  > Os nomes dos campos devem ser conferidos na documentação de cada API antes da implementação.
- **Ritmo:** fila com controle de taxa por API. A ReceitaWS gratuita aceita poucas consultas por minuto, então ela só é usada no fallback.
- **Falha das duas APIs:** a empresa é marcada `enriquecimento = falhou` e vai para "dados incompletos a revisar", sem score.
- **Campo vazio** (ex.: capital social): o item vale 0 e o campo entra na lista `pendencias`.

### 3.4 Motor de regra (Score objetivo): H3, H5

Uma função pura:

```
calcularScoreObjetivo(dados, hoje) -> { cnae, capacidade, maturidade, total, pendencias }
```

1. **CNAE (0–30):** `max(pontos(segmento do CNAE principal), pontos(melhor segmento entre os secundários) / 2)`. Arredonda para baixo. Fora da tabela vale 0.
2. **Capacidade (0–25):** porte (Demais 15, EPP 8, ME 3) + capital social (≥ R$ 10 mi: 10; ≥ R$ 1 mi: 7; ≥ R$ 100 mil: 4; abaixo disso: 1; vazio: 0 e pendência).
3. **Maturidade (0–15):** anos completos desde a abertura (≥ 10: 15; ≥ 5: 10; ≥ 2: 5; abaixo disso: 0; vazio: 0 e pendência).
4. **Total** de 0 a 70, sempre inteiro.

> Tabelas e faixas ficam em **um único arquivo de constantes**, para que as perguntas em aberto 2 e 3 mudem um lugar só.

### 3.5 Serviço de IA (Score contextual): H4

- **Entrada:** razão social, nome fantasia, CNAEs com descrição, porte, tempo de abertura e a frase da solução (ou a descrição padrão da plataforma S2P). Nenhum dado fora disso; o **QSA não é enviado** (premissa 8 e LGPD).
- **Saída esperada** (JSON):

```json
{
  "pontos": 24,
  "topicos": ["Fabrica artefatos plásticos: compra resinas, embalagens e serviços de forma recorrente", "..."],
  "alertas": ["CNAE secundário de comércio varejista pouco relacionado à atividade principal"],
  "sugestaoAbordagem": "texto curto"
}
```

- **Validador:**

| Regra | Se violada |
|---|---|
| JSON no formato esperado | Resposta descartada: "análise da IA pendente" |
| `pontos` inteiro entre 0 e 30 | Resposta descartada |
| De 1 a 5 itens em `topicos` | Menos de 1: descartada. Mais de 5: corta nos 5 primeiros |
| Até 3 itens em `alertas` | Corta nos 3 primeiros |

- **Estabilidade:** a análise é guardada por (CNPJ, hash da frase) durante 30 dias. Repetir a busca não muda o score contextual.
- **Falha:** o score de aderência fica igual ao score objetivo, com `ia_pendente = true`. A faixa e a posição são calculadas sobre esse valor, no máximo 70 (premissa 13; decisão de 16/12/2026, alternativa A).

### 3.6 Ranking: H5, H6

- **Score de aderência** = objetivo + contextual (0 quando a IA está pendente).
- **Faixa:** 0–49 é baixa, 50–70 é média e 71–100 é alta.
- **Ordem:** aderência decrescente, depois score objetivo e, por fim, capital social.
- **Filtros na tela:** faixa e "dados incompletos a revisar". Empresas sem score aparecem numa seção própria, no fim.

## 4. Modelo de dados

```
busca                                  -- uma por clique em "Buscar" (H9)
  id, criada_em, status (processando | concluida),
  regiao, segmento_cnae, portes, frase_solucao,
  total_candidatos, total_descartadas

empresa                                -- cache dos dados públicos (30 dias)
  cnpj (PK), razao_social, nome_fantasia, municipio, uf, porte,
  situacao_cadastral, capital_social, data_abertura,
  cnae_principal, cnaes_secundarios (lista), qsa (lista),
  fonte (brasilapi | receitaws), enriquecimento (ok | falhou), consultado_em

analise                                -- score por empresa + frase (30 dias)
  id, cnpj → empresa, frase_hash, criada_em,
  pts_cnae, pts_capacidade, pts_maturidade, score_objetivo,
  score_contextual (null = IA pendente), topicos, alertas, sugestao_abordagem,
  score_aderencia, faixa, pendencias (lista)

busca_resultado
  busca_id → busca, cnpj → empresa, analise_id → analise (null = sem score), posicao
```

- `incompleto` é derivado: `enriquecimento = falhou` **ou** `pendencias` não vazia.
- **QSA:** guardado só pelo prazo do cache e exibido só no dossiê (pergunta em aberto 7, LGPD).

## 5. Telas e estados

| Tela | Estados a desenhar | Histórias |
|---|---|---|
| **Tela 1: Filtros de busca** | vazia · campo obrigatório faltando · frase no limite de 200 caracteres · enviando | H1 |
| **Tela 2: Ranking** | processando (barra de progresso: candidatos, enriquecidas, analisadas) · ranking · contador de descartadas (não ATIVA) · selo "análise da IA pendente" · linha "dados incompletos a revisar" · seção "sem score" · nenhuma empresa ativa encontrada · filtros aplicados | H2, H4–H6, H8 |
| **Dossiê** (painel da Tela 2) | dados cadastrais + QSA · fonte (BrasilAPI ou ReceitaWS) e data da consulta · 3 itens do score objetivo · score contextual com tópicos e alertas · total e faixa · pendências · IA pendente | H3, H4, H7, H8 |

**Rótulos obrigatórios:** "Score objetivo (Receita)", "Score contextual (IA)" e "Score de aderência", cada um com sua descrição curta (PRD, *Os scores exibidos*).

## 6. Tratamento de erros

| Situação | Comportamento |
|---|---|
| Campo obrigatório faltando na Tela 1 | Mensagem no campo; a busca não é enviada |
| Base de busca indisponível | Erro na Tela 2 com "Tentar de novo"; nada é gravado |
| BrasilAPI com erro ou timeout | ReceitaWS |
| BrasilAPI e ReceitaWS falham | Empresa em "dados incompletos a revisar", sem score |
| Limite de requisições atingido | A fila espera e continua; o progresso mostra "aguardando limite da API" |
| IA falha ou responde fora do formato | Score objetivo apenas, com o selo "análise da IA pendente" |

## 7. Estratégia de testes

- **Motor de regra (unitários):** os exemplos do PRD viram testes:
  - divisão 22 + Demais + R$ 12 mi + 18 anos → 70;
  - CNAE principal fora da tabela + secundário de Varejo → item CNAE 15;
  - ME + R$ 50 mil + 3 anos + Hotelaria → 24;
  - limites das faixas de capital (R$ 100 mil, 1 mi, 10 mi) e de tempo (2, 5, 10 anos);
  - campos vazios → 0 com pendência.
- **Faixas:** 49, 50, 70 e 71.
- **Validador da IA:** pontos 31, −1 e 12,5; nenhum tópico; JSON malformado; mais de 5 tópicos e mais de 3 alertas, cortados.
- **Enriquecimento (com as APIs simuladas):** BrasilAPI ok; BrasilAPI falha e ReceitaWS ok; as duas falham; normalização dos dois formatos; situação não ATIVA descartada.
- **Cache:** 29 dias reaproveita; 30 dias reconsulta.
- **Ranking:** exemplo de H4 (70 + 24 = 94, alta); empates por score objetivo e por capital social.

## 8. Riscos e dependências

| Risco | Impacto | Mitigação |
|---|---|---|
| Sem base para busca por filtros (pergunta 1) | A Tela 1 não funciona | Interface `FonteDeBusca` isolada; começar com os dados abertos de CNPJ |
| Limite de requisições das APIs públicas | Buscas lentas | Cache de 30 dias, fila com controle de taxa, limite de 50 candidatos, ReceitaWS só no fallback |
| Mudança no formato das APIs públicas | Enriquecimento quebra | Normalização num único ponto e testes com respostas gravadas |
| QSA com dados pessoais (LGPD) | Risco legal | Não enviar à IA, exibir só no dossiê, guardar só pelo prazo do cache |
| Variação nas respostas da IA | Score muda entre buscas | Análise guardada por 30 dias e validador rígido |
| Custo de IA por busca (pergunta 6) | Custo cresce com o volume | Limite de candidatos e reaproveitamento da análise |
| Faixas provisórias (perguntas 2 e 3) | Retrabalho | Constantes centralizadas e testes parametrizados |

## 9. Alternativas consideradas

### 9.1 Score quando a IA falha: parcial (A) × proporcional (B)

| | A: score parcial (escolhida) | B: score proporcional |
|---|---|---|
| Como funciona | Aderência = score objetivo (máximo 70) | Aderência = objetivo × 100 / 70 |
| Empresa com objetivo 70 e IA pendente | 70, faixa média | 100, faixa alta |
| Vantagem | Conservadora: nenhuma empresa sobe sem a análise completa. Uma escala só | Não rebaixa um bom prospect por falha técnica |
| Desvantagem | Uma falha da IA pode rebaixar temporariamente um bom prospect | Promove empresas sem a análise semântica e mistura duas escalas |

As duas foram desenhadas lado a lado no protótipo (`prototipo/AltA-score-parcial.dc.html` e `AltB-score-proporcional.dc.html`). A decisão de 16/12/2026 está na premissa 13 e na pergunta em aberto 4 do PRD. Ela será reavaliada se o teste de clique mostrar bons prospects sendo deixados de lado.

### 9.2 Escopo do laboratório: completo × só o cálculo × caminho intermediário

| Opção | Prós | Contras |
|---|---|---|
| Completo: busca na base da Receita, APIs de CNPJ e IA ao vivo | Mais próximo do produto | Não cabe em duas aulas; testes lentos, instáveis e dependentes de rede e de 7,5 GB de dados |
| Só o cálculo sobre dados fictícios (recomendação do professor) | Rápido e testável | Exemplos sem relação com dados reais |
| **Intermediário (escolhido)** | Motor determinístico testado offline, com uma lista fixa de 15 empresas fictícias calibradas por padrões reais da Receita | A IA não roda de verdade: a análise vem registrada e só a validação (R4) e a pendência (R5) são testadas |

## 10. O que foi implementado no laboratório

Este documento descreve a **versão completa**. No laboratório foi implementado só o motor de score, seguindo a alternativa 9.2: o que entrou, o que ficou fora e a estrutura do código estão em [`spec.md`](spec.md), seção 6, e em [`plano.md`](plano.md). As seções 2 a 6 (API, banco, enriquecimento e telas) continuam como desenho da evolução futura.
