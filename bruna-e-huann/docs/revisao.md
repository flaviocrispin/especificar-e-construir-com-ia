# Revisão — AuditTrace: Assistente de regras (`/agent`)

| Campo | Valor |
| :--- | :--- |
| Dupla | Bruna e Huann |
| Data | 16/12/2026 |
| Referências | [`spec.md`](./spec.md) · [`plano.md`](./plano.md) · [`tarefas.md`](./tarefas.md) · [`constituicao.md`](./constituicao.md) · [`agent-acceptance-traceability.md`](./agent-acceptance-traceability.md) |

Este documento registra as decisões em que a dupla discordou do que o agente de IA produziu, corrigiu algo ou aceitou com ressalva. Cada item responde a três perguntas: **o que o agente propôs**, **o que fizemos** e **por quê**.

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
- **Consequência registrada:** depois da remoção, sobraram coisas apontando para os arquivos apagados. Os 5 testes de `docs/test/` falhavam com `ENOENT`, e o script `test:prototipo` passou a rodar 0 testes e sair com sucesso, o que enganava quem o rodasse. Também sobraram o script `capture:agent`, a dependência Playwright e o link do README para o índice de prints. Removemos tudo isso nos commits `950ef86` e `ec7ed6c`. O README passou a linkar a spec, o plano, o protótipo em HTML e a seção de como rodar localmente.

---

## Corrigido

### C1. Resposta sobre uma regra que não existe ("regra 5")

- **O que o agente produziu:** no teste de clique, a pergunta "O que diz a regra 5?" recebeu uma resposta sobre a R04, em vez da recusa. Ao investigar, vimos que a busca da base aceita qualquer palavra em comum (`minScore = 0`), então "O que diz a regra 5?" traz trechos da R01 e da R04. A matriz de rastreabilidade marcava o critério como coberto por teste automatizado, e mesmo assim o erro passou.
- **O que fizemos:** escrevemos primeiro um teste que reproduz o erro. O adaptador do teste imita o que aconteceu no teste de clique, respondendo com a R04 a qualquer pergunta. O teste falhou (saída na Evidência). Depois, o controller passou a identificar as regras citadas na pergunta ("R05", "regra 5", "regra nº 12"). Quando nenhuma delas existe na base, ele devolve a recusa padrão com link para Políticas e padrões, sem chamar o LLM, e desconta a pergunta como as outras recusas (CA6.6). Perguntas sobre regras existentes ("regra 1") seguem o fluxo normal, e o teste também confere isso.
- **Por quê:** viola o CA1.3 e o CA3.4 da spec (sem base, o assistente recusa em vez de responder sobre outra regra), e a Constituição (INV-09): sem fonte, não há resposta.
- **Evidência:** teste `refuses questions about a rule that is not in the knowledge base without calling the LLM` em `agentRoutes.test.js` · commit `baef9f1` (`fix(agent): recusa perguntas sobre regras que não existem na base (C1)`). A matriz de rastreabilidade cita o teste no CA3.4.

#### C1, segunda rodada: a correção só cobria um jeito de perguntar

- **O que aconteceu:** no teste manual no navegador (16/12, modo demo), "o que fala a regra 05" e "o que fala a regra 11?" foram recusadas, mas **"e sobre a 12ª regra?" respondeu com a R01**. A correção da primeira rodada só reconhecia o número **depois** da palavra ("regra 12", "R12"). Com o número antes ("12ª regra"), nenhuma regra era detectada, a pergunta seguia para a busca e caía no erro original. "e a regra de número 12?" também passava direto.
- **O que fizemos:** acrescentamos ao mesmo teste as formas "e sobre a 12ª regra?", "e a 12a regra?", "E a 7º regra?", "e a regra de número 12?" e "O que diz a regra número 9?", e vimos o teste falhar (saída na Evidência). Depois, a detecção passou a aceitar o número antes da palavra, desde que com marca de ordinal (ª, º, a, o), e a forma "regra de número N". O teste também passou a conferir que as mesmas formas, citando regras que existem ("e sobre a 2ª regra?", "e a regra de número 3?"), continuam indo para o LLM.
- **Por quê:** o primeiro teste só cobria os formatos que a própria correção já sabia tratar. Ele confirmava o código, e não o comportamento pedido pelo CA3.4. A marca de ordinal é exigida para que uma quantidade ("explique as 5 regras") não seja lida como a regra 5.
- **Evidência:** mesmo teste em `agentRoutes.test.js`, agora com 8 perguntas recusadas e 3 aceitas · commit `ffb9098` (`fix(agent): reconhece o número antes da palavra regra (C1)`).

