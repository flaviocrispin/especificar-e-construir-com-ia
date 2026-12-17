# Plano técnico — TraceBot, o Assistente de regras

| Campo   | Valor                                                                 |
| :------ | :-------------------------------------------------------------------- |
| Produto | AuditTrace                                                            |
| Feature | TraceBot — Assistente de regras                                       |
| Data    | 2026-12-16 · revisado no mesmo dia para o painel flutuante (§5) · 2026-12-17: RAG com Gemini (§6) |
| Autores | Bruna e Huann                                                         |
| Origem  | [`spec.md`](./spec.md) · [`design.md`](./design.md) · [`prd.md`](./prd.md) · [`constituicao.md`](./constituicao.md) |

Os critérios de aceite são citados pelo identificador da [`spec.md`](./spec.md) (ex.: CA6.5) e não são repetidos aqui.

---

## 1. Direção técnica

### 1.1 Visão geral

A feature `agent` entra nas duas pontas do monorepo e segue o fluxo **React → Express → dados**. Ela não importa nenhuma outra feature de negócio, nem o cliente Supabase, e é composta apenas em `app.js` (backend) e no `SharedLayout.jsx` (frontend, que monta o botão flutuante).

```mermaid
flowchart LR
    UI["AgentLauncher + AgentPanel<br/>(React + Zustand)"] -->|"POST /api/agent/messages"| CTRL["agentController"]
    UI -->|"GET /api/agent/quota"| CTRL
    CTRL --> LIM["limiter<br/>semana, IP e global"]
    CTRL --> ACT{"Pedido de ação?"}
    ACT -->|"sim"| REF["Recusa fixa<br/>(sem LLM)"]
    ACT -->|"não"| RET["retriever<br/>BM25 em memória"]
    KB[("knowledge/*.md<br/>carregado no boot")] --> RET
    RET -->|"nenhum trecho"| OOS["Recusa padrão<br/>(sem LLM)"]
    RET -->|"até 5 trechos"| LLM["llmAdapter.generate<br/>(sem tools, timeout 50 s)"]
    LLM --> VAL["responseValidator"]
    VAL --> RESP["Resposta com fontes<br/>ou recusa padrão"]
```

> **Revisão de 2026-12-17.** Este diagrama descreve a versão com adaptador `fake` e busca só BM25. A versão com RAG real (busca híbrida BM25 + vetores, Gemini e modo básico) está na §6, que prevalece sobre as §1.1, §1.2 (`retriever.js` e `llmAdapter.js`), §1.6 e §1.7 onde houver diferença.

### 1.2 Backend — `src/backend/src/features/agent/`

| Módulo | Responsabilidade |
| :--- | :--- |
| `knowledge/*.md` | Base de conhecimento: `R01.md`–`R04.md` e `iso-27001-referencias.md`. Frontmatter `id`, `title`, `kind` (`rule` \| `reference` \| `faq`), `refs` e `route`; corpo dividido em seções `##`. |
| `knowledgeBase.js` | `loadKnowledgeBase()` lê os arquivos no boot, valida o frontmatter (campo desconhecido, duplicado, vazio ou ausente; `kind` e `route` inválidos) e quebra cada documento em trechos por seção. Arquivo inválido, seção vazia ou base vazia derrubam a inicialização. |
| `retriever.js` | `retrieveKnowledge(knowledge, query, { limit = 5, minScore = 0 })`: BM25 (`k1 = 1.2`, `b = 0.75`) sobre `id`, `title`, `refs` e texto, com normalização sem acentos em `pt-BR`. |
| `limiter.js` | `createAgentLimiter({ env, now })` com três camadas em memória: `AGENT_WEEKLY_LIMIT` perguntas (padrão 150) por código do navegador numa janela de 7 dias que começa no primeiro `commit()` (até 16/12: 30 por sessão), `getQuota(clientId)` para leitura sem débito, `AGENT_IP_LIMIT_PER_HOUR` (padrão 60, janela de 1 h) e `AGENT_GLOBAL_DAILY_LIMIT` (padrão 500 chamadas ao LLM, zerando à meia-noite UTC). Usa **reserva** (`reserveRequest`) com `commit()` em caso de sucesso e `release()` em caso de falha. |
| `llmAdapter.js` | Porta `generate({ system, messages, signal }) → { text, usage }`. `getLlmProviderName` usa `fake` no modo `--demo` sem `LLM_API_KEY`; fora disso lê `LLM_PROVIDER`. A implementação `fake` é determinística e monta a resposta a partir dos trechos recebidos. Provedor não configurado gera `LlmAdapterConfigurationError`. |
| `responseValidator.js` | `validateGeneratedResponse({ text, retrievedChunks })`: exige JSON com só `answer`, `sourceIds`, `coverage` e `suggestedRoute`; `sourceIds` precisa ser subconjunto dos trechos enviados; `full`/`partial` sem fonte válida vira `DEFAULT_REFUSAL`; `suggestedRoute` precisa estar em `AGENT_ALLOWED_ROUTES`; `title`, `route` e `excerpt` das fontes vêm da base. |
| `agentController.js` | Orquestra o fluxo da §1.4, aplica timeout no LLM e registra o log estruturado. |
| `agentRoutes.js` | `createAgentRoutes({ env, demo, knowledge, limiter, llmAdapter, timeoutMs, logger, now })`, com todas as dependências injetáveis para teste. |
| `index.js` | Única interface pública, com JSDoc de `AgentMessageRequest` e `AgentMessageResponse`. |

### 1.3 Contrato da API

**`POST /api/agent/messages`**

- Cabeçalho obrigatório: `X-Agent-Client` (UUID gerado pelo navegador e guardado em `localStorage`, até 128 caracteres). Substitui o `X-Agent-Session` da versão em página.
- Corpo: `{ conversationId: string, question: string (1–500), history: { role: 'user' | 'assistant', content: string }[] }`.
- Sucesso `200`: `{ data: { answer, sources: [{ id, title, route, excerpt }], coverage: 'full' | 'partial' | 'none', remaining, resetsAt, suggestedRoute? } }`. `resetsAt` é ISO 8601.

