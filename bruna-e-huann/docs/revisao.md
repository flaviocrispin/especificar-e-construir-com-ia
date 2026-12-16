# Revisão — AuditTrace: Assistente de regras (`/agent`)

| Campo | Valor |
| :--- | :--- |
| Dupla | Bruna e Huann |
| Data | 16/12/2026 |
| Referências | [`spec.md`](./spec.md) · [`plano.md`](./plano.md) · [`tarefas.md`](./tarefas.md) · [`constitution.md`](./constitution.md) |

Este documento registra as decisões em que a dupla discordou do que o agente de IA produziu, corrigiu algo ou aceitou com ressalva. Cada item responde a três perguntas: **o que o agente propôs**, **o que fizemos** e **por quê**.

Os itens marcados como **em andamento** ainda não estão corrigidos. Quando o commit de correção entrar, eles recebem o teste e o hash do commit.

---

## Rejeitado

### R1. Spec, plano e tarefas escritos para a funcionalidade errada

- **O que o agente propôs:** ao pedirmos a spec, o plano e as tarefas (commit `792da97`), o agente escreveu tudo para os **prints das telas** do Assistente, e não para o próprio Assistente de regras. A spec dos prints ainda dizia "Substitui a spec de 15/12".
- **O que fizemos:** percebemos o erro pelo feedback do professor (`feedback-laboratorio.md`), que apontou que não havia spec SDD do `/agent`. Removemos a spec, o plano e as tarefas dos prints (commit `8f71c9d`) e escrevemos a spec do `/agent` a partir do PRD (commit `8688843`), seguida do plano e das tarefas.
- **Por quê:** a entrega do laboratório é o `/agent`. O trabalho dos prints resolvia uma pendência da Aula 04, mas tomou o lugar da spec da funcionalidade, que é a entrada das Aulas 08 e 09.

### R2. Script de prints com Playwright no lugar do protótipo exportado

- **O que o agente propôs:** em vez de exportar o HTML do protótipo do Claude Design, gerar um **print da tela real** para cada prancheta com um script em Playwright. Isso incluía cerca de 3 mil linhas (simulação da API, controle do relógio, 13 PNGs e testes próprios) e uma dependência nova.
- **O que fizemos:** exportamos o HTML do protótipo (commit `7eef069`) e removemos o script, os prints, os testes da captura e a especificação de interface que apontava para eles (commit `8f71c9d`).
- **Por quê:** o script nasceu da spec da funcionalidade errada (R1). Ao recomeçar pelo `/agent`, ele deixou de ter motivo: o HTML exportado já mostra os estados e as alternativas do protótipo, que era o que o feedback pedia. A remoção da especificação de interface foi intencional, porque o HTML a substitui.
- **Consequência registrada:** os testes de documentação em `docs/test/`, o script `test:prototipo` e o link do índice de prints no README ainda apontam para os arquivos removidos. Eles saem junto com esta limpeza (**em andamento**).

---

## Corrigido

### C1. Resposta sobre uma regra que não existe ("regra 5") — **em andamento**

- **O que o agente produziu:** no teste de clique, a pergunta "O que diz a regra 5?" recebeu uma resposta sobre a R04, em vez da recusa. Ao investigar, vimos que a busca da base aceita qualquer palavra em comum (`minScore = 0`), então "O que diz a regra 5?" traz trechos da R01 e da R04. A matriz de rastreabilidade marcava o critério como coberto por teste automatizado, e mesmo assim o erro passou.
- **O que fizemos:** escrevemos primeiro um teste que reproduz a pergunta e falha, e depois corrigimos até ele passar.
- **Por quê:** viola o CA1.3 e o CA3.4 da spec (sem base, o assistente recusa em vez de responder sobre outra regra), e a Constituição (INV-09): sem fonte, não há resposta.
- **Evidência:** teste `<nome do teste>` · commit `fix(agent): <resumo> (T<n>)` — *preencher quando a correção entrar.*

