# Plano técnico — TraceBot, o Assistente de regras

| Campo   | Valor                                                                 |
| :------ | :-------------------------------------------------------------------- |
| Produto | AuditTrace                                                            |
| Feature | TraceBot — Assistente de regras                                       |
| Data    | 2026-12-16 · revisado no mesmo dia para o painel flutuante (§5)       |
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

| Variável | Onde | Padrão | Uso |
| :--- | :--- | :--- | :--- |
| `LLM_PROVIDER` | backend | `fake` (`.env.example`) | Implementação do adaptador |
| `LLM_API_KEY` | backend | vazio | Chave do provedor; nunca com prefixo `VITE_` |
| `AGENT_WEEKLY_LIMIT` | backend | `150` | Cota semanal por navegador |
| `AGENT_IP_LIMIT_PER_HOUR` | backend | `60` | Cota por IP |
| `AGENT_GLOBAL_DAILY_LIMIT` | backend | `500` | Teto diário de chamadas ao LLM |

Valores inválidos (não inteiros ou menores que 1) falham na criação do `limiter`.

### 1.7 Dependências

Nenhuma dependência nova no backend. No frontend, `react-markdown` já era dependência do projeto antes do Assistente (princípio 5 da [constituição](./constituicao.md)). O BM25 é implementado em código próprio (menos de 100 linhas), sem biblioteca de busca.

---

## 2. Ordem de execução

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

---

## 5. Revisão de 2026-12-16 — TraceBot flutuante

A spec passou da página `/agent` para o painel flutuante TraceBot, com uma conversa por sessão e cota de 150 perguntas a cada 7 dias (spec §5). Mudaram neste plano: a direção (§1.1), o `limiter` (§1.2), o contrato com `X-Agent-Client`, `resetsAt`, `AGENT_WEEKLY_LIMIT` e `GET /api/agent/quota` (§1.3), os módulos do frontend (§1.5), a configuração (§1.6), as etapas 11 a 14 (§2), os testes (§3.1) e os riscos (§4). As decisões e alternativas estão em [`design.md`](./design.md) §4.6.
| Detecção de pedido de ação por palavras-chave | Falso positivo recusa uma pergunta legítima | Lista restrita a verbos imperativos e construções "pode/quero que + verbo"; coberta por casos de avaliação |
| Vazamento de dados pessoais ao provedor | Privacidade | Aviso na tela; `actorId` não é enviado; logs sem texto; provedor real só com não uso para treinamento (princípio 3) |
| Base editada com frontmatter inválido | Feature quebrada em produção | Validação no boot derruba a inicialização, e a falha aparece no CI antes do deploy |