- **Ressalvas que continuam:**
  - Uma pergunta que mistura uma regra existente e uma inexistente ("compare a R01 com a regra 5") continua indo para o LLM. Nesse caso, a recusa da parte que falta depende do validador e da cobertura `partial`.
  - Números por extenso ("e a décima segunda regra?") não são reconhecidos e seguem o fluxo normal. A causa de fundo, a busca aceitar qualquer palavra em comum (`minScore = 0`), não foi alterada, porque mexer nela muda o conjunto de avaliação de 30 casos.

### C2. Código gerado que não passava em lint e formatação

- **O que o agente produziu:** o código do `/agent` passava nos testes, mas `npm run lint` acusava 3 erros (variável `conversationId` sem uso em `agentController.js`, import `Input` sem uso e `setState` chamado dentro de um efeito em `AgentPage.jsx`). Além disso, `npm run format:check` apontava 26 arquivos fora do Prettier.
- **O que fizemos:**
  - tiramos `conversationId` da desestruturação (o campo continua validado no corpo);
  - removemos o import `Input`;
  - a limpeza do rascunho, da requisição e da nova tentativa ao trocar de sessão saiu do `useEffect` e passou a ser feita durante a renderização, comparando com a sessão já renderizada (é o padrão do React para ajustar estado quando uma prop muda). O efeito ficou só com o cancelamento da requisição em andamento;
  - aplicamos o Prettier num commit separado, só de formatação.
- **Por quê:** o nosso próprio plano (§3.1) e a Constituição (Artigo 4.4, item 8) exigem lint, formatação e testes verdes. Tínhamos aceitado o código só porque os testes passavam.
- **Ressalva:** sobrou 1 aviso (não é erro) em `AgentMessage.jsx`, por usar o índice do array como `key`. Mantivemos porque a lista é estática dentro de cada mensagem.
- **Evidência:** commits `3583f8c` (lint) e `8db080f` (Prettier). `npm run lint` termina com 0 erros e `npm run format:check` passa (saídas na Evidência).

### C3. O Prettier quebrou a base de regras

- **O que o agente fez:** ao aplicar o Prettier em todos os arquivos apontados, o agente também formatou os arquivos da base (`knowledge/*.md`). Ele trocou as aspas duplas do frontmatter (`refs: ["Política interna"]`) por aspas simples, e 8 testes do backend falharam.
- **O que fizemos:** desfizemos a mudança nesses arquivos e colocamos a pasta `knowledge/` no `.prettierignore`, com o motivo num comentário (commit `8db080f`).
- **Por quê:** `knowledgeBase.js` lê o campo `refs` como JSON, que só aceita aspas duplas. Uma correção "só de formatação" mudava o comportamento, e só percebemos porque rodamos os testes antes de commitar.

### C4. Critério da spec dos prints que nunca seria verdadeiro

- **O que o agente propôs:** o CA1.1 da spec dos prints dizia que a pasta `telas/` teria "exatamente os 13 arquivos da lista de prints". Só que o próprio plano gerado colocava o índice `README.md` dentro dessa mesma pasta, que então teria 14 arquivos.
- **O que fizemos:** reescrevemos o critério para contar os 13 PNGs e citar o `README.md` à parte (commit `ec7e828`).
- **Por quê:** um critério que contradiz o plano nunca passa. Ele precisa ser verificável sem ambiguidade (Constituição 6.2, item 2).
- **Observação:** essa spec foi removida depois (R1), mas a correção mostra a revisão que fizemos no trabalho gerado.

---

## Aceito com ressalva

### A1. Spec do `/agent` aceita como o agente gerou