| Status | `code` | Quando |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Cabeçalho ausente, `conversationId` vazio, pergunta vazia ou acima de 500 caracteres, `history` malformado |
| `413` | `PAYLOAD_TOO_LARGE` | Corpo acima do limite do Express |
| `429` | `AGENT_WEEKLY_LIMIT` · `AGENT_IP_LIMIT` · `AGENT_GLOBAL_LIMIT` | Cota semanal (com `details.resetsAt`), do IP ou teto diário atingidos |
| `502` | `AGENT_PROVIDER_ERROR` | Falha do provedor de LLM |
| `503` | `AGENT_PROVIDER_UNAVAILABLE` | Provedor não configurado fora do modo demo |
| `504` | `AGENT_TIMEOUT` | LLM não respondeu em 50 s |

**`GET /api/agent/health`** → `{ data: { provider, documentCount, globalLimitReached } }`.

**`GET /api/agent/quota`** (cabeçalho `X-Agent-Client`) → `{ data: { limit, remaining, resetsAt } }`, com `resetsAt: null` antes da primeira pergunta da janela. Não chama o LLM nem debita. Cabeçalho ausente → `400 VALIDATION_ERROR`.

### 1.4 Fluxo de uma pergunta

1. **Validação** do cabeçalho e do corpo; `history` é cortado nas últimas 20 mensagens (10 trocas). → CA6.7
2. **Reserva de cota** no `limiter` (semana do navegador e IP). → CA6.4, CA6.8, CA6.9
3. **Pedido de ação** (verbos como aprove, apague, exclua, altere, também em formas como "pode aprovar") é detectado antes da busca e recebe a recusa fixa "Não posso executar ações nem alterar dados do AuditTrace…", com `suggestedRoute` para `/compras` ou `/politicas-e-padroes`. O LLM não é chamado. → CA8.1
4. **Busca**: consulta = última pergunta do usuário no histórico + pergunta atual. Sem trechos acima do corte, devolve `DEFAULT_REFUSAL` sem chamar o LLM; se a pergunta citar compra/pedido com status, número ou `#id`, sugere `/compras`. → CA2.1, CA3.1, CA3.2, CA3.4
5. **Teto global**: `recordLlmCall()` antes de cada chamada ao modelo. → CA6.8
6. **Geração**: system prompt fixo em português, que marca os trechos (serializados em JSON) como dados e não como instruções e exige resposta em JSON. `messages` = histórico + pergunta. **Nenhuma tool** é enviada. Timeout por `AbortController` em 50 s. → CA8.2
7. **Validação da resposta** (§1.2, `responseValidator`). → CA1.2, CA1.3, CA3.3, CA8.4
8. **Débito**: `commit()` em toda resposta `200`, inclusive recusas; `release()` em qualquer erro. → CA6.5, CA6.6
9. **Log** em JSON, uma linha por requisição, com `requestId`, hash SHA-256 truncado do código do navegador, latência total e do LLM, tokens, `coverage`, `sourceIds` e desfecho (`ok`, `out_of_scope`, `rejected_no_source`, `timeout`, `limit`, `provider_error`). Sem o texto da pergunta ou da resposta. → CA9.2

### 1.5 Frontend — `src/frontend/src/features/agent/`

| Módulo | Responsabilidade |
| :--- | :--- |
| `contracts.js` | Tipos JSDoc do contrato, `AGENT_API_PATHS`, `AGENT_SESSION_HEADER` e `AGENT_ALLOWED_ROUTES` (espelho da lista do backend). |
| `services/agentApi.js` | `sendAgentMessage`, `getAgentQuota` e `getAgentHealth` sobre o `apiClient` compartilhado, com timeout de 60 s no cliente, `signal` para cancelamento e o cabeçalho `X-Agent-Client`. |
| `services/agentClientId.js` | `getAgentClientId(storage = localStorage)`: lê ou cria o UUID anônimo do navegador. Não é apagado por identidade nem por "Reiniciar sessão". → CA6.10, CA9.3 |
| `storeFactory.js` / `agentStore.js` | Store Zustand com `persist` em `sessionStorage`: **uma** conversa (`id`, mensagens, contagem), `remaining` e `resetsAt`, e estado de interface não persistido (`isOpen`, `activity`: `idle` \| `loading` \| `unread`). `resetSession()` apaga a conversa e gera novo `id`. Assina `identityStore` e limpa a conversa ao trocar a identidade ou sair. → CA5.\* |
| `quotaPresentation.js` | Funções puras que formatam o contador ("138 de 150 perguntas restantes nesta semana · renova em 5 dias"), o aviso de limite e o destaque com 15 ou menos. → CA6.3, CA6.4, CA6.11 |
| `components/AgentLauncher.jsx` | Botão flutuante com a Trace, montado no `SharedLayout`. Carrega `AgentPanel` com `React.lazy` no primeiro clique e depois só alterna a visibilidade. Mostra indicador de carregamento ou de resposta nova quando minimizado. → CA10.1, CA10.7, CA10.9 |
| `components/AgentPanel.jsx` | Substitui `pages/AgentPage.jsx`. Painel não modal (`role="dialog"`, `aria-modal="false"`) com cabeçalho "TraceBot · Assistente de regras", avatar da Trace, "Minimizar" e "Reiniciar sessão" com confirmação; lista de mensagens com altura fixa e rolagem própria; campo com `maxLength = 500`, contadores e aviso de dados pessoais; skeleton, erro com "Tentar novamente"; aquecimento da API e leitura da cota na primeira abertura; Esc minimiza; tela cheia até 640 px. → CA5.4, CA5.5, CA6.1–CA6.4, CA7.\*, CA9.1, CA10.2–CA10.8 |
| `components/AgentMessage.jsx` | Renderiza `answer` com `react-markdown` sem `rehype-raw`, com links restritos a `AGENT_ALLOWED_ROUTES`; aviso "Parte da pergunta está fora da base." para `partial`; seção **Fontes** em `<details>` (primeira aberta na resposta mais recente) a partir de `sources[]`; recusa com sugestões clicáveis e link para `suggestedRoute`. → CA1.2, CA3.1–CA3.3, CA8.3, CA8.4 |

