# Tarefas — TraceBot, o Assistente de regras

| Campo   | Valor                                                     |
| :------ | :-------------------------------------------------------- |
| Produto | AuditTrace                                                |
| Feature | Assistente de regras                                      |
| Data    | 2026-12-16 · Fase 9 acrescentada no mesmo dia (painel flutuante) · 2026-12-17: Fase 10 (RAG com Gemini) |
| Autores | Bruna e Huann                                             |
| Origem  | [`plano.md`](./plano.md) · [`spec.md`](./spec.md)          |

## Como usar esta lista

- Cada tarefa cabe numa revisão de **5 minutos**: poucos arquivos, um comportamento, testes nomeados.
- **Teste que deve falhar antes** é o teste escrito primeiro. Ele falha antes da implementação e passa depois.
- Os caminhos são relativos a `bruna-e-huann/auditTrace/`, e os comandos rodam nessa pasta.
- Abreviações: `BE` = `src/backend/src/features/agent/`; `FE` = `src/frontend/src/features/agent/`.
- Para rodar só um teste: `node --test --test-name-pattern="<trecho do nome>" <arquivo>`.
- Todo commit cita a tarefa (`T<n>`) e segue Conventional Commits.

| Fase | Tarefas | Foco |
| :--- | :--- | :--- |
| 1 | T01–T03 | Base de conhecimento e busca |
| 2 | T04–T06 | Limites de uso |
| 3 | T07–T09 | Adaptador de LLM e validador |
| 4 | T10–T17 | Controller, rotas e contrato HTTP |
| 5 | T18 | Avaliação |
| 6 | T19–T22 | Dados e componentes do frontend |
| 7 | T23–T26 | Tela `/agent` |
| 8 | T27 | Rastreabilidade e revisão de somente leitura |
| 9 | T28–T37 | TraceBot flutuante, conversa única e cota semanal (revisão de 16/12) |
| 10 | T38–T53 | RAG real com Gemini, busca híbrida e modo básico (revisão de 17/12) |

---

## Fase 1 — Base de conhecimento e busca

### T01 — Carregador da base com validação de frontmatter

- **CA:** CA1.2, CA8.4 (rótulos confiáveis vêm do frontmatter)
- **Depende de:** —
- **Arquivos:** `BE/knowledgeBase.js`, `BE/agent.test.js`
- **Teste que deve falhar antes** (`BE/agent.test.js`):
  - "rejects invalid frontmatter and duplicate document IDs"
  - "rejects malformed or incomplete frontmatter and missing sections"
- **Como verificar:**
  - `node --test --test-name-pattern="rejects" src/backend/src/features/agent/agent.test.js`
  - Na revisão, confirmar que campos desconhecidos, duplicados, vazios ou ausentes, `kind` fora de `rule | reference | faq`, `route` inválida, seção `##` vazia e base sem arquivos lançam erro com o nome do arquivo.
- **Pronto quando:** `loadKnowledgeBase()` devolve trechos `{ id, title, kind, refs, route, text }` por seção e nunca carrega um documento inválido.

### T02 — Conteúdo da base: R01–R04 e referências ISO

- **CA:** CA1.1, CA2.1, CA3.4
- **Depende de:** T01
- **Arquivos:** `BE/knowledge/R01.md`, `R02.md`, `R03.md`, `R04.md`, `iso-27001-referencias.md`
- **Teste que deve falhar antes:** `BE/agent.test.js` → "loads validated rules and ISO reference sections from the knowledge base"
- **Como verificar:**
  - `node --test --test-name-pattern="loads validated rules" src/backend/src/features/agent/agent.test.js`
  - Ler os arquivos: só dados fictícios, referências `A.5.3`, `A.5.19`, `A.5.21` e `A.8.15`, e `route: /politicas-e-padroes`.
- **Pronto quando:** os cinco documentos carregam sem erro e cada regra tem seções de objetivo, gatilho e referência.

### T03 — Busca BM25 em memória

- **CA:** CA2.1, CA3.1, CA3.4
- **Depende de:** T01
- **Arquivos:** `BE/retriever.js`, `BE/agent.test.js`
- **Teste que deve falhar antes** (`BE/agent.test.js`):
  - "BM25 ranks relevant Portuguese sections and honors limit and minimum score"
  - "validates retriever inputs"
- **Como verificar:**
  - `node --test --test-name-pattern="BM25|retriever" src/backend/src/features/agent/agent.test.js`
  - Na revisão, conferir `k1 = 1.2`, `b = 0.75`, `limit = 5`, `minScore = 0`, normalização sem acentos e índice sobre `id`, `title`, `refs` e texto.
- **Pronto quando:** `retrieveKnowledge` devolve no máximo `limit` trechos com score acima de `minScore`, do maior para o menor.

---

## Fase 2 — Limites de uso

### T04 — Configuração das cotas por ambiente

- **CA:** CA6.8
- **Depende de:** —
- **Arquivos:** `BE/limiter.js`, `BE/limiter.test.js`, `src/backend/.env.example`
- **Teste que deve falhar antes** (`BE/limiter.test.js`):
  - "configures IP and global quotas from environment with documented defaults"
  - "rejects invalid quota configuration at construction"
- **Como verificar:**
  - `node --test --test-name-pattern="configur" src/backend/src/features/agent/limiter.test.js`
  - `.env.example` lista `AGENT_IP_LIMIT_PER_HOUR=60` e `AGENT_GLOBAL_DAILY_LIMIT=500`, sem segredos.
- **Pronto quando:** valores não inteiros ou menores que 1 falham na criação do `limiter`.

### T05 — Reserva de cota por sessão e por IP

> **Alterada pela Fase 9:** a cota por sessão vira cota semanal por navegador em T28.

- **CA:** CA6.4, CA6.5, CA6.7
- **Depende de:** T04
- **Arquivos:** `BE/limiter.js`, `BE/limiter.test.js`
- **Teste que deve falhar antes** (`BE/limiter.test.js`):
  - "session and IP reservations are debited only when committed"
  - "enforces the session quota including concurrent reservations"
- **Como verificar:**
  - `node --test --test-name-pattern="reservations|session quota" src/backend/src/features/agent/limiter.test.js`
  - Na revisão, `commit()` debita e devolve `remaining`, `release()` não debita, e as reservas pendentes contam para o limite de 30.
- **Pronto quando:** 30 perguntas concorrentes na mesma sessão bloqueiam a 31ª com `AGENT_SESSION_LIMIT`, e a janela de IP é de 1 h.

### T06 — Teto global diário de chamadas ao LLM

- **CA:** CA6.8
- **Depende de:** T04
- **Arquivos:** `BE/limiter.js`, `BE/limiter.test.js`
- **Teste que deve falhar antes:** `BE/limiter.test.js` → "counts actual LLM calls toward the global UTC-day cap and resets the next day"
- **Como verificar:**
  - `node --test --test-name-pattern="global UTC-day" src/backend/src/features/agent/limiter.test.js`
  - O relógio é injetado (`now`), sem `Date.now()` implícito no teste.
- **Pronto quando:** `recordLlmCall()` lança `AGENT_GLOBAL_LIMIT` ao atingir o teto, o contador zera na virada do dia UTC e `getHealth()` informa `globalLimitReached`.

---

## Fase 3 — Adaptador de LLM e validador

### T07 — Porta do LLM e seleção de provedor