- **O que o agente propôs:** a spec do `/agent` (commit `8688843`), sem decisões técnicas, com jornadas, critérios em Dado/Quando/Então e fora do escopo. Ela também acrescentou critérios que o PRD não tinha (CA4.4, CA6.8, CA7.5 e H9).
- **O que fizemos:** aceitamos a spec sem alterações.
- **Por quê, e a ressalva:** a spec segue o formato pedido e não traz decisões técnicas. Por outro lado, **não fizemos a revisão frase por frase** que a aula recomenda, e a spec renumerou os critérios em relação ao PRD (ex.: recusar ações é CA8.1 na spec e CA8.3 no PRD). A matriz de rastreabilidade usava a numeração do PRD e não cobria os critérios novos. Corrigimos isso no commit `d98dd5c`: a matriz agora segue a spec, tem uma coluna com o critério de origem no PRD e cobre CA4.4, CA6.6, CA6.8, CA7.5, CA9.1 e CA9.2. A revisão frase por frase continua não feita.

### A2. Critérios verificados só por roteiro manual

- **O que o agente propôs:** cobrir o contador de caracteres (CA6.1), o limite de 500 caracteres no campo (CA6.2), o carregamento (CA7.1), o timeout (CA7.2), o erro (CA7.3) e o "Tentar novamente" (CA7.4) só com o roteiro manual de `agent-acceptance-traceability.md`, sem teste automatizado.
- **O que fizemos:** mantivemos esses critérios no roteiro manual.
- **Por quê:** são estados visuais da tela. As regras por trás deles já têm teste automatizado no servidor: o limite de 500 caracteres é validado de novo no backend, e o teste de timeout e erro garante que a falha não desconta a cota. Testar a tela exigiria uma ferramenta de navegador, que é uma dependência nova (Artigo 3.2). A ressalva é que uma regressão visual nesses estados só é pega rodando o roteiro.

### A3. Adaptador `fake` no lugar de um provedor real de LLM

- **O que o agente propôs:** um adaptador `fake` determinístico em `llmAdapter.js`, usado no modo demonstrativo e nos testes. Ele não entende a pergunta: se ela cita "R1" a "R4" ou "R01" a "R04", responde com o trecho dessa regra; senão, responde com o primeiro trecho trazido pela busca. A resposta usa sempre **um único trecho** e marca a cobertura como `full`. Não há implementação de provedor real.
- **O que fizemos:** mantivemos o `fake`, sem tentar torná-lo mais "esperto". No teste manual no navegador (16/12), duas perguntas mostraram o limite dele:
  - "qual a diferença entre as regras 4 e 3?" recebeu só o trecho da R04, sem a R03 e sem o aviso de resposta parcial;
  - "qual são as 4 regras?" recebeu só o trecho da R04, em vez da lista das quatro regras.
- **Por quê:** o plano e a Constituição (P4) pedem que a feature rode sem rede, sem chave e de forma reproduzível, e o `fake` é o que permite isso e os 30 casos da avaliação. Ensiná-lo a comparar ou listar regras seria simular uma inteligência que ele não tem e mudaria a avaliação. As garantias que importam (fonte validada no servidor, recusa sem chamar o modelo, somente leitura) não dependem do adaptador.
- **Ressalva:** no modo demonstrativo, perguntas de comparação ou de lista recebem resposta incompleta marcada como completa. Por isso a demonstração usa perguntas sobre uma regra por vez e as recusas. Integrar um provedor real está no Roadmap do README, e só com ele dá para avaliar essas perguntas de verdade.

---

## Evidência

Saídas completas e sem edição, executadas em `bruna-e-huann/auditTrace/` em 16/12/2026, depois de todas as correções, incluindo a segunda rodada do C1. As duas primeiras são o teste do C1 rodado **antes** de cada correção, para mostrar que ele falhava. O `npm test` roda o backend e o frontend; os 2 testes `skipped` do frontend precisam de um navegador real (`AUDITTRACE_BROWSER_BIN`).

### C1 antes da correção (teste falhando)