O contador de perguntas exibido vem sempre do `remaining` e do `resetsAt` devolvidos pelo servidor. Saem `pages/AgentPage.jsx`, a rota `/agent` em `App.jsx` e o item em `navigation.js` (CA10.10).

### 1.6 Configuração

> **Substituída em 2026-12-17 pela §6.8.** `LLM_API_KEY` saiu e deu lugar a `GEMINI_API_KEY`, `GEMINI_MODEL` e às variáveis da busca; sem chave, o provedor é `basic`, e não `fake`. A tabela abaixo fica como registro da versão anterior; os três limites continuam valendo.

| Variável | Onde | Padrão | Uso |
| :--- | :--- | :--- | :--- |
| `LLM_PROVIDER` | backend | `fake` (`.env.example`) | Implementação do adaptador |
| `LLM_API_KEY` | backend | vazio | Chave do provedor; nunca com prefixo `VITE_` |
| `AGENT_WEEKLY_LIMIT` | backend | `150` | Cota semanal por navegador |
| `AGENT_IP_LIMIT_PER_HOUR` | backend | `60` | Cota por IP |
| `AGENT_GLOBAL_DAILY_LIMIT` | backend | `500` | Teto diário de chamadas ao LLM |

Valores inválidos (não inteiros ou menores que 1) falham na criação do `limiter`.

### 1.7 Dependências

> **Revisão de 2026-12-17 (§6.8):** continua sem dependência npm nova. O Gemini é o único serviço externo, chamado por código próprio (`geminiClient.js`), e a busca vetorial também é código próprio.

Nenhuma dependência nova no backend. No frontend, `react-markdown` já era dependência do projeto antes do Assistente (princípio 5 da [constituição](./constituicao.md)). O BM25 é implementado em código próprio (menos de 100 linhas), sem biblioteca de busca.

---

## 2. Ordem de execução

> **Revisão de 2026-12-17:** as etapas 1 a 14 descrevem a construção com o adaptador `fake`. As etapas 15 a 20 (RAG com Gemini) estão na §6.10; nelas, o `fake` vira o modo básico.

| # | Etapa | Entregáveis | CA |
| :- | :--- | :--- | :--- |
| 1 | Base de conhecimento | `knowledge/*.md` com R01–R04 e referências ISO; `knowledgeBase.js` com validação de frontmatter e divisão em trechos | CA1.1 |
| 2 | Recuperação | `retriever.js` (BM25) e testes de ranqueamento e corte | CA2.1, CA3.4 |
| 3 | Limites | `limiter.js` com reserva/commit/release e as três camadas | CA6.4–CA6.8 |
| 4 | Adaptador de LLM | Porta `generate`, implementação `fake`, seleção por `LLM_PROVIDER` / modo demo | CA8.2 |
| 5 | Validador | `responseValidator.js` com subconjunto de fontes, rotas permitidas e recusa padrão | CA1.2, CA1.3, CA3.3, CA8.4 |
| 6 | Controller e rotas | `agentController.js`, `agentRoutes.js`, `index.js`; montagem em `/api/agent` no `app.js`; códigos de erro; log estruturado; `/health` | CA3.1, CA3.2, CA6.7, CA8.1, CA9.2 |
| 7 | Avaliação | `evaluation.test.js` com 30 casos (regras, acompanhamento, H3, H8) contra as rotas reais e o adaptador `fake` | H1, H3, H8 |
| 8 | Camada de dados do frontend | `contracts.js`, `services/agentApi.js`, `storeFactory.js` / `agentStore.js` com `sessionStorage` e limpeza por identidade | CA2.2, CA5.\* |
| 9 | Tela | `AgentPage.jsx`, `AgentMessage.jsx`, rota em `App.jsx`, item em `navigation.js`, aquecimento da API | H4, H6, H7, CA3.1–CA3.3, CA8.3, CA9.1 |
| 10 | Rastreabilidade e revisão | [`agent-acceptance-traceability.md`](./agent-acceptance-traceability.md), roteiro manual e revisão arquitetural de somente leitura | Todos |
| 11 | Cota semanal no backend | `limiter.js` com janela de 7 dias e `getQuota`; cabeçalho `X-Agent-Client`; `resetsAt` nas respostas; `429 AGENT_WEEKLY_LIMIT`; `GET /api/agent/quota` | CA6.3, CA6.4, CA6.7, CA6.9, CA6.10 |
| 12 | Dados do frontend para o painel | `agentClientId.js`, `agentApi.js` com `X-Agent-Client` e `getAgentQuota`, store com conversa única, `resetSession` e estado de interface, `quotaPresentation.js` | CA5.\*, CA6.3, CA6.4, CA6.11, CA9.3 |
| 13 | Painel flutuante | `AgentLauncher.jsx`, `AgentPanel.jsx`, montagem no `SharedLayout`, remoção da rota, do item de menu e de `AgentPage.jsx` | CA7.5, H10 |
| 14 | Rastreabilidade e revisão da mudança | Tabela atualizada, roteiro manual do painel, entradas em `revisao.md` | Todos os CA alterados |

As etapas 1 a 7 (backend) não dependem do frontend; as etapas 8 e 9 dependem apenas do contrato da §1.3. As etapas 11 a 14 são a revisão de 16/12 (§5): a 12 depende do contrato da 11, e a 13 depende da 12.