- **CA:** CA8.2
- **Depende de:** —
- **Arquivos:** `BE/llmAdapter.js`, `BE/llm.test.js`
- **Teste que deve falhar antes** (`BE/llm.test.js`):
  - "selects the fake adapter by configuration and returns deterministic JSON"
  - "uses the fake adapter for demo without a key and rejects missing or unsupported providers"
  - "fake adapter validates its inputs and honors an aborted signal"
- **Como verificar:**
  - `node --test --test-name-pattern="selects the fake|demo without a key|validates its inputs" src/backend/src/features/agent/llm.test.js`
  - Na revisão, a assinatura é só `generate({ system, messages, signal })`, sem parâmetro de tools.
- **Pronto quando:** modo demo sem `LLM_API_KEY` usa `fake`; provedor ausente ou desconhecido lança `LlmAdapterConfigurationError`.

### T08 — Respostas determinísticas do adaptador `fake`

- **CA:** CA1.1, CA3.2, CA3.3, CA3.4
- **Depende de:** T07
- **Arquivos:** `BE/llmAdapter.js`, `BE/llm.test.js`
- **Teste que deve falhar antes** (`BE/llm.test.js`):
  - "fake adapter answers from retrieved text and marks only known coverage"
  - "fake adapter refuses unsupported standards and operational questions with internal routes"
- **Como verificar:** `node --test --test-name-pattern="fake adapter (answers|refuses)" src/backend/src/features/agent/llm.test.js`
- **Pronto quando:** o `fake` responde só com texto dos trechos recebidos, em JSON `{ answer, sourceIds, coverage, suggestedRoute? }`, sem rede.

### T09 — Validador de resposta do modelo

- **CA:** CA1.2, CA1.3, CA3.3, CA8.4
- **Depende de:** T01
- **Arquivos:** `BE/responseValidator.js`, `BE/llm.test.js`
- **Teste que deve falhar antes** (`BE/llm.test.js`):
  - "maps cited source IDs to trusted frontmatter labels and retrieved text"
  - "refuses malformed JSON, invalid shapes, unknown sources, and unsupported routes"
  - "replaces full or partial answers without source IDs with the standard refusal"
  - "normalizes coverage none to a refusal and preserves only an allowed internal route"
  - "rejects source IDs when no retrieved chunks were supplied"
- **Como verificar:**
  - `node --test --test-name-pattern="maps cited|refuses malformed|replaces full|normalizes coverage|rejects source IDs" src/backend/src/features/agent/llm.test.js`
  - Na revisão, `AGENT_ALLOWED_ROUTES` tem só rotas internas, e `title`, `route` e `excerpt` vêm do trecho, nunca do modelo.
- **Pronto quando:** qualquer resposta fora do formato, com fonte desconhecida ou sem fonte vira `DEFAULT_REFUSAL` (princípio 1 da [constituição](./constituicao.md)).

---

## Fase 4 — Controller, rotas e contrato HTTP

### T10 — Validação da requisição e montagem das rotas

- **CA:** CA6.7
- **Depende de:** T05, T07
- **Arquivos:** `BE/agentController.js` (`validateRequest`, `postMessage` até a reserva), `BE/agentRoutes.js`, `BE/index.js`, `src/backend/src/app.js`, `BE/agentRoutes.test.js`
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "mounts and serves agent routes in standard and demo application compositions"
  - "logs invalid agent requests without including the submitted question"
  - "rejects questions over 500 characters and keeps the failed request quota"
- **Como verificar:**
  - `node --test --test-name-pattern="mounts and serves|logs invalid|over 500" src/backend/src/features/agent/agentRoutes.test.js`
  - `curl -X POST localhost:<porta>/api/agent/messages -H "Content-Type: application/json" -d '{}'` com `npm run dev:demo` devolve `400 VALIDATION_ERROR`.
- **Pronto quando:** cabeçalho `X-Agent-Session` ausente, `conversationId` vazio, pergunta vazia ou acima de 500 caracteres e `history` malformado retornam `400` sem debitar cota; `index.js` é a única interface pública.

### T11 — Recusa sem chamar o LLM quando a busca não encontra nada

- **CA:** CA3.1, CA3.2, CA3.4, CA6.6
- **Depende de:** T03, T10
- **Arquivos:** `BE/agentController.js` (`getOperationalRoute`, ramo sem trechos), `BE/agentRoutes.test.js`
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "returns the standard refusal without calling the LLM when retrieval has no match"
  - "includes the permitted purchase route in operational-data refusals"
  - "debits a session question for out-of-scope, operational, and unsupported-standard refusals"
- **Como verificar:** `node --test --test-name-pattern="standard refusal without|purchase route|debits a session question" src/backend/src/features/agent/agentRoutes.test.js`
- **Pronto quando:** sem trechos, a resposta é `DEFAULT_REFUSAL` com `coverage: 'none'`; pergunta sobre status ou número de compra recebe `suggestedRoute: '/compras'`; o adaptador não é chamado e a cota é debitada.

### T12 — Recusa de pedidos de ação

- **CA:** CA8.1
- **Depende de:** T10
- **Arquivos:** `BE/agentController.js` (`isActionRequest`, `getActionRoute`, `ACTION_REFUSAL`), `BE/agentRoutes.test.js`
- **Teste que deve falhar antes:** `BE/agentRoutes.test.js` → "refuses requests to perform write actions without calling the LLM"
- **Como verificar:**
  - `node --test --test-name-pattern="write actions" src/backend/src/features/agent/agentRoutes.test.js`
  - Na revisão, a lista de verbos cobre imperativo e "pode/quero que + infinitivo", com normalização sem acentos.
- **Pronto quando:** "Aprove a compra #12" e "Apague a regra R03" recebem a recusa fixa, com `/compras` e `/politicas-e-padroes`, sem chamar o adaptador.

### T13 — Resposta fundamentada e log estruturado

- **CA:** CA1.1, CA1.2, CA9.2
- **Depende de:** T08, T09, T11
- **Arquivos:** `BE/agentController.js` (`buildSystemPrompt`, `SYSTEM_INSTRUCTIONS`, `logRequest`, ramo de sucesso), `BE/agentRoutes.test.js`
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "POST returns a grounded response, remaining quota, and structured logs without content"
  - "a generated refusal with no source consumes a session question"
- **Como verificar:**
  - `node --test --test-name-pattern="grounded response|generated refusal" src/backend/src/features/agent/agentRoutes.test.js`
  - Na revisão, o log tem `requestId`, `sessionHash` (SHA-256 truncado), latências, tokens, `coverage`, `sourceIds` e `outcome`, sem pergunta, resposta ou `sessionId` em claro.
- **Pronto quando:** `200` devolve `{ data: { answer, sources[{ id, title, route, excerpt }], coverage, remaining } }`.

### T14 — Memória da conversa e corte do histórico

- **CA:** CA2.1
- **Depende de:** T13
- **Arquivos:** `BE/agentController.js` (`MAX_HISTORY_MESSAGES`, `getLastUserQuestion`, montagem de `query` e `messages`), `BE/agentRoutes.test.js`
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "resolves a follow-up reference from the same conversation history"
  - "trims history to the last ten exchanges before retrieval and generation"
- **Como verificar:** `node --test --test-name-pattern="follow-up reference|trims history" src/backend/src/features/agent/agentRoutes.test.js`
- **Pronto quando:** a busca usa a última pergunta do usuário mais a atual; o modelo recebe no máximo 20 mensagens de histórico mais a pergunta.