```text
$ cd src/backend && node --test --test-name-pattern="rule that is not in the knowledge base" src/features/agent/agentRoutes.test.js
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (82.1882ms)
ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 351.5968

✖ failing tests:

test at src\features\agent\agentRoutes.test.js:217:1
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (82.1882ms)
  AssertionError [ERR_ASSERTION]: O que diz a regra 5?
  + actual - expected
  
    {
  +   answer: 'A R04 trata de fornecedores críticos.',
  +   coverage: 'full',
  -   answer: 'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.',
  -   coverage: 'none',
      remaining: 29,
  +   sources: [
  +     {
  +       excerpt: '## Objetivo\n' +
  +         '\n' +
  +         'Dar visibilidade a riscos diretos e indiretos que chegam por relações de dependência entre fornecedores.',
  +       id: 'R04',
  +       route: '/politicas-e-padroes',
  +       title: 'Risco na cadeia de fornecimento'
  +     }
  +   ]
  -   sources: [],
  -   suggestedRoute: '/politicas-e-padroes'
    }
  
      at TestContext.<anonymous> (file:///C:/Users/huann/dev/ada/especificar-e-construir-com-ia/bruna-e-huann/auditTrace/src/backend/src/features/agent/agentRoutes.test.js:257:12)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1389:7)
      at async startSubtestAfterBootstrap (node:internal/test_runner/harness:387:3) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: { answer: 'A R04 trata de fornecedores críticos.', sources: [ [Object] ], coverage: 'full', remaining: 29 },
    expected: { answer: 'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.', sources: [], coverage: 'none', remaining: 29, suggestedRoute: '/politicas-e-padroes' },
    operator: 'deepStrictEqual',
    diff: 'simple'
  }
```

### C1, segunda rodada, antes da correção (teste falhando)

```text
$ cd src/backend && node --test --test-name-pattern="rule that is not in the knowledge base" src/features/agent/agentRoutes.test.js
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (130.2494ms)
ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 656.9592

✖ failing tests:

test at src\features\agent\agentRoutes.test.js:217:1
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (130.2494ms)
  AssertionError [ERR_ASSERTION]: e sobre a 12ª regra?
  + actual - expected
  
    {
  +   answer: 'A R04 trata de fornecedores críticos.',
  +   coverage: 'full',
  -   answer: 'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.',
  -   coverage: 'none',
      remaining: 26,
  +   sources: [
  +     {
  +       excerpt: '## Comportamento\n' +
  +         '\n' +
  +         'A análise percorre recursivamente as dependências e retorna um caminho de evidência por fornecedor de risco, além dos ciclos. A regra é consultiva e não gera alertas persistidos.',
  +       id: 'R04',
  +       route: '/politicas-e-padroes',
  +       title: 'Risco na cadeia de fornecimento'
  +     }
  +   ]
  -   sources: [],
  -   suggestedRoute: '/politicas-e-padroes'
    }
  
      at TestContext.<anonymous> (file:///C:/Users/huann/dev/ada/especificar-e-construir-com-ia/bruna-e-huann/auditTrace/src/backend/src/features/agent/agentRoutes.test.js:264:12)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1389:7)
      at async startSubtestAfterBootstrap (node:internal/test_runner/harness:387:3) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: { answer: 'A R04 trata de fornecedores críticos.', sources: [ [Object] ], coverage: 'full', remaining: 26 },
    expected: { answer: 'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.', sources: [], coverage: 'none', remaining: 26, suggestedRoute: '/politicas-e-padroes' },
    operator: 'deepStrictEqual',
    diff: 'simple'
  }
```

### Testes (`npm test`)