---

## 3. Verificação

### 3.1 Testes automatizados

Todos rodam com `node:test`, sem rede, usando o adaptador `fake` e dependências injetadas (`now`, `logger`, `timeoutMs`).

> **Revisão de 2026-12-17 (§6.11):** o `fake` virou o modo básico (`basicAnswerer.js`). O Gemini é simulado com respostas gravadas e um `fetch` falso, e os testes de rota recebem um `fetch` que falha se for chamado. Continua não havendo rede nos testes.

| Arquivo | Cobertura |
| :--- | :--- |
| `backend/.../agent/agent.test.js` | Carga da base; frontmatter inválido, `id` duplicado e seções ausentes; ranqueamento BM25, `limit` e `minScore` |
| `backend/.../agent/limiter.test.js` | Cota semanal por código do navegador (padrão 150, janela de 7 dias a partir da primeira pergunta, renovação e `getQuota` sem débito), cotas por IP e global; reserva, commit, release; virada do dia UTC do teto global |
| `backend/.../agent/llm.test.js` | Adaptador `fake`, seleção de provedor, validador (cobertura parcial, fonte inventada, rota não permitida, norma ausente) |
| `backend/.../agent/agentRoutes.test.js` | Contrato HTTP completo: sucesso, cada código de erro, recusas sem chamar o LLM, ausência de `tools`, injeção, timeout e erro sem débito de cota |
| `backend/.../agent/evaluation.test.js` | 30 perguntas com fonte e `coverage` esperados |
| `frontend/test/agent.test.js` | Conversa única e "Reiniciar sessão", código do navegador que sobrevive à identidade e ao reinício, limpeza ao trocar identidade, cota e renovação vindas do servidor, formatação do contador, cabeçalho e textos do painel, botão sem requisições antes do clique, `/agent` sem rota nem item de menu, sanitização de HTML/scripts/links |
| `frontend/test/agentPanel.browser.test.js` | No navegador real (`AUDITTRACE_BROWSER_BIN`): página utilizável com o painel aberto, painel aberto ao trocar de tela, Minimizar e Esc com foco de volta ao botão, **roda do mouse rolando as mensagens**, nenhuma requisição ao assistente antes do primeiro clique, tela cheia em 640 px |

Comandos, na raiz de `auditTrace/`: `npm run test:backend`, `node --test src/frontend/test/agent.test.js`, `npm run lint` e `npm run format:check`. Todos precisam passar. O teste de navegador roda com `AUDITTRACE_BROWSER_BIN` apontando para o Chrome; sem a variável ele é pulado, e o roteiro manual cobre os mesmos passos.

### 3.2 Verificação manual

O roteiro de [`agent-acceptance-traceability.md`](./agent-acceptance-traceability.md) cobre os estados visuais com `npm run dev:demo` (backend) e `npm run dev` (frontend): navegação e fechamento de aba (CA5.1, CA5.2), contadores e bloqueios (CA6.1–CA6.4), skeleton, timeout, erro e nova tentativa (CA7.1–CA7.4).

### 3.3 Revisão arquitetural (somente leitura)

Na revisão de código, confirmar que os módulos de produção de `features/agent/` não importam `@supabase/supabase-js`, nem repositórios ou serviços de outras features, e que o adaptador recebe apenas `system`, `messages` e `signal` (princípio 2).

---

## 4. Riscos e mitigações

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| Busca lexical não reconhece sinônimos ou paráfrases | Perguntas válidas recebem recusa | Consulta inclui a pergunta anterior; títulos e `refs` entram no índice; desfecho `out_of_scope` no log sinaliza lacunas; `Retriever` trocável por busca semântica no futuro |
| Modelo inventa conteúdo ou cita fonte inexistente | Resposta sem fundamento | Validador no servidor aceita só fontes enviadas ao modelo e troca o resto pela recusa padrão (princípio 1); rótulos vêm da base |
| Prompt injection | Texto manipulado | Sem tools, sem banco e sem acesso a outras features: o pior caso é texto ruim, filtrado pelo validador (princípio 2) |
| Código do navegador gerado pelo cliente permite burlar a cota semanal (limpando o `localStorage`) | Custo de LLM | Cota por IP e teto global diário, ambos no servidor |
| Contadores em memória zeram ao reiniciar o processo | A cota semanal recomeça antes dos 7 dias (o Render gratuito reinicia ao "acordar") | Aceito no ambiente acadêmico, que não tem custo de infraestrutura, e registrado em `revisao.md`; o teto global limita o pior caso; numa proposta comercial, a cota iria para um banco com usuário autenticado |
| Cold start do Render (até ~75 s) | Primeira pergunta excede o timeout | Aquecimento via `apiReadiness` na primeira abertura do painel; falha não desconta cota e "Tentar novamente" reenvia |
| Botão flutuante pesar em todas as telas | Telas mais lentas | Botão sem `agentApi` nem painel; o painel é carregado com `React.lazy` só no primeiro clique (CA10.9, verificado no teste de navegador) |
| Painel cobrir conteúdo das telas | Botões ou dados escondidos | Painel recolhível a qualquer momento (Minimizar, Esc) e botão no canto inferior direito |
| Detecção de pedido de ação por palavras-chave | Falso positivo recusa uma pergunta legítima | Lista restrita a verbos imperativos e construções "pode/quero que + verbo"; coberta por casos de avaliação |
| Vazamento de dados pessoais ao provedor | Privacidade | Aviso na tela; `actorId` não é enviado; logs sem texto; provedor real só com não uso para treinamento (princípio 3). **Com o Gemini na camada gratuita, esta condição não é atendida: ver §6.9, decisão D-RAG-1** |
| Base editada com frontmatter inválido | Feature quebrada em produção | Validação no boot derruba a inicialização, e a falha aparece no CI antes do deploy |