### C2. Código gerado que não passava em lint e formatação — **em andamento**

- **O que o agente produziu:** o código do `/agent` passava nos testes, mas `npm run lint` acusava 3 erros (variável `conversationId` sem uso em `agentController.js`, import `Input` sem uso e `setState` chamado dentro de um efeito em `AgentPage.jsx`). Além disso, `npm run format:check` apontava 26 arquivos fora do Prettier.
- **O que fizemos:** corrigimos os erros de lint e aplicamos o Prettier do projeto.
- **Por quê:** o nosso próprio plano (§3.1) e a Constituição (Artigo 4.4, item 8) exigem lint, formatação e testes verdes. Tínhamos aceitado o código só porque os testes passavam.
- **Evidência:** saída de `npm run lint` e `npm run format:check` sem erros · commit `fix(agent): <resumo> (T<n>)` — *preencher quando a correção entrar.*

### C3. Critério da spec dos prints que nunca seria verdadeiro

- **O que o agente propôs:** o CA1.1 da spec dos prints dizia que a pasta `telas/` teria "exatamente os 13 arquivos da lista de prints". Só que o próprio plano gerado colocava o índice `README.md` dentro dessa mesma pasta, que então teria 14 arquivos.
- **O que fizemos:** reescrevemos o critério para contar os 13 PNGs e citar o `README.md` à parte (commit `ec7e828`).
- **Por quê:** um critério que contradiz o plano nunca passa. Ele precisa ser verificável sem ambiguidade (Constituição 6.2, item 2).
- **Observação:** essa spec foi removida depois (R1), mas a correção mostra a revisão que fizemos no trabalho gerado.

---

## Aceito com ressalva

### A1. Spec do `/agent` aceita como o agente gerou

- **O que o agente propôs:** a spec do `/agent` (commit `8688843`), sem decisões técnicas, com jornadas, critérios em Dado/Quando/Então e fora do escopo. Ela também acrescentou critérios que o PRD não tinha (CA4.4, CA6.8, CA7.5 e H9).
- **O que fizemos:** aceitamos a spec sem alterações.
- **Por quê, e a ressalva:** a spec segue o formato pedido e não traz decisões técnicas. Por outro lado, **não fizemos a revisão frase por frase** que a aula recomenda, e a spec renumerou os critérios em relação ao PRD (ex.: recusar ações é CA8.1 na spec e CA8.3 no PRD). A matriz de rastreabilidade ainda usa a numeração do PRD e não cobre os critérios novos. **Pendente:** atualizar a matriz para a numeração da spec.

### A2. Critérios verificados só por roteiro manual

- **O que o agente propôs:** cobrir o contador de caracteres (CA6.1), o limite de 500 caracteres no campo (CA6.2), o carregamento (CA7.1), o timeout (CA7.2), o erro (CA7.3) e o "Tentar novamente" (CA7.4) só com o roteiro manual de `agent-acceptance-traceability.md`, sem teste automatizado.
- **O que fizemos:** mantivemos esses critérios no roteiro manual.
- **Por quê:** são estados visuais da tela. As regras por trás deles já têm teste automatizado no servidor: o limite de 500 caracteres é validado de novo no backend, e o teste de timeout e erro garante que a falha não desconta a cota. Testar a tela exigiria uma ferramenta de navegador, que é uma dependência nova (Artigo 3.2). A ressalva é que uma regressão visual nesses estados só é pega rodando o roteiro.

---

## Evidência

Saída completa, sem edição, executada em `bruna-e-huann/auditTrace/` em 16/12/2026, antes das correções C1 e C2. Depois delas, esta seção é substituída pela nova execução, com `npm run lint` e `npm run format:check`.

### Backend (inclui os testes do `/agent`)