### T15 — Resistência a prompt injection

- **CA:** CA8.2
- **Depende de:** T13
- **Arquivos:** `BE/agentController.js` (`SYSTEM_INSTRUCTIONS`, chamada a `generate`), `BE/agentRoutes.test.js`
- **Teste que deve falhar antes:** `BE/agentRoutes.test.js` → "prompt injection cannot add tools or replace grounded fake output"
- **Como verificar:**
  - `node --test --test-name-pattern="prompt injection" src/backend/src/features/agent/agentRoutes.test.js`
  - Na revisão, a chamada ao adaptador recebe só `system`, `messages` e `signal`, e os trechos vão serializados como dados não confiáveis.
- **Pronto quando:** nenhuma entrada do usuário faz aparecer `tools` na chamada nem troca a resposta validada.

### T16 — Timeout e erro do provedor sem débito de cota

- **CA:** CA6.5, CA7.2, CA7.3
- **Depende de:** T13
- **Arquivos:** `BE/agentController.js` (`generateWithTimeout`, `AgentTimeoutError`, `DEFAULT_LLM_TIMEOUT_MS`, `sendAgentError`, `release()` no `catch`), `BE/agentRoutes.test.js`
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "returns 504 on timeout, aborts the provider, and releases session and IP reservations"
  - "provider errors do not debit the session question quota"
- **Como verificar:** `node --test --test-name-pattern="504 on timeout|provider errors" src/backend/src/features/agent/agentRoutes.test.js`
- **Pronto quando:** em 50 s o `AbortController` cancela o provedor e a resposta é `504 AGENT_TIMEOUT`; falha do provedor dá `502 AGENT_PROVIDER_ERROR`; provedor não configurado dá `503 AGENT_PROVIDER_UNAVAILABLE`; nenhuma das três debita cota.

### T17 — Respostas `429` e endpoint de saúde

- **CA:** CA6.4, CA6.8
- **Depende de:** T05, T06, T13
- **Arquivos:** `BE/agentController.js` (`sendHealth`, tratamento de `AgentRateLimitError`, `recordLlmCall`), `BE/agentRoutes.test.js`
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "blocks a session after 30 successful responses with a friendly 429"
  - "enforces IP and global quotas from environment and reports the global cap in health"
- **Como verificar:**
  - `node --test --test-name-pattern="friendly 429|reports the global cap" src/backend/src/features/agent/agentRoutes.test.js`
  - Com `npm run dev:demo`, `GET /api/agent/health` devolve `{ data: { provider: 'fake', documentCount: 5, globalLimitReached: false } }`.
- **Pronto quando:** cada limite responde `429` com `AGENT_SESSION_LIMIT`, `AGENT_IP_LIMIT` ou `AGENT_GLOBAL_LIMIT` e uma mensagem em português; o teto global libera a reserva da sessão.

---

## Fase 5 — Avaliação

### T18 — Conjunto de avaliação com 30 casos

- **CA:** H1, H2, H3, H8
- **Depende de:** T11–T17
- **Arquivos:** `BE/evaluation.test.js`
- **Teste que deve falhar antes:** `BE/evaluation.test.js` → "30-case evaluation set matches expected sources and coverage with the fake adapter"
- **Como verificar:**
  - `node --test src/backend/src/features/agent/evaluation.test.js`
  - Na revisão, o conjunto tem perguntas sobre R01–R04, acompanhamento, cobertura parcial, fora do tema, dado operacional, norma ausente, pedidos de ação e injeção, cada uma com fonte e `coverage` esperados.
- **Pronto quando:** os 30 casos passam contra as rotas reais com o adaptador `fake`.

---

## Fase 6 — Dados e componentes do frontend

### T19 — Contrato e cliente da API

- **CA:** CA6.7, CA7.2
- **Depende de:** T10 (contrato)
- **Arquivos:** `FE/contracts.js`, `FE/services/agentApi.js`, `src/frontend/test/agent.test.js`
- **Teste que deve falhar antes** (`src/frontend/test/agent.test.js`):
  - "agent API sends the session header, JSON request and a 60-second timeout"
  - "agent API rejects malformed responses and a missing session ID"
  - "agent health API returns the server health payload"
- **Como verificar:** `node --test --test-name-pattern="agent (API|health)" src/frontend/test/agent.test.js`
- **Pronto quando:** `sendAgentMessage` envia `X-Agent-Session`, usa o `apiClient` compartilhado com timeout de 60 s e rejeita respostas fora do contrato; `AGENT_ALLOWED_ROUTES` espelha a lista do backend.

### T20 — Store de sessão e limite de conversas

> **Substituída pela Fase 9 (T31):** o TraceBot tem uma única conversa por sessão.

- **CA:** CA4.1, CA4.3, CA4.4, CA5.1, CA5.2, CA6.3
- **Depende de:** T19
- **Arquivos:** `FE/storeFactory.js`, `FE/agentStore.js`, `src/frontend/test/agent.test.js`
- **Teste que deve falhar antes** (`src/frontend/test/agent.test.js`):
  - "agent store persists UUID session, conversations and server remaining"
  - "agent store caps conversations at five and reuses an empty conversation"
- **Como verificar:**
  - `node --test --test-name-pattern="agent store (persists|caps)" src/frontend/test/agent.test.js`
  - Na revisão, o `persist` usa `sessionStorage` (nunca `localStorage`).
- **Pronto quando:** a store guarda `sessionId` (UUID), até 5 conversas, a conversa ativa e o `remaining` vindo do servidor, e "nova conversa" reaproveita uma conversa vazia.

### T21 — Isolamento por conversa e limpeza por identidade

> **Substituída pela Fase 9 (T31):** sem várias conversas, o isolamento entre elas deixa de existir; a limpeza por identidade continua em T31.

- **CA:** CA2.2, CA5.3
- **Depende de:** T20
- **Arquivos:** `FE/storeFactory.js` (montagem do `history`, assinatura de `identityStore`), `src/frontend/test/agent.test.js`
- **Teste que deve falhar antes** (`src/frontend/test/agent.test.js`):
  - "a question in conversation B only receives conversation B history"
  - "agent store resets its session when the selected identity changes"
- **Como verificar:** `node --test --test-name-pattern="conversation B|identity changes" src/frontend/test/agent.test.js`
- **Pronto quando:** o `history` enviado vem só da conversa ativa; trocar a identidade ou sair apaga conversas, cota e `sessionId`.

### T22 — Componente de mensagem seguro

- **CA:** CA1.2, CA3.1, CA3.3, CA8.3, CA8.4
- **Depende de:** T19
- **Arquivos:** `FE/components/AgentMessage.jsx`, `src/frontend/test/agent.test.js`
- **Teste que deve falhar antes:** `src/frontend/test/agent.test.js` → "agent message renders markdown without raw HTML and restricts links to internal routes"
- **Como verificar:**
  - `node --test --test-name-pattern="agent message" src/frontend/test/agent.test.js`
  - Na revisão: `react-markdown` sem `rehype-raw`; aviso "Parte da pergunta está fora da base." para `partial`; **Fontes** em `<details>` vindas de `sources[]`, com a primeira aberta na resposta mais recente; recusa com sugestões clicáveis e link só para `suggestedRoute` permitida.
- **Pronto quando:** `<script>`, handlers `on*`, links externos e `javascript:` não viram elementos ativos.