Os riscos específicos do RAG estão na §6.9.

---

## 5. Revisão de 2026-12-16 — TraceBot flutuante

A spec passou da página `/agent` para o painel flutuante TraceBot, com uma conversa por sessão e cota de 150 perguntas a cada 7 dias (spec §5). Mudaram neste plano: a direção (§1.1), o `limiter` (§1.2), o contrato com `X-Agent-Client`, `resetsAt`, `AGENT_WEEKLY_LIMIT` e `GET /api/agent/quota` (§1.3), os módulos do frontend (§1.5), a configuração (§1.6), as etapas 11 a 14 (§2), os testes (§3.1) e os riscos (§4). As decisões e alternativas estão em [`design.md`](./design.md) §4.6.

---

## 6. Revisão de 2026-12-17 — RAG real com Gemini

O adaptador `fake` monta a resposta copiando o trecho recuperado, e a busca BM25 só encontra o que tem as mesmas palavras da pergunta. Esta revisão troca os dois por um RAG real: embeddings `gemini-embedding-001`, índice vetorial persistido em disco, busca híbrida e geração com um modelo Gemini do Google AI Studio. O que **não muda**: contrato de cota, validação de pedido de ação, `responseValidator`, rótulos das fontes vindos da base, ausência de tools e o frontend, exceto dois textos (§6.7). Critérios novos: spec H11 e CA9.4.

### 6.1 Stack atual que condiciona a solução

| Fato do código | Consequência para o RAG |
| :--- | :--- |
| Backend Node `^24.19.0`, ESM, Express 5, só duas dependências (`express`, `@supabase/supabase-js`) | `fetch` global e `node:crypto` bastam; nenhum SDK é necessário (princípio 5) |
| Base: 5 arquivos Markdown, ~3 KB, ~20 seções `##` (`knowledgeBase.js`) | O índice inteiro cabe em memória; busca por força bruta custa microssegundos |
| Porta `generate({ system, messages, signal }) → { text, usage }` e `responseValidator` já isolam o provedor | O adaptador Gemini é só mais uma implementação da porta; o validador continua garantindo o princípio 1 |
| `sourceIds` são IDs de **documento** (`R01`), e vários trechos têm o mesmo ID | Cada trecho ganha um `chunkId` interno (`R01#condicao`), mas o modelo e o validador continuam vendo só o ID do documento |
| Deploy no Render gratuito (`render.yaml`, `start:demo`), disco efêmero e cold start | Índice gerado **fora** do servidor e versionado no Git; o boot só lê o arquivo, sem chamar a API |
| `.env` em `auditTrace/` (raiz), mas os scripts do workspace rodam em `src/backend/`, e `dev:demo`/`start:demo` não carregam `.env` | Ajustar os scripts para ler `--env-file-if-exists=../../.env` e `--env-file-if-exists=.env` (T38) |
| Testes com `node:test`, sem rede, dependências injetadas | `fetch` e o embedder são injetáveis; os testes usam um embedder determinístico e respostas gravadas do Gemini |

### 6.2 Arquitetura

```mermaid
flowchart LR
    subgraph OFF["Ingestão (offline: npm run agent:index)"]
        MD[("knowledge/*.md")] --> CH["knowledgeBase.js<br/>chunking por seção ##<br/>+ contentHash"]
        CH --> EMBD["embedder.embedDocuments<br/>gemini-embedding-001<br/>RETRIEVAL_DOCUMENT, 768 dim"]
        EMBD --> IDX[("knowledge-index/vectors.json<br/>versionado no Git")]
    end
    subgraph ON["Pergunta (online)"]
        Q["Pergunta + última pergunta<br/>do histórico"] --> GUARD{"Ação? Código de regra<br/>ou controle ausente?"}
        GUARD -->|"sim"| FIX["Recusa fixa (sem IA)"]
        GUARD -->|"não"| EMBQ["embedder.embedQuery<br/>RETRIEVAL_QUERY, timeout 5 s"]
        EMBQ --> HYB["hybridRetriever<br/>BM25 + cosseno, fusão RRF"]
        IDX --> VS["vectorStore<br/>(memória, só trechos não obsoletos)"]
        VS --> HYB
        EMBQ -.->|"falha ou cota"| LEX["só BM25"]
        LEX --> HYB
        HYB -->|"nada acima do corte"| OOS["Recusa padrão (sem IA)"]
        HYB -->|"até 5 trechos"| SEL{"Provedor disponível?"}
        SEL -->|"sim"| GEN["geminiLlmAdapter.generate<br/>JSON schema, sem tools, 50 s"]
        SEL -->|"sem chave, chave inválida,<br/>cota ou cooldown"| BASIC["basicAnswerer<br/>(modo básico extrativo)"]
        GEN -->|"429"| BASIC
        GEN --> VAL["responseValidator"]
        BASIC --> VAL
        VAL --> RESP["Resposta com fontes<br/>mode: ai | basic"]
    end
```

### 6.3 Ingestão e chunking