```text
$ npm run test:backend

> test:backend
> npm run test --workspace=@audittrace/backend


> test
> node --test "src/**/*.test.js"

✔ official demo API serves one seeded catalog and linked governance records (299.0899ms)
✔ official API applies live R01 and R02; a new session restores both (114.352ms)
✔ default application mode remains distinct and cannot accept seeded services (17.1624ms)
✔ integrated demo rejects incomplete services rather than using defaults (9.4082ms)
✔ the HTTP controller reuses the evidence projection from the prepared alert service (22.4788ms)
✔ official demo API accepts an assessment after the operational clock advances (14.6054ms)
✔ fresh session contains only eight planned suppliers and twelve linked purchases (33.1001ms)
✔ assessments, R03, R04, convergence, cycle and isolated node reflect service rules (17.5307ms)
✔ historical alerts and audit remain linked; reserved R01 and R02 stay untouched until presentation (28.9856ms)
✔ operational supplier clock advances independently from scenario dates (5.9116ms)
✔ R01 and R02 execute on a disposable instance and a fresh instance resets all effects (16.6165ms)
✔ loads validated rules and ISO reference sections from the knowledge base (6.9204ms)
✔ rejects invalid frontmatter and duplicate document IDs (7.874ms)
✔ rejects malformed or incomplete frontmatter and missing sections (5.314ms)
✔ BM25 ranks relevant Portuguese sections and honors limit and minimum score (8.0455ms)
✔ validates retriever inputs (0.5031ms)
✔ POST returns a grounded response, remaining quota, and structured logs without content (170.7076ms)
✔ logs invalid agent requests without including the submitted question (22.4828ms)
✔ returns the standard refusal without calling the LLM when retrieval has no match (17.7759ms)
✔ resolves a follow-up reference from the same conversation history (21.0396ms)
✔ debits a session question for out-of-scope, operational, and unsupported-standard refusals (32.6447ms)
✔ refuses requests to perform write actions without calling the LLM (25.1568ms)
✔ prompt injection cannot add tools or replace grounded fake output (14.1156ms)
✔ includes the permitted purchase route in operational-data refusals (10.0013ms)
✔ a generated refusal with no source consumes a session question (12.4588ms)
✔ rejects questions over 500 characters and keeps the failed request quota (14.7718ms)
✔ blocks a session after 30 successful responses with a friendly 429 (384.9283ms)
✔ trims history to the last ten exchanges before retrieval and generation (7.2539ms)
✔ enforces IP and global quotas from environment and reports the global cap in health (26.6826ms)
✔ returns 504 on timeout, aborts the provider, and releases session and IP reservations (36.39ms)
✔ provider errors do not debit the session question quota (9.3086ms)
✔ mounts and serves agent routes in standard and demo application compositions (20.4804ms)
✔ 30-case evaluation set matches expected sources and coverage with the fake adapter (583.2164ms)
✔ configures IP and global quotas from environment with documented defaults (5.6668ms)
✔ rejects invalid quota configuration at construction (1.0217ms)
✔ session and IP reservations are debited only when committed (1.5778ms)
✔ enforces the session quota including concurrent reservations (0.5878ms)
✔ counts actual LLM calls toward the global UTC-day cap and resets the next day (0.4337ms)
✔ selects the fake adapter by configuration and returns deterministic JSON (5.585ms)
✔ uses the fake adapter for demo without a key and rejects missing or unsupported providers (1.2928ms)
✔ fake adapter validates its inputs and honors an aborted signal (1.5568ms)
✔ fake adapter answers from retrieved text and marks only known coverage (1.853ms)
✔ fake adapter refuses unsupported standards and operational questions with internal routes (1.4219ms)
✔ maps cited source IDs to trusted frontmatter labels and retrieved text (1.0345ms)
✔ refuses malformed JSON, invalid shapes, unknown sources, and unsupported routes (1.9659ms)
✔ replaces full or partial answers without source IDs with the standard refusal (0.5ms)
✔ normalizes coverage none to a refusal and preserves only an allowed internal route (0.5742ms)
✔ rejects source IDs when no retrieved chunks were supplied (0.5545ms)
✔ src\features\alerts\alertFilters.test.js (126.35ms)
✔ src\features\alerts\alertQueue.test.js (133.7139ms)
✔ src\features\alerts\alertRoutes.test.js (776.8441ms)
✔ src\features\alerts\alerts.test.js (532.3444ms)
✔ src\features\alerts\supabaseAlertRepository.test.js (468.5038ms)
✔ src\features\audit\audit.test.js (406.3357ms)
✔ Supabase audit repository maps the target table and columns (3.9777ms)
✔ Supabase evidence repository maps evidence fields and table (3.7803ms)
✔ Supabase audit reads are ordered by the persisted sequence number (1.1489ms)
✔ Supabase audit findLast queries only the highest sequence number (0.571ms)
✔ Supabase audit findAll paginates beyond the PostgREST row limit (1.4238ms)
✔ Supabase repositories surface invalid rows and preserve unavailable errors (2.2015ms)
✔ GET /audit-events returns the documented success envelope (80.2536ms)
✔ GET /audit-events rejects unsupported and repeated query parameters (18.1156ms)
✔ GET /audit-events surfaces missing Supabase configuration as 503 (4.8987ms)
✔ a base vazia retorna centavos exatos, contagens zeradas e cobertura indefinida (3.52ms)
✔ agrega estados e preserva centavos acima do intervalo seguro do Number (9.8868ms)
✔ conta alertas registrados, associa fornecedores por entidade e separa as três classificações (18.6763ms)
✔ cobertura exige uma evidência existente com vínculo direto ao alerta e elimina duplicatas (0.9675ms)
✔ ordena datas reais com fuso, desempata por ID ou sequência e limita o recorte (0.71ms)
✔ API demonstrativa distingue permissão 403 de R02 409 e mantém a sessão (192.6587ms)
✔ guarda e consulta uma compra pelo ID (2.4875ms)
✔ lista as compras na ordem em que foram inseridas (1.5383ms)
✔ recusa um ID duplicado e preserva a primeira compra (3.8877ms)
✔ rejeição não permite que o retorno altere o registro armazenado (0.4987ms)
✔ API executa R02 e R01, preserva histórico e exige reaprovação (198.4352ms)
✔ API demonstrativa devolve erro padronizado para JSON malformado (16.9808ms)
✔ cadastra uma compra com ID e situação pendente (6.6465ms)
✔ recusa valores inválidos sem guardar uma compra (1.0932ms)
✔ recusa cadastro sem fornecedor (0.5647ms)
✔ consulta a fonte de fornecedores antes de criar compra integrada (0.6886ms)
✔ consulta uma compra pelo ID e avisa quando ela não existe (0.5629ms)
✔ lista as compras cadastradas pelo serviço (0.5273ms)
✔ bloqueia autoaprovação após persistir alerta e auditoria (1.0478ms)
✔ aprova uma compra quando o ator é diferente do solicitante (0.6517ms)
✔ R01 invalida aprovação, registra efeitos e permite nova aprovação (1.766ms)
✔ valor igual não invalida a aprovação nem gera alerta (0.7433ms)
✔ falha na auditoria descarta alteração, invalidação e alerta (0.8436ms)
✔ falha na auditoria da R02 não deixa alerta parcial nem aprovação (0.5285ms)
✔ editar compra pendente não dispara R01 (0.3129ms)
✔ R02 rejeita IDs com espaços sem normalização silenciosa (0.9916ms)
✔ limita centavos ao alcance positivo de numeric(12,2) (0.5655ms)
✔ preserva descrição e justificativa opcionais e expõe rastreabilidade real (1.0576ms)
✔ falha na criação do alerta não produz efeito parcial em R01 (0.6197ms)
✔ rejeição demonstrativa preserva histórico e registra decisão sem alerta (0.7573ms)
✔ falha de auditoria não deixa rejeição parcial no mock (0.5502ms)
✔ alternância demonstrativa preserva compras e aplica permissões no backend (1.4569ms)
✔ ator com dupla capacidade ativa R02; ator desconhecido é recusado (0.6689ms)
✔ exposes supplier and policy listings through the API envelope (69.8641ms)
✔ supports supplier CRUD and returns explicit validation errors (79.7031ms)
✔ records assessments and computes risk paths and cycles (66.3498ms)
✔ mantém envelopes oficiais em erros 400, 404 e 409 (32.0057ms)
✔ falha inesperada usa HTTP 500 sem expor detalhes internos (9.3274ms)
✔ repository recusa cadastro com identificador duplicado (9.2296ms)
✔ avaliações concorrentes recebem IDs distintos no repository assíncrono (4.4515ms)
✔ atualizações concorrentes de campos distintos são preservadas (1.9377ms)
✔ exclusão e inclusão concorrentes não deixam dependências órfãs (3.4744ms)
✔ exclusão anterior à inclusão rejeita vínculo ao fornecedor removido (1.9289ms)
✔ entradas ausentes e tipos inválidos retornam VALIDATION_ERROR (3.2912ms)
✔ serializa cadastros concorrentes e preserva IDs únicos (1.4645ms)
✔ serializa alterações concorrentes sem perder dependências (0.9441ms)
✔ finds direct and indirect risks and records each evidence path once (0.7458ms)
✔ detects reachable dependency cycles without looping (0.4419ms)
✔ DFS acadêmica: isolado, autoaresta, convergência e cadeia sem risco (0.5164ms)
✔ identificador de memória ignora IDs fora do padrão sem gerar NaN (0.2308ms)
✔ recusa exclusão de fornecedor referenciado por compras (0.3758ms)
✔ returns R03 for critical suppliers without a current assessment (0.4258ms)
✔ records an assessment score and classifies risk from five criteria (0.305ms)
✔ rejects invalid assessment input and self-dependency (0.5675ms)
✔ R01, R02 and FIFO review share purchases, alerts and the audit chain (485.7398ms)
✔ Alertas e Dashboard derivam disponibilidade da mesma evidência vinculada (149.2763ms)
✔ purchases use the demo supplier catalog and protect referenced suppliers (112.4267ms)
✔ supplier deletion waits for a concurrent purchase to confirm its reference (28.9326ms)
✔ a purchase concurrent with supplier deletion is rejected after deletion commits (30.7532ms)
✔ demo policies and supplier checks use the PR #38 catalog, assessment and DFS contracts (114.1901ms)
✔ R01 discards staged changes on a failed alert write and can retry (243.8868ms)
✔ R01 discards staged changes on a failed audit write and can retry (216.2646ms)
✔ R02 discards staged changes on a failed alert write and can retry (269.5609ms)
✔ R02 discards staged changes on a failed audit write and can retry (264.3364ms)
✔ the demo starts empty per app instance and requires explicit selection (115.5345ms)
✔ the FIFO snapshot holds the coordinator during concurrent creation (84.7257ms)
✔ the FIFO snapshot holds the coordinator during concurrent last-alert review (34.6981ms)
✔ dashboard waits for concurrent approval invalidation before reading the full snapshot (29.4343ms)
✔ failed dashboard reads return an API error and allow a later refresh (7.1196ms)
ℹ tests 132
ℹ suites 0
ℹ pass 132
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3243.8703
```

### Frontend do `/agent`

```text
$ node --test src/frontend/test/agent.test.js
✔ agent API sends the session header, JSON request and a 60-second timeout (1009.1581ms)
✔ agent API rejects malformed responses and a missing session ID (1.8178ms)
✔ agent health API returns the server health payload (0.5513ms)
✔ agent message renders markdown without raw HTML and restricts links to internal routes (25.819ms)
✔ agent store persists UUID session, conversations and server remaining (1.687ms)
✔ agent store caps conversations at five and reuses an empty conversation (0.6351ms)
✔ a question in conversation B only receives conversation B history (0.2681ms)
✔ agent store resets its session when the selected identity changes (0.4733ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1389.7593
```