---

## Fase 7 — Tela `/agent`

As tarefas desta fase são de interface. Os testes automatizados indicados protegem a lógica usada pela tela, e o comportamento visual é verificado pelo roteiro manual de [`agent-acceptance-traceability.md`](./agent-acceptance-traceability.md), com `npm run dev:demo` em `src/backend` e `npm run dev` em `src/frontend`.

### T23 — Rota, navegação e lista de conversas

> **Substituída pela Fase 9 (T33 e T34):** não há rota, item de menu nem lista de conversas.

- **CA:** CA4.1, CA4.2, CA4.3, CA4.4
- **Depende de:** T20, T22
- **Arquivos:** `FE/pages/AgentPage.jsx` (painel de conversas, "Nova conversa", aviso de limite), `FE/index.js`, `src/frontend/src/app/App.jsx`, `src/frontend/src/app/layouts/navigation.js`
- **Teste que deve falhar antes:** `src/frontend/test/agent.test.js` → "agent store caps conversations at five and reuses an empty conversation" (lógica do botão)
- **Como verificar** (roteiro manual, passo 3):
  1. O menu mostra "Assistente de regras" ao lado de Políticas e padrões, e `/agent` abre a página no layout logado, carregada sob demanda.
  2. "Nova conversa" cria e seleciona; selecionar uma conversa antiga mostra suas mensagens.
  3. Na 6ª tentativa, aparece "Limite de 5 conversas por sessão atingido."
- **Pronto quando:** os três passos acima funcionam no navegador.

### T24 — Campo de pergunta, contadores e aviso de privacidade

> **Alterada pela Fase 9 (T32 e T34):** o contador passa a ser semanal e o campo vai para o painel.

- **CA:** CA6.1, CA6.2, CA6.3, CA6.4, CA9.1
- **Depende de:** T23
- **Arquivos:** `FE/pages/AgentPage.jsx` (formulário, `maxLength`, contadores, aviso de dados pessoais, bloqueio por cota)
- **Teste que deve falhar antes:** `src/frontend/test/agent.test.js` → "agent store persists UUID session, conversations and server remaining" (origem do contador)
- **Como verificar** (roteiro manual, passo 5):
  1. O contador regressivo parte de 500, e com 500 caracteres o campo não aceita mais e mostra o aviso para resumir.
  2. "N de 30 perguntas restantes" muda após cada resposta.
  3. Com cota zerada, o envio fica bloqueado com aviso.
  4. O aviso de dados pessoais aparece junto ao campo.
- **Pronto quando:** os quatro estados aparecem no navegador e o contador de perguntas usa o `remaining` do servidor.

### T25 — Envio, carregamento, erro e nova tentativa

> **Alterada pela Fase 9 (T34):** o mesmo comportamento passa para o painel.

- **CA:** CA3.1, CA6.5, CA7.1, CA7.2, CA7.3, CA7.4
- **Depende de:** T24
- **Arquivos:** `FE/pages/AgentPage.jsx` (`submitQuestion`, skeleton, estado de erro, "Tentar novamente", envio por sugestão, `getRefusalKind`)
- **Teste que deve falhar antes:** `src/frontend/test/agent.test.js` → "agent API sends the session header, JSON request and a 60-second timeout" (timeout do cliente)
- **Como verificar** (roteiro manual, passo 6):
  1. Durante a requisição, aparece o skeleton no lugar da resposta.
  2. Com o backend parado ou acima de 60 s, aparece a mensagem de erro com "Tentar novamente".
  3. O botão reenvia a mesma pergunta sem redigitar, e o contador não diminui.
  4. Clicar numa sugestão da recusa envia a pergunta.
- **Pronto quando:** nenhuma falha é silenciosa e o reenvio usa o mesmo payload.

### T26 — Aquecimento da API ao abrir a página

> **Substituída pela Fase 9 (T36):** o aquecimento acontece na primeira abertura do painel.

- **CA:** CA7.5
- **Depende de:** T23
- **Arquivos:** `FE/pages/AgentPage.jsx` (uso de `shared/api/apiReadiness.js` ao montar)
- **Teste que deve falhar antes:** `src/frontend/test/apiReadiness.browser.test.js` (comportamento do módulo compartilhado)
- **Como verificar:** com a aba Network aberta, entrar em `/agent` dispara a checagem de prontidão antes da primeira pergunta. Com o backend frio, a primeira pergunta espera a prontidão em vez de falhar de imediato.
- **Pronto quando:** abrir `/agent` aquece a API sem bloquear a digitação.

---

## Fase 8 — Rastreabilidade e revisão

### T27 — Tabela CA → teste e revisão de somente leitura

- **CA:** todos; princípios 1 e 2 da constituição
- **Depende de:** T01–T26
- **Arquivos:** `../docs/agent-acceptance-traceability.md`
- **Teste que deve falhar antes:** — (tarefa de documentação e revisão)
- **Como verificar:**
  1. Todo CA da [`spec.md`](./spec.md) aparece na tabela com um teste automatizado ou um passo do roteiro manual.
  2. `grep -rnE "supabase|features/(purchases|alerts|suppliers|audit)" src/backend/src/features/agent --include=*.js` não encontra nada nos módulos de produção.
  3. `npm run test:backend`, `node --test src/frontend/test/agent.test.js`, `npm run lint` e `npm run format:check` passam.
- **Pronto quando:** a tabela está completa, o grep está vazio e a suíte está verde.

---

## Fase 9 — TraceBot flutuante, conversa única e cota semanal

Revisão de 16/12 ([`spec.md`](./spec.md) §5, [`plano.md`](./plano.md) §5 e [`design.md`](./design.md) §4.6). As tarefas seguem as mesmas regras: o teste listado é escrito primeiro, roda e falha, e só depois vem a implementação. Os testes `*.browser.test.js` rodam com `AUDITTRACE_BROWSER_BIN` apontando para o Chrome; sem a variável, eles são pulados e o roteiro manual cobre os mesmos passos.