- **Unidade de trecho:** a seção `##`, como hoje. As seções têm de 80 a 400 caracteres, abaixo do ponto em que dividir ajudaria. Se uma seção passar de `AGENT_CHUNK_MAX_CHARS` (padrão 1.200), ela é dividida por parágrafo, sem sobreposição, e cada parte repete o cabeçalho.
- **Texto embutido** (`embeddingText`), diferente do texto exibido: `"{id} — {title} › {sectionTitle}\nReferências: {refs}\n\n{texto da seção}"`. O prefixo dá ao vetor o contexto que a seção sozinha não tem (uma seção "Condição" isolada não diz de qual regra é).
- **Identidade do trecho:** `chunkId = "{id}#{slug da seção}"` (ex.: `R01#condicao`) e `contentHash = sha256(embeddingText)` truncado em 16 hex. O hash é o que liga um vetor ao texto que ele representa.
- **Script `npm run agent:index`** (`src/backend/scripts/buildAgentIndex.js`): carrega a base com o mesmo `loadKnowledgeBase()`, reaproveita os vetores cujo `contentHash` não mudou, chama `batchEmbedContents` só para os trechos novos ou alterados (lotes de até 100), e grava o arquivo de forma atômica (arquivo temporário + `rename`). Sem `GEMINI_API_KEY`, termina com erro e mensagem clara, sem apagar o índice existente.
- **`npm run agent:index -- --check`**: não usa rede; sai com código 1 e lista os `chunkId` obsoletos ou faltantes. Roda num teste (`vectorIndex.test.js`), então um PR que muda a base sem regenerar o índice fica vermelho (CA11.8).
- **Formato do arquivo** `BE/knowledge-index/vectors.json`:

```json
{
  "version": 1,
  "model": "gemini-embedding-001",
  "dimensions": 768,
  "taskType": "RETRIEVAL_DOCUMENT",
  "createdAt": "2026-12-17T12:00:00.000Z",
  "chunks": [
    { "chunkId": "R01#condicao", "docId": "R01", "contentHash": "9f2c…", "vector": [0.012345, -0.067891, "…"] }
  ]
}
```

Vetores normalizados (norma L2 = 1, necessário porque dimensões abaixo de 3.072 não vêm normalizadas) e arredondados a 6 casas: ~25 trechos × 768 ≈ 200 KB.

### 6.4 Busca semântica e híbrida

1. **Guardas determinísticas antes da busca** (`agentController`): pedido de ação (como hoje), regra fora de R01–R04 (como hoje) e, **novo**, código de controle ISO (`A.\d+(\.\d+)?`) que não esteja em nenhum `refs` da base → recusa padrão sem chamar embeddings nem o LLM. A busca semântica sempre acha *algo* parecido; sem essa guarda, "A.8.24" traria o trecho de `A.8.15` (CA11.9, CA3.4).
2. **Consulta:** a mesma de hoje (última pergunta do usuário no histórico + pergunta atual), embutida com `taskType: RETRIEVAL_QUERY`, `outputDimensionality: 768`, timeout próprio de 5 s.
3. **Lado vetorial:** similaridade de cosseno (produto escalar, já que os vetores são normalizados) contra os trechos do índice **cujo `contentHash` bate com a base carregada**; trechos obsoletos ficam só no BM25. Corte `AGENT_MIN_SIMILARITY` (padrão inicial 0,55, calibrado na T51).
4. **Lado lexical:** o `retrieveKnowledge` BM25 atual, sem mudança. Ele continua essencial para códigos exatos ("R03", "A.5.19"), em que embeddings são fracos.
5. **Fusão:** Reciprocal Rank Fusion, `score = Σ 1 / (60 + posição)`, sobre os candidatos de cada lado que passaram no corte (BM25 > 0; cosseno ≥ corte). Devolve até 5 trechos, no formato que o controller já usa.
6. **Fora da base:** nenhum candidato em nenhum dos lados → recusa padrão sem chamar o LLM (comportamento atual de CA3.1).
7. **Degradação:** se o embedding da consulta falhar (sem chave, cota, timeout ou erro), a busca segue só com BM25 e registra `retrieval: "lexical"` no log. A falha de embedding nunca vira erro para a pessoa.

**Por que híbrida e não só vetorial:** com 5 documentos curtos, quase todo o ganho do vetor está em paráfrases (CA11.1, CA11.2), e quase todo o risco está em códigos (R01, A.8.24). A fusão mantém o que o BM25 já acerta nos 30 casos de avaliação e soma o que só o vetor encontra.

### 6.5 Geração com citação de fonte

