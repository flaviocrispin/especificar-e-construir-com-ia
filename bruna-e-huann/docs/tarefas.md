# Tarefas — Assistente de regras (`/agent`)

| Campo   | Valor                                                     |
| :------ | :-------------------------------------------------------- |
| Produto | AuditTrace                                                |
| Feature | Assistente de regras                                      |
| Data    | 2026-12-16                                                |
| Autores | Bruna e Huann                                             |
| Origem  | [`plano.md`](./plano.md) · [`spec.md`](./spec.md)          |

## Como usar esta lista

- Cada tarefa cabe numa revisão de **5 minutos**: poucos arquivos, um comportamento, testes nomeados.
- **Teste que deve falhar antes** é o teste escrito primeiro. Ele falha antes da implementação e passa depois.
- Os caminhos são relativos a `bruna-e-huann/auditTrace/`, e os comandos rodam nessa pasta.
- Abreviações: `BE` = `src/backend/src/features/agent/`; `FE` = `src/frontend/src/features/agent/`.
- Para rodar só um teste: `node --test --test-name-pattern="<trecho do nome>" <arquivo>`.
- Todo commit cita a tarefa (`T<n>`) e segue Conventional Commits (Constituição 6.3).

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
  - Ler os arquivos: só dados fictícios (INV-10), referências `A.5.3`, `A.5.19`, `A.5.21` e `A.8.15`, e `route: /politicas-e-padroes`.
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
- **Pronto quando:** qualquer resposta fora do formato, com fonte desconhecida ou sem fonte vira `DEFAULT_REFUSAL` (INV-09).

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

- **CA:** CA3.1, CA6.5, CA7.1, CA7.2, CA7.3, CA7.4
- **Depende de:** T24
- **Arquivos:** `FE/pages/AgentPage.jsx` (`submitQuestion`, skeleton, estado de erro, "Tentar novamente", envio por sugestão, `getRefusalKind`)
- **Teste que deve falhar antes:** `src/frontend/test/agent.test.js` → "agent API sends the session header, JSON request and a 60-second timeout" (timeout do cliente)
- **Como verificar** (roteiro manual, passo 6):
  1. Durante a requisição, aparece o skeleton no lugar da resposta.
  2. Com o backend parado ou acima de 60 s, aparece a mensagem de erro com "Tentar novamente".
  3. O botão reenvia a mesma pergunta sem redigitar, e o contador não diminui.
  4. Clicar numa sugestão da recusa envia a pergunta.
- **Pronto quando:** nenhuma falha é silenciosa (Constituição 4.5) e o reenvio usa o mesmo payload.

### T26 — Aquecimento da API ao abrir a página

- **CA:** CA7.5
- **Depende de:** T23
- **Arquivos:** `FE/pages/AgentPage.jsx` (uso de `shared/api/apiReadiness.js` ao montar)
- **Teste que deve falhar antes:** `src/frontend/test/apiReadiness.browser.test.js` (comportamento do módulo compartilhado)
- **Como verificar:** com a aba Network aberta, entrar em `/agent` dispara a checagem de prontidão antes da primeira pergunta. Com o backend frio, a primeira pergunta espera a prontidão em vez de falhar de imediato.
- **Pronto quando:** abrir `/agent` aquece a API sem bloquear a digitação.

---

## Fase 8 — Rastreabilidade e revisão

### T27 — Tabela CA → teste e revisão de somente leitura

- **CA:** todos; INV-08, INV-09
- **Depende de:** T01–T26
- **Arquivos:** `../docs/agent-acceptance-traceability.md`
- **Teste que deve falhar antes:** — (tarefa de documentação e revisão)
- **Como verificar:**
  1. Todo CA da [`spec.md`](./spec.md) aparece na tabela com um teste automatizado ou um passo do roteiro manual.
  2. `grep -rnE "supabase|features/(purchases|alerts|suppliers|audit)" src/backend/src/features/agent --include=*.js` não encontra nada nos módulos de produção.
  3. `npm run test:backend`, `node --test src/frontend/test/agent.test.js`, `npm run lint` e `npm run format:check` passam.
- **Pronto quando:** a tabela está completa, o grep está vazio e a suíte está verde.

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
```

As fases 1 a 3 podem ser feitas em paralelo. O frontend (T19 em diante) depende só do contrato definido em T10.