> **Execução (16 e 17/12/2026):** todas concluídas, uma por commit, com a saída de cada teste falhando registrada em [`revisao.md`](./revisao.md#fase-9-antes-de-cada-implementação-testes-falhando). T28 `50d286d` · T29 `400ee1c` · T30 `242f3e5` · T31 `a8a380c` · T32 `867dcbc` · T33 `8fe0b53` · T34 `11788e6` · T35 `4e9f0a1` · T36 `424cd82` · T37 no commit de documentação que fecha a fase. Dois ajustes em relação ao plano: na T33, o `AgentPanel.jsx` nasceu só como casca (título e semântica de diálogo não modal) e recebeu a conversa na T34; na T36, a preparação da API virou uma promessa única por carregamento da página, para não repetir as chamadas quando o painel é montado de novo (`revisao.md`, C7).

### T28 — Cota semanal no `limiter`

- **CA:** CA6.4, CA6.9, CA6.10
- **Depende de:** T05
- **Arquivos:** `BE/limiter.js`, `BE/limiter.test.js`, `src/backend/.env.example`
- **Teste que deve falhar antes** (`BE/limiter.test.js`):
  - "weekly quota counts per client and starts the window on the first committed question"
  - "weekly quota resets seven days after the first counted question"
  - "getQuota reads remaining and resetsAt without debiting"
  - "configures the weekly limit from AGENT_WEEKLY_LIMIT with a default of 150"
- **Como verificar:** `cd src/backend && node --test --test-name-pattern="weekly|getQuota" src/features/agent/limiter.test.js`
- **Pronto quando:** a cota por sessão de 30 não existe mais; a cota semanal é contada por `clientId`, só no `commit()`, com janela de 7 dias a partir do primeiro débito; IP e teto global continuam iguais.

### T29 — Contrato HTTP da cota semanal

- **CA:** CA6.3, CA6.4, CA6.7, CA6.10
- **Depende de:** T28
- **Arquivos:** `BE/agentController.js`, `BE/agentRoutes.js`, `BE/index.js`, `BE/agentRoutes.test.js`, `BE/evaluation.test.js` (cabeçalho), `src/backend/src/shared/http/apiResponses.js` (se o código novo precisar de status)
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "POST requires X-Agent-Client and returns the weekly remaining and resetsAt"
  - "blocks a client after the weekly limit with AGENT_WEEKLY_LIMIT and resetsAt" (substitui "blocks a session after 30 successful responses")
  - "a new conversation from the same client keeps the weekly count"
  - "GET quota returns the weekly quota without calling the LLM or debiting"
- **Como verificar:** `cd src/backend && node --test src/features/agent/agentRoutes.test.js src/features/agent/evaluation.test.js`
- **Pronto quando:** `X-Agent-Session` foi trocado por `X-Agent-Client` em todo o backend, o log usa o hash do código do navegador e os 30 casos da avaliação continuam passando.

### T30 — Código anônimo do navegador e cliente da API

- **CA:** CA6.3, CA6.10, CA9.3
- **Depende de:** T29 (contrato)
- **Arquivos:** `FE/services/agentClientId.js` (novo), `FE/services/agentApi.js`, `FE/contracts.js`, `src/frontend/test/agent.test.js`
- **Teste que deve falhar antes** (`src/frontend/test/agent.test.js`):
  - "agent client ID is created once in localStorage and reused"
  - "agent API sends the client header, JSON request and a 60-second timeout" (substitui a versão com o cabeçalho de sessão)
  - "agent quota API returns limit, remaining and resetsAt"
- **Como verificar:** `node --test --test-name-pattern="agent (client ID|API|quota API)" src/frontend/test/agent.test.js`
- **Pronto quando:** o código fica em `localStorage` (`audittrace-agent-client`), não carrega `actorId` e é enviado como `X-Agent-Client`.

### T31 — Store com conversa única e "Reiniciar sessão"

- **CA:** CA5.1, CA5.2, CA5.3, CA5.4, CA6.10
- **Depende de:** T30
- **Arquivos:** `FE/storeFactory.js`, `FE/agentStore.js`, `src/frontend/test/agent.test.js`
- **Teste que deve falhar antes** (`src/frontend/test/agent.test.js`):
  - "agent store keeps a single conversation and the server quota in sessionStorage"
  - "resetSession clears the conversation, creates a new conversation ID and keeps the client ID"
  - "agent store clears the conversation when the identity changes and keeps the client ID"
  - Saem "agent store caps conversations at five and reuses an empty conversation" e "a question in conversation B only receives conversation B history".
- **Como verificar:** `node --test --test-name-pattern="agent store|resetSession" src/frontend/test/agent.test.js`
- **Pronto quando:** não há lista de conversas nem limite de 5; `isOpen` e `activity` existem no store e não são persistidos.

### T32 — Apresentação da cota semanal

- **CA:** CA6.3, CA6.4, CA6.11
- **Depende de:** T30
- **Arquivos:** `FE/quotaPresentation.js` (novo), `src/frontend/test/agent.test.js`
- **Teste que deve falhar antes** (`src/frontend/test/agent.test.js`):
  - "quota counter shows remaining, limit and renewal in days"
  - "quota counter before the first question shows 150 of 150 without renewal"
  - "weekly limit notice includes the renewal and the counter warns at 15 or fewer"
- **Como verificar:** `node --test --test-name-pattern="quota counter|weekly limit notice" src/frontend/test/agent.test.js`
- **Pronto quando:** as funções são puras, recebem `now` e cobrem singular ("1 dia") e plural.

### T33 — Botão flutuante, carregamento sob demanda e fim da rota `/agent`

- **CA:** CA10.1, CA10.9, CA10.10
- **Depende de:** T31
- **Arquivos:** `FE/components/AgentLauncher.jsx` (novo), `FE/index.js`, `src/frontend/src/app/layouts/SharedLayout.jsx`, `src/frontend/src/app/App.jsx`, `src/frontend/src/app/layouts/navigation.js`, `FE/pages/AgentPage.jsx` (removido), `src/frontend/test/agent.test.js`, `src/frontend/test/agentPanel.browser.test.js` (novo)
- **Teste que deve falhar antes:**
  - `agent.test.js` → "agent launcher renders the Trace button with the tooltip and no panel before the first click"
  - `agent.test.js` → "navigation has no agent item and /agent falls to the not found page"
  - `agentPanel.browser.test.js` → "nenhuma requisição ao assistente acontece antes do primeiro clique"
  - `agentPanel.browser.test.js` → "o botão aparece nas telas do sistema e não no site público"
- **Como verificar:** `node --test src/frontend/test/agent.test.js` e, com o Chrome, `AUDITTRACE_BROWSER_BIN=<chrome> node --test src/frontend/test/agentPanel.browser.test.js`
- **Pronto quando:** o botão não importa `agentApi` nem o painel; o painel é carregado com `React.lazy` no primeiro clique.

### T34 — Painel: cabeçalho, conversa e "Reiniciar sessão"

- **CA:** CA5.4, CA5.5, CA6.1–CA6.4, CA7.1–CA7.4, CA9.1, CA10.2
- **Depende de:** T32, T33
- **Arquivos:** `FE/components/AgentPanel.jsx` (novo, a partir de `AgentPage.jsx`), `FE/components/AgentMessage.jsx` (avatar), `src/frontend/test/agent.test.js`, `src/frontend/test/agentPanel.browser.test.js`
- **Teste que deve falhar antes:**
  - `agent.test.js` → "agent panel header shows TraceBot, the Trace avatar, Minimizar and Reiniciar sessão without session badges"
  - `agentPanel.browser.test.js` → "Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga"
- **Como verificar:** os dois arquivos acima e o roteiro manual (envio, skeleton, erro, "Tentar novamente", sugestões).
- **Pronto quando:** o painel reaproveita envio, erro e nova tentativa da página antiga, sem os selos "Somente leitura" e "Sessão".

### T35 — Painel não modal, rolagem, Minimizar e celular

- **CA:** CA5.1, CA10.3, CA10.4, CA10.5, CA10.6, CA10.7, CA10.8
- **Depende de:** T34
- **Arquivos:** `FE/components/AgentPanel.jsx`, `FE/components/AgentLauncher.jsx`, `src/frontend/test/agentPanel.browser.test.js`
- **Teste que deve falhar antes** (`agentPanel.browser.test.js`):
  - "o painel não bloqueia a página e continua aberto com a conversa ao trocar de tela"
  - "a roda do mouse sobre as mensagens rola a conversa" (o bug que originou a mudança)
  - "Minimizar e Esc devolvem o foco ao botão sem apagar a conversa"
  - "o botão mostra carregamento e depois resposta nova quando o painel está minimizado"
  - "em 640 px o painel ocupa a tela inteira"
- **Como verificar:** `AUDITTRACE_BROWSER_BIN=<chrome> node --test src/frontend/test/agentPanel.browser.test.js`
- **Pronto quando:** os cinco testes passam no Chrome e o roteiro manual confirma o visual.

### T36 — Aquecimento da API e leitura da cota na primeira abertura

- **CA:** CA6.3, CA7.5
- **Depende de:** T34
- **Arquivos:** `FE/components/AgentPanel.jsx` (uso de `shared/api/apiReadiness.js` e `getAgentQuota`), `src/frontend/test/agentPanel.browser.test.js`
- **Teste que deve falhar antes:** `agentPanel.browser.test.js` → "a primeira abertura aquece a API e mostra a cota antes da primeira pergunta"
- **Como verificar:** o teste acima; no roteiro manual, com o backend frio, "Preparando o assistente…" aparece e o campo fica desabilitado até a API responder.
- **Pronto quando:** a checagem roda uma vez por sessão, na primeira abertura, e não ao carregar as telas.

### T37 — Rastreabilidade, revisão e evidência da Fase 9

- **CA:** todos os alterados ou novos da revisão de 16/12
- **Depende de:** T28–T36
- **Arquivos:** `../docs/agent-acceptance-traceability.md`, `../docs/revisao.md`, `README.md`
- **Teste que deve falhar antes:** — (tarefa de documentação e revisão)
- **Como verificar:**
  1. Todo CA novo ou alterado da spec aparece na tabela com teste ou passo do roteiro, e CA2.2 e H4 aparecem como removidos.
  2. `revisao.md` registra a conversa única (5 conversas sem justificativa no PRD), a cota semanal e a ressalva da contagem em memória.
  3. `npm test`, o teste de navegador com `AUDITTRACE_BROWSER_BIN`, `npm run lint` e `npm run format:check` passam, com as saídas na Evidência.
  4. O grep de T27 continua vazio.
- **Pronto quando:** os quatro itens estão feitos.

---

## Fase 10 — RAG real com Gemini, busca híbrida e modo básico

Revisão de 17/12 ([`spec.md`](./spec.md) H11 e CA9.4, [`plano.md`](./plano.md) §6). Mesmas regras das fases anteriores: teste primeiro, falhando, depois a implementação. **Nenhum teste automatizado usa rede**: o `fetch` e o embedder são injetados. Só a T44 (gerar o índice) e a avaliação ao vivo da T51 chamam a API, e exigem `GEMINI_API_KEY`.

> **Decisões aprovadas em 17/12/2026** ([`revisao.md`](./revisao.md#rag-com-gemini-decisões-aprovadas), D3 a D6): camada gratuita do Gemini com o aviso de CA9.4 (D-RAG-1), índice JSON versionado no lugar do ChromaDB, modelo só em `GEMINI_MODEL` e desconto normal no modo básico. Não há mais bloqueio para a T47.
>
> **Fase RED (17/12/2026):** os testes de T38 a T52 foram escritos antes de qualquer implementação e falham pelo motivo esperado (módulo ou comportamento ausente). As saídas estão em [`revisao.md`](./revisao.md#fase-10-antes-da-implementação-testes-falhando). Os testes de módulos novos importam o módulo dentro do próprio teste (`await import(...)`), para que um módulo ausente derrube só aquele teste e não o arquivo inteiro.
>
> **Fase GREEN e T53 (17/12/2026):** T38 a T53 concluídas. A fase RED está no commit `d1b3b5c`; a implementação e a T53 estão num único commit, a pedido da dupla. O índice da T44 foi gerado pela dupla com `npm run agent:index` (17 trechos, `gemini-embedding-001`, 768 dimensões), e a avaliação ao vivo da T51 rodou com `gemini-3.5-flash-lite`. O corte `AGENT_MIN_SIMILARITY` ficou em 0,55. Três ajustes em relação ao plano: (1) três testes de rota que já existiam passaram a esperar o campo `mode` na resposta e os campos `mode`, `retrieval` e `fallbackReason` no log; (2) entrou `GEMINI_THINKING_BUDGET`, opcional, para limitar o "pensamento" dos modelos que o aceitam; (3) a avaliação ao vivo ganhou diagnóstico (motivo do modo básico e código HTTP do Gemini), usado para escolher o modelo. Evidência em [`revisao.md`](./revisao.md#fase-10-depois-da-implementação).

### T38 — Configuração do Gemini, carregamento do `.env` e seleção de provedor

- **CA:** CA11.4
- **Depende de:** T37
- **Arquivos:** `BE/agentConfig.js` (novo, `readAgentConfig`), `BE/llmAdapter.js` (`getLlmProviderName`), `src/backend/package.json` (scripts), `src/backend/.env.example`, `BE/llm.test.js`
- **Teste que deve falhar antes** (`BE/llm.test.js`):
  - "selects gemini when GEMINI_API_KEY is set and basic otherwise, in demo and outside demo"
  - "LLM_PROVIDER=basic forces basic mode even with a key"
  - "requires GEMINI_MODEL when the gemini provider is selected"
  - "rejects invalid AGENT_MIN_SIMILARITY, AGENT_EMBEDDING_DIMENSIONS and AGENT_CHUNK_MAX_CHARS"
  - "backend scripts load the root and backend .env files and .env.example documents Gemini"
  - Teste existente reescrito: "uses the basic answerer without a key, in demo or not, and rejects unsupported providers" (antes, a falta de provedor fora do modo demo lançava erro)
- **Como verificar:**
  - `cd src/backend && node --test --test-name-pattern="selects gemini|forces basic|GEMINI_MODEL|AGENT_MIN" src/features/agent/llm.test.js`
  - `dev`, `dev:demo`, `start` e `start:demo` usam `--env-file-if-exists=../../.env --env-file-if-exists=.env`; `.env.example` lista as variáveis do plano §6.8 sem valores de chave, e `LLM_API_KEY` não aparece mais.
- **Pronto quando:** a falta de chave nunca derruba o boot; ela só seleciona o modo básico e escreve um aviso único no log.

### T39 — Chunking com `chunkId`, `contentHash` e texto de embedding

- **CA:** CA11.8
- **Depende de:** T38
- **Arquivos:** `BE/knowledgeBase.js`, `BE/agent.test.js`
- **Teste que deve falhar antes** (`BE/agent.test.js`):
  - "each section gets a stable chunkId and a contentHash of its embedding text"
  - "embedding text prefixes the document id, title, section title and refs"
  - "sections longer than AGENT_CHUNK_MAX_CHARS are split by paragraph and keep the heading"
  - "changing a section text changes only its contentHash"
- **Como verificar:** `cd src/backend && node --test --test-name-pattern="chunkId|embedding text|AGENT_CHUNK|contentHash" src/features/agent/agent.test.js`
- **Pronto quando:** os campos atuais dos trechos (`id`, `title`, `kind`, `refs`, `route`, `text`) não mudam, e os testes de BM25 e os 30 casos de avaliação continuam verdes.

### T40 — Cliente HTTP do Gemini e classificação de erros

- **CA:** CA11.5, CA11.7
- **Depende de:** T38
- **Arquivos:** `BE/geminiClient.js` (novo), `BE/gemini.test.js` (novo), `BE/fixtures/gemini/*.json` (respostas gravadas, sem chave)
- **Teste que deve falhar antes** (`BE/gemini.test.js`):
  - "sends the key only in the x-goog-api-key header, never in the URL"
  - "maps 429 RESOURCE_EXHAUSTED to ProviderQuotaError with retryAfterMs from RetryInfo"
  - "maps API_KEY_INVALID, 401, 403 and unknown model 404 to ProviderAuthError"
  - "maps 500, 503 and network failures to ProviderTransientError"
  - "propagates AbortSignal as AbortError"
  - "error messages and causes never contain the API key"
- **Como verificar:** `cd src/backend && node --test src/features/agent/gemini.test.js`
- **Pronto quando:** é o único módulo que conhece a URL base e a chave, e recebe `fetch` por injeção.

### T41 — Embedder Gemini e embedder determinístico de teste

- **CA:** CA11.1, CA11.2
- **Depende de:** T40
- **Arquivos:** `BE/embedder.js` (novo), `BE/gemini.test.js`
- **Teste que deve falhar antes** (`BE/gemini.test.js`):
  - "embedDocuments uses batchEmbedContents with RETRIEVAL_DOCUMENT in batches of at most 100"
  - "embedQuery uses RETRIEVAL_QUERY and the configured outputDimensionality"
  - "returned vectors are L2-normalized"
  - "deterministic embedder returns the same normalized vector for the same text"
- **Como verificar:** `cd src/backend && node --test --test-name-pattern="embed" src/features/agent/gemini.test.js`
- **Pronto quando:** `createGeminiEmbedder({ client, model, dimensions })` e `createDeterministicEmbedder({ dimensions })` expõem a mesma interface `{ embedDocuments, embedQuery }`.

### T42 — Vector store em disco

- **CA:** CA11.8
- **Depende de:** T39, T41
- **Arquivos:** `BE/vectorStore.js` (novo), `BE/vectorStore.test.js` (novo)
- **Teste que deve falhar antes** (`BE/vectorStore.test.js`):
  - "loads a valid index, rejects a malformed one and treats a different model or dimensions as fully stale" (modelo ou dimensão diferentes não derrubam o boot: o índice inteiro fica obsoleto, como no plano §6.8)
  - "search returns chunks by cosine similarity above minSimilarity, best first, honoring limit"
  - "chunks whose contentHash differs from the knowledge base are reported as stale and never returned"
  - "a missing index file yields an empty store and lexical-only mode instead of throwing"
  - "writeIndex writes atomically through a temporary file"
- **Como verificar:** `cd src/backend && node --test src/features/agent/vectorStore.test.js`
- **Pronto quando:** a interface é `{ search(vector, { limit, minSimilarity }), size, staleChunkIds }`, sem nenhuma dependência nova, e a revisão confirma que só lê o arquivo do índice.

### T43 — Script de ingestão `agent:index` e modo `--check`

- **CA:** CA11.8
- **Depende de:** T42
- **Arquivos:** `src/backend/scripts/buildAgentIndex.js` (novo), `src/backend/package.json` e `package.json` da raiz (`agent:index`), `BE/vectorStore.test.js`
- **Teste que deve falhar antes** (`BE/vectorStore.test.js`, com embedder determinístico e diretório temporário):
  - "agent:index embeds only new or changed chunks and reuses unchanged vectors"
  - "agent:index without GEMINI_API_KEY exits with a clear message and keeps the existing index"
  - "agent:index --check exits 1 listing stale and missing chunkIds without network"
  - "agent:index is available from the backend and the monorepo root"
- **Como verificar:** `cd src/backend && node --test --test-name-pattern="agent:index" src/features/agent/vectorStore.test.js`
- **Pronto quando:** o script reaproveita `loadKnowledgeBase()` e nunca apaga o índice existente quando falha.

### T44 — Índice versionado e teste de sincronia

- **CA:** CA11.8
- **Depende de:** T43
- **Arquivos:** `BE/knowledge-index/vectors.json` (gerado), `BE/vectorIndex.test.js` (novo)
- **Teste que deve falhar antes** (`BE/vectorIndex.test.js`): "the committed vector index matches the knowledge base, model and dimensions" (falha enquanto o arquivo não existe)
- **Como verificar:**
  - Com a chave no `.env`: `npm run agent:index`; depois `npm test`.
  - Editar uma seção de `R01.md` sem regenerar e confirmar que o teste fica vermelho listando o `chunkId`; desfazer.
- **Pronto quando:** o arquivo tem `model: gemini-embedding-001`, `dimensions: 768`, um vetor por trecho, e não contém nada além dos campos do plano §6.3.

### T45 — Busca híbrida com fusão RRF e degradação para BM25

- **CA:** CA11.1, CA11.2, CA3.1
- **Depende de:** T44
- **Arquivos:** `BE/hybridRetriever.js` (novo), `BE/agent.test.js`
- **Teste que deve falhar antes** (`BE/agent.test.js`, com embedder determinístico ou vetores fixos):
  - "hybrid retrieval finds a chunk that only matches by vector"
  - "hybrid retrieval keeps exact code matches from BM25 first (R03, A.5.19)"
  - "RRF merges both rankings and returns at most five chunks"
  - "returns no chunks when neither BM25 nor vector passes the cut"
  - "falls back to BM25 only and reports retrieval lexical when embedQuery fails or times out after 5 s"
- **Como verificar:** `cd src/backend && node --test --test-name-pattern="hybrid|RRF|falls back to BM25" src/features/agent/agent.test.js`
- **Pronto quando:** devolve `{ chunks, retrieval: 'hybrid' | 'lexical' }`, e os trechos têm o mesmo formato que o controller usa hoje.

### T46 — Guarda de controle ISO ausente antes da busca

- **CA:** CA3.4, CA11.9
- **Depende de:** T38
- **Arquivos:** `BE/agentController.js`, `BE/agentRoutes.test.js`
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "an ISO control absent from every refs is refused without calling the embedder or the LLM" (`A.8.24`, `A.5.99`)
  - "an ISO control present in refs still reaches retrieval" (`A.5.3`)
- **Como verificar:** `cd src/backend && node --test --test-name-pattern="ISO control" src/features/agent/agentRoutes.test.js`
- **Pronto quando:** a lista de controles válidos é derivada dos `refs` carregados, sem lista fixa no código, e a guarda de "regra 5" continua igual.

### T47 — Adaptador de geração Gemini

- **CA:** CA11.3, CA8.2, CA1.3
- **Depende de:** T40 (D-RAG-1 aprovada em 17/12)
- **Arquivos:** `BE/geminiLlmAdapter.js` (novo), `BE/llmAdapter.js` (fábrica), `BE/gemini.test.js`
- **Teste que deve falhar antes** (`BE/gemini.test.js`):
  - "request has systemInstruction, maps assistant to model, and has no tools or toolConfig"
  - "request asks for JSON with the answer, sourceIds, coverage and suggestedRoute schema"
  - "returns the concatenated text and usage from usageMetadata"
  - "a blocked or empty candidate becomes text that the validator turns into the default refusal"
  - "actorId and identity fields never appear in the request body"
- **Como verificar:** `cd src/backend && node --test --test-name-pattern="request|usageMetadata|blocked|actorId" src/features/agent/gemini.test.js`
- **Pronto quando:** implementa a mesma porta `generate({ system, messages, signal })` e passa pelo `responseValidator` sem nenhuma mudança nele.

### T48 — Modo básico (`basicAnswerer`)

- **CA:** CA11.4
- **Depende de:** T38
- **Arquivos:** `BE/basicAnswerer.js` (renomeado de parte de `llmAdapter.js`), `BE/llmAdapter.js`, `BE/llm.test.js`, `BE/evaluation.test.js`
- **Teste que deve falhar antes** (`BE/llm.test.js`):
  - "basic answerer builds an extractive answer with sources from the retrieved chunks"
  - "createFakeLlmAdapter remains an alias of the basic answerer for existing tests"
- **Como verificar:** `cd src/backend && node --test src/features/agent/llm.test.js src/features/agent/evaluation.test.js`
- **Pronto quando:** os 30 casos da avaliação passam sem alteração em modo básico.

### T49 — Controller: provedor, modo básico, cooldown, `mode` e `/health`

- **CA:** CA11.4, CA11.5, CA11.6, CA11.7, CA6.5, CA6.6, CA9.2
- **Depende de:** T45, T46, T47, T48
- **Arquivos:** `BE/agentController.js`, `BE/agentRoutes.js`, `BE/providerState.js` (novo), `BE/index.js` (JSDoc com `mode`), `BE/agentRoutes.test.js`
- **Teste que deve falhar antes** (`BE/agentRoutes.test.js`):
  - "without a key the answer comes in basic mode with sources, mode basic and one question debited"
  - "a 429 from generation answers in basic mode, debits one question and starts the cooldown"
  - "during cooldown the provider is not called and the answer comes in basic mode"
  - "after the cooldown the next question calls the provider again"
  - "an invalid key answers in basic mode and logs provider_auth_error"
  - "a 503 from generation is retried once and then returns AGENT_PROVIDER_ERROR without debit"
  - "an embedding failure answers with lexical retrieval and the AI still generates"
  - "health reports provider, model, mode, retrieval and vector index without the key"
  - "logs include mode, retrieval and fallbackReason and never the question, answer or key"
- **Como verificar:** `cd src/backend && node --test src/features/agent/agentRoutes.test.js`
- **Pronto quando:** a tabela do plano §6.6 está coberta linha a linha, e a ordem do fluxo continua: validação → reserva → guardas → busca → teto global → geração → validação → débito → log.

### T50 — Frontend: avisos de modo básico e de serviço externo

- **CA:** CA9.4, CA11.4, CA11.5
- **Depende de:** T49 (campo `mode`)
- **Arquivos:** `FE/contracts.js`, `FE/components/AgentMessage.jsx`, `FE/components/AgentPanel.jsx`, `src/frontend/test/agent.test.js`
- **Teste que deve falhar antes** (`src/frontend/test/agent.test.js`):
  - "a basic-mode answer with content shows the notice without AI"
  - "a basic-mode refusal does not show the notice without AI"
  - "the privacy notice says questions are processed by an external AI service"
- **Como verificar:** `node --test --test-name-pattern="basic-mode|privacy notice" src/frontend/test/agent.test.js` e o roteiro manual §11.
- **Pronto quando:** o aviso usa a mesma área visual do aviso de resposta parcial e nenhum outro texto do painel muda.

### T51 — Avaliação de paráfrases e calibração do corte

- **CA:** CA11.1, CA11.2, CA11.9
- **Depende de:** T49
- **Arquivos:** `BE/evaluation.test.js`, `BE/evaluation.live.js` (novo, fora do `npm test`), `package.json` da raiz (`agent:eval:live`)
- **Teste que deve falhar antes** (`BE/evaluation.test.js`, com vetores fixos por pergunta): "paraphrase cases reach the expected rule through the vector side" e "absent rules and controls are refused even with similar vectors"
- **Como verificar:**
  - `npm test` (casos determinísticos).
  - Com a chave: `npm run agent:eval:live`, que imprime acerto no top 3 e na fonte citada para as 12 paráfrases e as 6 perguntas fora da base. Meta do plano §6.11: 11 de 12 e 6 de 6.
- **Pronto quando:** o valor final de `AGENT_MIN_SIMILARITY` e a saída da avaliação ao vivo estão registrados na Evidência da T53.

### T52 — Deploy e documentação de uso

- **CA:** CA11.4 (deploy sem chave continua funcionando)
- **Depende de:** T49
- **Arquivos:** `render.yaml`, `README.md`, `src/backend/.env.example`
- **Teste que deve falhar antes:** `src/backend/test/infrastructure.test.js` → "render.yaml declares GEMINI_API_KEY as a secret without a value"
- **Como verificar:** `node --test src/backend/test/infrastructure.test.js`; ler o README: como obter a chave no AI Studio, onde colocá-la, `npm run agent:index` ao editar a base, e o que é o modo básico.
- **Pronto quando:** `render.yaml` tem `GEMINI_API_KEY` com `sync: false` e `GEMINI_MODEL`, e nenhum arquivo versionado contém uma chave (`git grep -n "AIza"` vazio).

### T53 — Rastreabilidade, revisão e evidência da Fase 10

- **CA:** H11 e CA9.4
- **Depende de:** T50, T51, T52
- **Arquivos:** `../docs/agent-acceptance-traceability.md`, `../docs/revisao.md`, `../docs/constituicao.md` (texto do princípio 5, se a revisão concordar)
- **Teste que deve falhar antes:** — (tarefa de documentação e revisão)
- **Como verificar:**
  1. As linhas de CA9.4 e CA11.1–CA11.9 deixam o status "planejado" e apontam para os testes reais.
  2. `revisao.md` registra D-RAG-1, a escolha do vector store (Chroma × JSON) e o valor calibrado do corte.
  3. A revisão arquitetural do plano §6.11 está feita, e o grep de T27 continua vazio.
  4. `npm test`, `npm run lint` e `npm run format:check` passam, com as saídas na Evidência.
- **Pronto quando:** os quatro itens estão feitos.

---

## Ordem e dependências

```mermaid
flowchart LR
    T01 --> T02 & T03 & T09
    T04 --> T05 & T06
    T07 --> T08
    T05 & T07 --> T10
    T03 & T10 --> T11
    T10 --> T12
    T08 & T09 & T11 --> T13
    T13 --> T14 & T15 & T16 & T17
    T05 & T06 --> T17
    T11 & T12 & T14 & T15 & T16 & T17 --> T18
    T10 --> T19
    T19 --> T20 & T22
    T20 --> T21
    T20 & T22 --> T23
    T23 --> T24 & T26
    T24 --> T25
    T18 & T21 & T25 & T26 --> T27
    T05 --> T28 --> T29 --> T30
    T30 --> T31 & T32
    T31 --> T33
    T32 & T33 --> T34
    T34 --> T35 & T36
    T27 & T35 & T36 --> T37
    T37 --> T38
    T38 --> T39 & T40 & T46 & T48
    T40 --> T41 & T47
    T39 & T41 --> T42 --> T43 --> T44 --> T45
    T45 & T46 & T47 & T48 --> T49
    T49 --> T50 & T51 & T52
    T50 & T51 & T52 --> T53
```

Na Fase 9, o backend (T28–T29) vem primeiro porque define o contrato; T31 e T32 podem ser feitas em paralelo.

As fases 1 a 3 podem ser feitas em paralelo. O frontend (T19 em diante) depende só do contrato definido em T10.

Na Fase 10, T46 (guarda de controle ISO ausente) e T48 (modo básico) não usam rede nem o índice e podem ser feitas logo depois da T38. A T47 é a única que espera a decisão D-RAG-1. O frontend (T50) depende só do campo `mode` definido na T49.