- **Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent`, chave **só** no cabeçalho `x-goog-api-key` (nunca na URL, para não aparecer em logs de proxy).
- **Corpo:** `systemInstruction` = o `SYSTEM_INSTRUCTIONS` atual + trechos serializados em JSON e marcados como dados; `contents` = histórico (`assistant` → `model`) + pergunta; `generationConfig` com `temperature: 0.2`, `maxOutputTokens: 1024`, `responseMimeType: "application/json"` e `responseSchema` com `answer` (string), `sourceIds` (array de string), `coverage` (`full` \| `partial` \| `none`) e `suggestedRoute` (opcional). **Sem `tools` nem `toolConfig`** (princípio 2, CA8.2).
- **Cada trecho enviado ao modelo** leva `id` (ID do documento), `title`, `sectionTitle`, `refs` e `text`. O prompt pede que `sourceIds` contenha só IDs presentes nos trechos e que a resposta use só o que eles dizem.
- **Saída:** texto de `candidates[0].content.parts[*].text`; `usage` a partir de `usageMetadata` (`promptTokenCount`, `candidatesTokenCount`). Resposta vazia, bloqueada (`finishReason` `SAFETY`, `RECITATION` ou `promptFeedback.blockReason`) ou JSON inválido vai para o `responseValidator`, que já a troca pela recusa padrão.
- **Citação:** o `responseValidator` não muda: `sourceIds` precisa ser subconjunto dos trechos enviados, e `title`, `route` e `excerpt` vêm da base (CA1.2, CA8.4, CA11.3). O `excerpt` é sempre o texto atual da base, nunca o do índice (CA11.8).
- **Modelo:** `GEMINI_MODEL`, sem valor fixo no código (aprovado em 17/12, `revisao.md` D5). O nome exato é definido no `.env` pela dupla (ex.: `gemini-2.5-flash`), porque os nomes e as cotas gratuitas mudam.

### 6.6 Modo básico, falhas e cota do provedor

Classificação feita pelo `geminiClient` e aplicada pelo controller:

| Situação | Detecção | Busca | Geração | HTTP para o front | Débito de cota | Log `outcome` / `fallbackReason` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Sem `GEMINI_API_KEY` | No boot | BM25 | Modo básico | `200`, `mode: "basic"` | Sim (CA11.6) | `ok` / `provider_not_configured` (aviso único no boot) |
| Chave inválida ou sem permissão | `400 API_KEY_INVALID`, `401`, `403` | BM25 | Modo básico; provedor marcado como indisponível até reiniciar | `200`, `mode: "basic"` | Sim | `ok` / `provider_auth_error` |
| Cota do provedor (embedding ou geração) | `429 RESOURCE_EXHAUSTED` | BM25 se foi no embedding | Modo básico | `200`, `mode: "basic"` | Sim | `ok` / `provider_quota` |
| Em cooldown após `429` | `RetryInfo.retryDelay` do erro, ou 60 s | BM25 | Modo básico, **sem chamar** o Gemini | `200`, `mode: "basic"` | Sim | `ok` / `provider_cooldown` |
| Falha passageira na geração | `500`, `503`, erro de rede | — | Uma nova tentativa após 1 s se couber no prazo; senão erro | `502 AGENT_PROVIDER_ERROR` (como hoje) | Não (CA6.5) | `provider_error` |
| Demora | 50 s sem resposta | — | Abortada | `504 AGENT_TIMEOUT` (como hoje) | Não | `timeout` |
| Teto diário do ambiente | `AGENT_GLOBAL_DAILY_LIMIT` | — | — | `429 AGENT_GLOBAL_LIMIT` (como hoje) | Não | `limit` |

- **Por que cota e chave inválida viram modo básico, e falha passageira vira erro:** cota e configuração não se resolvem com "Tentar novamente" em segundos, e o modo básico ainda é fundamentado na base (princípio 1). Falha passageira se resolve tentando de novo, e escondê-la num modo básico silencioso daria respostas piores sem motivo (CA11.7).
- **`basicAnswerer.js`:** é o atual adaptador `fake`, renomeado e com a mesma lógica extrativa (trecho + fontes), implementando a mesma porta `generate`. O nome `fake` continua existindo como alias nos testes. Passa pelo mesmo `responseValidator`.
- **`AGENT_PROVIDER_UNAVAILABLE` (`503`)** deixa de ser usado no fluxo de perguntas: provedor não configurado agora resulta em modo básico. O código continua no contrato para compatibilidade e é removido só depois de uma revisão.
- **Cooldown** em memória (`providerState`), compartilhado entre embedding e geração, com `now` injetável para teste.

### 6.7 Mudanças no contrato e no frontend

- **`POST /api/agent/messages` (`200`)**: novo campo `mode: "ai" | "basic"`. Recusas sem IA (fora da base, ação, código ausente) devolvem `mode: "basic"`. Nenhum campo existente muda.
- **`GET /api/agent/health`**: `{ provider, model, mode, retrieval, vectorIndex: { chunks, staleChunks, model, dimensions }, globalLimitReached, documentCount }`, onde `mode` é `ai`, `basic` ou `cooldown` e `retrieval` é `hybrid` ou `lexical`. Sem a chave nem parte dela.
- **`AgentMessage.jsx`**: com `mode === "basic"` e `coverage !== "none"`, mostra o aviso "Resposta montada direto da base de regras, sem IA." (CA11.4, CA11.5).
- **`AgentPanel.jsx`**: aviso de privacidade passa a "Não digite dados pessoais: as perguntas são processadas por um serviço de IA externo." (CA9.4).
- `contracts.js` ganha `mode` no JSDoc. O store não muda.

### 6.8 Configuração e dependências

| Variável | Onde | Padrão | Uso |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | backend (`auditTrace/.env` ou `src/backend/.env`; secret no Render com `sync: false`) | vazio | Chave do Google AI Studio. Ausente → modo básico. Nunca com prefixo `VITE_`, nunca em log |
| `LLM_PROVIDER` | backend | `gemini` se houver chave, senão `basic` | Força `basic` mesmo com chave (útil em teste manual de CA11.4) |
| `GEMINI_MODEL` | backend | — (obrigatório com chave) | Modelo de geração (§6.5) |
| `GEMINI_EMBEDDING_MODEL` | backend | `gemini-embedding-001` | Precisa ser igual ao `model` do índice; senão o índice é tratado como obsoleto inteiro |
| `AGENT_EMBEDDING_DIMENSIONS` | backend | `768` | Precisa ser igual ao `dimensions` do índice |
| `AGENT_MIN_SIMILARITY` | backend | `0.55` | Corte do lado vetorial |
| `AGENT_CHUNK_MAX_CHARS` | backend | `1200` | Tamanho máximo do trecho |
| `AGENT_GLOBAL_DAILY_LIMIT` | backend | `500` | Continua; deve ficar abaixo das requisições diárias gratuitas do modelo escolhido, conferidas no AI Studio. Cada pergunta usa até 2 chamadas (embedding + geração), mas só a geração conta neste teto |

`LLM_API_KEY` sai de `.env.example`, `getLlmProviderName` e da documentação, substituída por `GEMINI_API_KEY`.

**Dependências (princípio 5).** Nenhuma dependência npm nova. Entra um **serviço externo** novo, o Google AI Studio, justificado assim:

| Necessidade | Escolha | Alternativas comparadas | Por que não |
| :--- | :--- | :--- | :--- |
| Chamar Gemini | `fetch` nativo do Node 24 | `@google/genai` (SDK oficial) | Dependência a mais para duas chamadas REST; dificulta injetar `fetch` nos testes |
| Vector store | Arquivo JSON versionado + cosseno em código próprio (`vectorStore.js`, ~60 linhas), atrás da interface `{ search(vector, opts), size, staleChunkIds }` | **ChromaDB**; `vectra`; LanceDB; `sqlite-vec`; pgvector no Supabase | Chroma em Node é só cliente: exige um servidor Chroma (Python ou Docker) rodando à parte, um segundo serviço no Render gratuito, com seu próprio cold start e sem disco persistente. `vectra` e LanceDB adicionam dependência (LanceDB com binário nativo) para ~25 vetores. pgvector daria ao `agent` acesso ao banco, contra o princípio 2. A interface permite trocar por Chroma se a base passar de alguns milhares de trechos |
| Embeddings | `gemini-embedding-001`, 768 dimensões | 3.072 dimensões; embedding local | 768 cabe em ~200 KB com qualidade suficiente para 5 documentos; modelo local exigiria dependência e CPU no Render |

**Funcionamento sem chave nem custo** (exigência do princípio 5): sem `GEMINI_API_KEY`, o TraceBot roda em modo básico com BM25, que é o comportamento atual do modo demonstrativo. Testes e CI nunca usam rede.

### 6.9 Riscos e decisões pendentes

| Risco | Impacto | Mitigação |
| :--- | :--- | :--- |
| **D-RAG-1 — Uso dos dados pela camada gratuita do Gemini.** Nos termos da Gemini API, o conteúdo enviado em serviços não pagos pode ser usado pelo Google para melhorar produtos e lido por revisores humanos. Isso contradiz a mitigação "provedor real só com não uso para treinamento" (§4). | Perguntas digitadas, inclusive dados pessoais que a pessoa ignore o aviso, podem ser retidas pelo provedor | **Aprovada por Bruna e Huann em 17/12/2026** (`revisao.md`, D3): aceitar a camada gratuita no ambiente acadêmico, porque a base é pública e os dados do sistema são fictícios, com o aviso explícito de CA9.4 e sem enviar `actorId`, histórico além de 20 mensagens ou qualquer dado de outra feature. Numa versão comercial, ativar faturamento no projeto do AI Studio (a camada paga não usa os dados para treinamento) |
| Nome ou cota gratuita do modelo muda | Erro `404` ou `429` frequente | Modelo em `GEMINI_MODEL`; `404` de modelo tratado como `provider_auth_error` (modo básico) e registrado no log; teto global ajustável |
| Índice obsoleto após editar a base | Vetor apontando para texto antigo | `contentHash` por trecho; trecho obsoleto sai do lado vetorial; `--check` em teste; `excerpt` sempre vem da base |
| Busca vetorial acha trecho "parecido" para algo fora da base | Resposta sobre outra regra | Guardas de código ausente (§6.4); corte de similaridade calibrado; prompt e validador exigem fonte; casos de avaliação de CA11.9 |
| Latência extra do embedding da consulta | Mais perto do timeout de 60 s | Timeout de 5 s no embedding com degradação para BM25; geração continua limitada a 50 s |
| Chave vazar em log, erro ou repositório | Uso indevido da cota | Chave só no cabeçalho; `geminiClient` remove cabeçalhos e corpo das mensagens de erro; teste confere que nenhum log contém a chave; `.env` já está no `.gitignore` |
| Modo básico mascarar uma chave errada em produção | Ninguém percebe que a IA está desligada | Aviso no boot, `mode` e `fallbackReason` no `/api/agent/health` e no log de cada requisição |

### 6.10 Ordem de execução (etapas 15 a 20)

| # | Etapa | Entregáveis | CA |
| :- | :--- | :--- | :--- |
| 15 | Configuração | Variáveis da §6.8 lidas e validadas por `agentConfig.js` (`readAgentConfig`, sem a chave no objeto devolvido), scripts com `.env`, seleção `gemini`/`basic` | CA11.4 |
| 16 | Ingestão | Chunking com `chunkId` e `contentHash`, `geminiClient`, `embedder`, `vectorStore`, script `agent:index` e `--check`, índice versionado | CA11.8 |
| 17 | Busca | Guarda de controle ISO ausente, `hybridRetriever` com RRF e degradação para BM25 | CA11.1, CA11.2, CA11.9, CA3.4 |
| 18 | Geração e modo básico | `geminiLlmAdapter`, `basicAnswerer`, classificação de erros, cooldown, `mode` no contrato e no `/health` | CA11.3–CA11.7, CA8.2 |
| 19 | Frontend | Aviso de modo básico e de privacidade | CA9.4, CA11.4, CA11.5 |
| 20 | Avaliação e rastreabilidade | Casos de paráfrase, calibração do corte, avaliação ao vivo opcional, rastreabilidade, `revisao.md` e README | H11 |

A etapa 16 depende da 15; a 17 depende da 16; a 18 depende da 15 e pode correr em paralelo com a 17; a 19 depende só do contrato da 18.

### 6.11 Verificação

- **Automatizada, sem rede** (`npm test`): `fetch` falso com respostas gravadas do Gemini (sucesso, `429` com `RetryInfo`, `400 API_KEY_INVALID`, `503`, bloqueio por segurança, JSON inválido) e `createDeterministicEmbedder` (hashing de termos em 768 dimensões, normalizado) para o índice de teste. Os 30 casos atuais de `evaluation.test.js` continuam passando em modo básico, sem mudança.
- **Avaliação ao vivo, opcional** (`npm run agent:eval:live`, exige `GEMINI_API_KEY`, fora do CI): 12 paráfrases (CA11.1, CA11.2) e 6 perguntas fora da base (CA11.9), medindo acerto da regra no top 3 da busca e na fonte citada. Meta: 11 de 12 paráfrases e 6 de 6 recusas. A saída vai para a Evidência da T53.
- **Manual:** roteiro §10 a §12 da rastreabilidade (com chave, sem chave e com cota simulada).
- **Revisão arquitetural:** além da §3.3, confirmar que `geminiClient` é o único módulo que conhece a URL e a chave, que o corpo enviado não tem `tools`, `toolConfig` nem `actorId`, e que `vectorStore` só lê o arquivo do índice.