```text
$ npm test

> test
> npm run test:backend && npm run test:frontend


> test:backend
> npm run test --workspace=@audittrace/backend


> test
> node --test "src/**/*.test.js"

✔ official demo API serves one seeded catalog and linked governance records (470.5145ms)
✔ official API applies live R01 and R02; a new session restores both (125.7ms)
✔ default application mode remains distinct and cannot accept seeded services (26.1313ms)
✔ integrated demo rejects incomplete services rather than using defaults (12.3799ms)
✔ the HTTP controller reuses the evidence projection from the prepared alert service (27.0135ms)
✔ official demo API accepts an assessment after the operational clock advances (20.7478ms)
✔ fresh session contains only eight planned suppliers and twelve linked purchases (47.7594ms)
✔ assessments, R03, R04, convergence, cycle and isolated node reflect service rules (21.7475ms)
✔ historical alerts and audit remain linked; reserved R01 and R02 stay untouched until presentation (34.881ms)
✔ operational supplier clock advances independently from scenario dates (11.4156ms)
✔ R01 and R02 execute on a disposable instance and a fresh instance resets all effects (21.2811ms)
✔ loads validated rules and ISO reference sections from the knowledge base (8.3178ms)
✔ rejects invalid frontmatter and duplicate document IDs (20.4398ms)
✔ rejects malformed or incomplete frontmatter and missing sections (15.5956ms)
✔ BM25 ranks relevant Portuguese sections and honors limit and minimum score (10.8326ms)
✔ validates retriever inputs (0.5745ms)
✔ POST returns a grounded response, remaining quota, and structured logs without content (244.3648ms)
✔ logs invalid agent requests without including the submitted question (47.9292ms)
✔ returns the standard refusal without calling the LLM when retrieval has no match (32.1664ms)
✔ refuses questions about a rule that is not in the knowledge base without calling the LLM (112.9627ms)
✔ resolves a follow-up reference from the same conversation history (19.2988ms)
✔ debits a session question for out-of-scope, operational, and unsupported-standard refusals (29.8339ms)
✔ refuses requests to perform write actions without calling the LLM (41.3346ms)
✔ prompt injection cannot add tools or replace grounded fake output (20.6273ms)
✔ includes the permitted purchase route in operational-data refusals (10.066ms)
✔ a generated refusal with no source consumes a session question (14.3036ms)
✔ rejects questions over 500 characters and keeps the failed request quota (17.9769ms)
✔ blocks a session after 30 successful responses with a friendly 429 (401.1575ms)
✔ trims history to the last ten exchanges before retrieval and generation (10.4872ms)
✔ enforces IP and global quotas from environment and reports the global cap in health (21.6773ms)
✔ returns 504 on timeout, aborts the provider, and releases session and IP reservations (31.6621ms)
✔ provider errors do not debit the session question quota (10.3792ms)
✔ mounts and serves agent routes in standard and demo application compositions (20.6981ms)
✔ 30-case evaluation set matches expected sources and coverage with the fake adapter (745.3018ms)
✔ configures IP and global quotas from environment with documented defaults (4.5447ms)
✔ rejects invalid quota configuration at construction (0.9118ms)
✔ session and IP reservations are debited only when committed (0.8916ms)
✔ enforces the session quota including concurrent reservations (0.6762ms)
✔ counts actual LLM calls toward the global UTC-day cap and resets the next day (0.503ms)
✔ selects the fake adapter by configuration and returns deterministic JSON (4.4721ms)
✔ uses the fake adapter for demo without a key and rejects missing or unsupported providers (2.5261ms)
✔ fake adapter validates its inputs and honors an aborted signal (1.5868ms)
✔ fake adapter answers from retrieved text and marks only known coverage (1.3147ms)
✔ fake adapter refuses unsupported standards and operational questions with internal routes (0.5689ms)
✔ maps cited source IDs to trusted frontmatter labels and retrieved text (0.6285ms)
✔ refuses malformed JSON, invalid shapes, unknown sources, and unsupported routes (0.5849ms)
✔ replaces full or partial answers without source IDs with the standard refusal (0.4306ms)
✔ normalizes coverage none to a refusal and preserves only an allowed internal route (0.5908ms)
✔ rejects source IDs when no retrieved chunks were supplied (0.6568ms)
✔ src\features\alerts\alertFilters.test.js (178.1045ms)
✔ src\features\alerts\alertQueue.test.js (133.5478ms)
✔ src\features\alerts\alertRoutes.test.js (1093.408ms)
✔ src\features\alerts\alerts.test.js (885.5876ms)
✔ src\features\alerts\supabaseAlertRepository.test.js (706.4413ms)
✔ src\features\audit\audit.test.js (538.5352ms)
✔ Supabase audit repository maps the target table and columns (4.0642ms)
✔ Supabase evidence repository maps evidence fields and table (0.9832ms)
✔ Supabase audit reads are ordered by the persisted sequence number (0.8965ms)
✔ Supabase audit findLast queries only the highest sequence number (1.0776ms)
✔ Supabase audit findAll paginates beyond the PostgREST row limit (3.4896ms)
✔ Supabase repositories surface invalid rows and preserve unavailable errors (4.4591ms)
✔ GET /audit-events returns the documented success envelope (132.0022ms)
✔ GET /audit-events rejects unsupported and repeated query parameters (35.7543ms)
✔ GET /audit-events surfaces missing Supabase configuration as 503 (9.4744ms)
✔ a base vazia retorna centavos exatos, contagens zeradas e cobertura indefinida (5.0629ms)
✔ agrega estados e preserva centavos acima do intervalo seguro do Number (10.2302ms)
✔ conta alertas registrados, associa fornecedores por entidade e separa as três classificações (19.1004ms)
✔ cobertura exige uma evidência existente com vínculo direto ao alerta e elimina duplicatas (1.245ms)
✔ ordena datas reais com fuso, desempata por ID ou sequência e limita o recorte (1.0271ms)
✔ API demonstrativa distingue permissão 403 de R02 409 e mantém a sessão (357.3214ms)
✔ guarda e consulta uma compra pelo ID (5.9902ms)
✔ lista as compras na ordem em que foram inseridas (1.0655ms)
✔ recusa um ID duplicado e preserva a primeira compra (4.6286ms)
✔ rejeição não permite que o retorno altere o registro armazenado (0.5229ms)
✔ API executa R02 e R01, preserva histórico e exige reaprovação (217.0685ms)
✔ API demonstrativa devolve erro padronizado para JSON malformado (19.0648ms)
✔ cadastra uma compra com ID e situação pendente (5.7189ms)
✔ recusa valores inválidos sem guardar uma compra (3.5625ms)
✔ recusa cadastro sem fornecedor (0.5141ms)
✔ consulta a fonte de fornecedores antes de criar compra integrada (0.8224ms)
✔ consulta uma compra pelo ID e avisa quando ela não existe (0.8088ms)
✔ lista as compras cadastradas pelo serviço (1.0593ms)
✔ bloqueia autoaprovação após persistir alerta e auditoria (2.031ms)
✔ aprova uma compra quando o ator é diferente do solicitante (0.8091ms)
✔ R01 invalida aprovação, registra efeitos e permite nova aprovação (2.5759ms)
✔ valor igual não invalida a aprovação nem gera alerta (1.1897ms)
✔ falha na auditoria descarta alteração, invalidação e alerta (0.667ms)
✔ falha na auditoria da R02 não deixa alerta parcial nem aprovação (0.4704ms)
✔ editar compra pendente não dispara R01 (0.3434ms)
✔ R02 rejeita IDs com espaços sem normalização silenciosa (1.111ms)
✔ limita centavos ao alcance positivo de numeric(12,2) (0.5689ms)
✔ preserva descrição e justificativa opcionais e expõe rastreabilidade real (0.9013ms)
✔ falha na criação do alerta não produz efeito parcial em R01 (0.6333ms)
✔ rejeição demonstrativa preserva histórico e registra decisão sem alerta (1.0019ms)
✔ falha de auditoria não deixa rejeição parcial no mock (2.8145ms)
✔ alternância demonstrativa preserva compras e aplica permissões no backend (16.4118ms)
✔ ator com dupla capacidade ativa R02; ator desconhecido é recusado (13.0789ms)
✔ exposes supplier and policy listings through the API envelope (78.6157ms)
✔ supports supplier CRUD and returns explicit validation errors (85.0191ms)
✔ records assessments and computes risk paths and cycles (45.8043ms)
✔ mantém envelopes oficiais em erros 400, 404 e 409 (30.9218ms)
✔ falha inesperada usa HTTP 500 sem expor detalhes internos (9.3732ms)
✔ repository recusa cadastro com identificador duplicado (21.1489ms)
✔ avaliações concorrentes recebem IDs distintos no repository assíncrono (6.4164ms)
✔ atualizações concorrentes de campos distintos são preservadas (1.9442ms)
✔ exclusão e inclusão concorrentes não deixam dependências órfãs (3.3003ms)
✔ exclusão anterior à inclusão rejeita vínculo ao fornecedor removido (2.426ms)
✔ entradas ausentes e tipos inválidos retornam VALIDATION_ERROR (3.0065ms)
✔ serializa cadastros concorrentes e preserva IDs únicos (1.1652ms)
✔ serializa alterações concorrentes sem perder dependências (6.5583ms)
✔ finds direct and indirect risks and records each evidence path once (2.1449ms)
✔ detects reachable dependency cycles without looping (0.7971ms)
✔ DFS acadêmica: isolado, autoaresta, convergência e cadeia sem risco (1.4954ms)
✔ identificador de memória ignora IDs fora do padrão sem gerar NaN (0.3102ms)
✔ recusa exclusão de fornecedor referenciado por compras (0.4357ms)
✔ returns R03 for critical suppliers without a current assessment (0.5832ms)
✔ records an assessment score and classifies risk from five criteria (1.2667ms)
✔ rejects invalid assessment input and self-dependency (0.9174ms)
✔ R01, R02 and FIFO review share purchases, alerts and the audit chain (542.1181ms)
✔ Alertas e Dashboard derivam disponibilidade da mesma evidência vinculada (157.2715ms)
✔ purchases use the demo supplier catalog and protect referenced suppliers (119.3984ms)
✔ supplier deletion waits for a concurrent purchase to confirm its reference (46.8899ms)
✔ a purchase concurrent with supplier deletion is rejected after deletion commits (36.7925ms)
✔ demo policies and supplier checks use the PR #38 catalog, assessment and DFS contracts (118.9921ms)
✔ R01 discards staged changes on a failed alert write and can retry (330.7449ms)
✔ R01 discards staged changes on a failed audit write and can retry (277.4333ms)
✔ R02 discards staged changes on a failed alert write and can retry (252.6639ms)
✔ R02 discards staged changes on a failed audit write and can retry (352.8414ms)
✔ the demo starts empty per app instance and requires explicit selection (123.2655ms)
✔ the FIFO snapshot holds the coordinator during concurrent creation (123.9862ms)
✔ the FIFO snapshot holds the coordinator during concurrent last-alert review (49.2768ms)
✔ dashboard waits for concurrent approval invalidation before reading the full snapshot (29.2391ms)
✔ failed dashboard reads return an API error and allow a later refresh (8.6339ms)
ℹ tests 133
ℹ suites 0
ℹ pass 133
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4040.8067

> test:frontend
> node --test "src/frontend/test/*.test.js"

✔ agent API sends the session header, JSON request and a 60-second timeout (2084.4073ms)
✔ agent API rejects malformed responses and a missing session ID (2.3175ms)
✔ agent health API returns the server health payload (0.6825ms)
✔ agent message renders markdown without raw HTML and restricts links to internal routes (29.7962ms)
✔ agent store persists UUID session, conversations and server remaining (1.8102ms)
✔ agent store caps conversations at five and reuses an empty conversation (0.6635ms)
✔ a question in conversation B only receives conversation B history (0.3202ms)
✔ agent store resets its session when the selected identity changes (0.4043ms)
✔ normalizes success envelopes and composes query parameters (729.0934ms)
✔ sends JSON bodies and honors configured headers (4.2262ms)
✔ returns null for HTTP 204 and empty success bodies (1ms)
✔ normalizes API error envelopes (1.9945ms)
✔ classifies malformed and unexpected response envelopes (2.7909ms)
✔ classifies network failures (0.8081ms)
✔ classifies cancellation before a response (0.4614ms)
✔ classifies cancellation while reading the response body (4.1298ms)
✔ ends a read that never responds and allows a subsequent request (13.1482ms)
✔ discard a late response after a new request replaces the old one (2.1032ms)
✔ the deadline also applies to a response body that never completes (15.5585ms)
✔ waitForApiReady retries transient failures on /health until API responds (51.7807ms)
✔ waitForApiReady stops after total deadline expires (41.2736ms)
✔ waitForApiReady does not retry 4xx errors (1.0126ms)
✔ waitForApiReady only accepts /health payloads with status ok (131.9202ms)
✔ waitForApiReady retries RESPONSE_READ_ERROR during health polling (5.1835ms)
✔ validateApiBaseUrl accepts strict https /api URLs and rejects invalid forms (1.1741ms)
✔ doesRouteRequireApi preserves isolated previews and independent demo modes (1.8227ms)
✔ route classification follows React Router matching for slashes and case (1.3758ms)
✔ validateApiBaseUrl messages never include the received value (0.8785ms)
✔ validateApiBaseUrl CLI exits 1 without printing sensitive values (363.3859ms)
﹣ prontidão da API protege consultas sem quebrar modos demonstrativos (1.1886ms) # Defina AUDITTRACE_BROWSER_BIN para executar no navegador
✔ filters events by Portuguese labels, names and IDs, ignoring accents (6.8166ms)
✔ date bounds include the selected day in Brasília and ordering is chronological (0.6973ms)
✔ uses explicit evidence-to-event IDs and supports alert-only records (0.9231ms)
✔ keeps purchases and suppliers with the same ID separate in filters, timelines and evidence links (1.012ms)
✔ accepts leap days in URL filters and ignores invalid formats and impossible dates (1.3093ms)
✔ discards a selected event or evidence when leaving its source (0.8352ms)
✔ rejects the entire API response when two events share an ID (551.4604ms)
✔ consulta a API por padrão e propaga o sinal de cancelamento (1834.393ms)
✔ a consulta isolada do popover solicita apenas alertas abertos (1.2332ms)
✔ falhas de rede, modo indisponível e envelopes inválidos jamais selecionam a fixture (2.3622ms)
✔ a fixture só é lida por seleção explícita e não consulta a API (0.7183ms)
✔ replica a contagem e a cabeça da fila a partir de uma única resposta e rejeita recortes inconsistentes (2.4013ms)
✔ a consulta compartilhada da fila distingue vazio confirmado, rota ausente e resposta inválida (2.2205ms)
✔ a fila apresenta falhas de comunicação e tempo limite como erros recuperáveis (0.8072ms)
✔ formata centavos sem arredondar e monta recortes a partir dos campos da API (1.9639ms)
✔ o link da matriz combina política exata, severidade e estado sem substituir a busca textual (1.1196ms)
✔ controles de aba mantêm os painéis durante carregamento, erro e recuperação (69.0725ms)
﹣ refinamento visual e navegação dos módulos (1.2956ms) # Defina AUDITTRACE_BROWSER_BIN para executar no navegador
✔ combines accent-insensitive search and module filters (547.7092ms)
✔ uses API records and enriches only returned policy codes (9.1592ms)
✔ enriches a lowercase policy code while preserving the API fields (1.1819ms)
✔ enriches a mixed-case policy code while preserving the API fields (0.9049ms)
✔ rejects malformed payloads and duplicate identifiers (5.0382ms)
✔ propagates HTTP failures and permits a fresh empty result (1.1467ms)
✔ seleciona quatro abertos por data e ID sem reordenar a coleção da Central (21.171ms)
✔ personaliza a saudação pelo primeiro nome e a mensagem pelo perfil ativo (832.2822ms)
✔ usa mensagem genérica para perfis combinados e saudação neutra sem identidade (3.4726ms)
✔ preserva a ordem institucional, a pose oficial e a região de saudação acessível (1.6975ms)
✔ distingue fila vazia, contagem indisponível e números no singular (7.756ms)
ℹ tests 59
ℹ suites 0
ℹ pass 57
ℹ fail 0
ℹ cancelled 0
ℹ skipped 2
ℹ todo 0
ℹ duration_ms 2817.4325
```

### Lint

```text
$ npm run lint

> lint
> eslint . --ext .js,.jsx,.mjs


C:\Users\huann\dev\ada\especificar-e-construir-com-ia\bruna-e-huann\auditTrace\src\frontend\src\features\agent\components\AgentMessage.jsx
  204:38  warning  Do not use item index in the array as its key  @eslint-react/no-array-index-key

✖ 1 problem (0 errors, 1 warning)
```

### Formatação

```text
$ npm run format:check

> format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
```
