<div align="center">

<img src="src/frontend/src/assets/trace/acenando-feliz.svg" alt="Trace, a coruja mascote do AuditTrace, acenando" width="110">

# TraceBot — Assistente de regras do AuditTrace

**Laboratório final da disciplina Especificar e Construir com IA** · dupla **Bruna e Huann** · dezembro de 2026

Um assistente de IA, **somente leitura**, que explica em linguagem natural as regras de auditoria do AuditTrace (R01–R04 e as referências da ISO/IEC 27001:2022), **sempre citando a fonte**. Ele responde com RAG (busca híbrida + Gemini) e, sem chave de API, continua funcionando em modo básico.

[O que foi feito](#o-que-foi-feito-no-laboratório) ·
[Tutorial](#1-tutorial-a-primeira-conversa-com-o-tracebot) ·
[Guias práticos](#2-guias-práticos) ·
[Referência](#3-referência) ·
[Explicação](#4-explicação) ·
[Projeto base](#projeto-base-audittrace)

</div>

> [!NOTE]
> Protótipo acadêmico. O AuditTrace não é um ERP nem um sistema de certificação, e não tem autenticação real: a identidade é demonstrativa e o `actorId` é simulado. Todos os dados são fictícios.

---

## O que foi feito no laboratório

O AuditTrace já existia: foi construído por uma equipe de cinco pessoas no Projeto Integrador (veja [Projeto base](#projeto-base-audittrace)). No laboratório, a dupla **Bruna e Huann** especificou e construiu **só o Assistente de regras**, com o ciclo SDD: PRD, design, protótipo, constituição, spec, plano, tarefas, testes antes do código, rastreabilidade e revisão do que o agente de IA gerou.

O assistente começou como a página `/agent`. Em 16/12/2026 virou o **TraceBot**, um botão flutuante com a Trace em todas as telas, com uma conversa por sessão e cota semanal. Em 17/12/2026, a resposta simulada (`fake`) foi trocada por um **RAG real com o Gemini** (Fase 10).

### Entregáveis

| # | Entregável | Onde está |
| :- | :--- | :--- |
| 1 | Spec | [`docs/spec.md`](../docs/spec.md): por quê, jornadas e critérios em Dado/Quando/Então |
| 2 | Design | [`docs/design.md`](../docs/design.md) e [PRD](../docs/prd.md) |
| 3 | Protótipo | [HTML exportado do Claude Design](<../docs/prototipo/Protótipo agent flutuante — Assistente de regras.html>), com o [prompt usado](../docs/prototipo/prompt-claude-design-assistente-flutuante.md) |
| 4 | Plano | [`docs/plano.md`](../docs/plano.md) e [`docs/tarefas.md`](../docs/tarefas.md) (T01 a T53), sob a [constituição](../docs/constituicao.md) |
| 5 | Código e testes | `src/backend/src/features/agent/` e `src/frontend/src/features/agent/`; testes escritos antes de cada implementação ([fases RED registradas](../docs/revisao.md#evidência)) |
| 6 | README | Este arquivo, organizado nas [4 formas de documentação](#a-documentação-nas-4-formas) |
| 7 | Commits | Branch `aluno/bruna-e-huann`. Todos os commits a partir de `919892e` (16/12, 15h50) seguem o padrão Conventional Commits (`feat(agent)`, `test(agent)`, `docs(agent)`…). Os 15 anteriores fora dele (12 commits do início, de 09/12 a 16/12, e 3 merges) ficaram no histórico, porque corrigi-los exigiria reescrever uma branch compartilhada |
| 8 | Revisão | [`docs/revisao.md`](../docs/revisao.md): o que foi rejeitado, corrigido e aceito com ressalva, e as decisões aprovadas; a [matriz de rastreabilidade](../docs/agent-acceptance-traceability.md) liga cada critério ao seu teste |

### O que é do laboratório e o que já existia

| Feito no laboratório (Bruna e Huann) | Já existia no AuditTrace (Projeto Integrador) |
| :--- | :--- |
| Documentos do ciclo SDD em [`docs/`](../docs/) | Compras (R01, R02), Alertas (fila FIFO), Auditoria (lista ligada), Fornecedores (R03, R04 com DFS), Políticas e Dashboard |
| Backend `features/agent/`: base de regras em Markdown, chunking, índice vetorial, busca híbrida (BM25 + vetores), cliente e adaptador do Gemini, modo básico, cotas, validador de respostas, controller e rotas `/api/agent` | Monorepo, composição da API em `app.js`, modos padrão e demonstrativo, envelope de respostas e Supabase |
| Frontend `features/agent/`: botão flutuante e painel do TraceBot, store da conversa, código anônimo do navegador, textos da cota, avisos de modo básico e de privacidade | Design System, layout logado, identidades demonstrativas e `apiReadiness` (reaproveitado para preparar a API) |
| Scripts `agent:index`, `agent:index:check` e `agent:eval:live`, e testes do Assistente (backend, frontend e navegador) | Testes das demais features |

### A documentação nas 4 formas

| Forma | Para quem | Seção |
| :--- | :--- | :--- |
| **Tutorial** (aprender fazendo) | Quem nunca usou o TraceBot | [1. A primeira conversa com o TraceBot](#1-tutorial-a-primeira-conversa-com-o-tracebot) |
| **Guias práticos** (resolver uma tarefa) | Quem precisa ligar a IA, testar, diagnosticar ou mudar a base | [2. Guias práticos](#2-guias-práticos) |
| **Referência** (consultar um fato exato) | Quem precisa de um valor, variável, endpoint ou script | [3. Referência](#3-referência) |
| **Explicação** (entender o porquê) | Quem quer entender a arquitetura e as decisões | [4. Explicação](#4-explicação) |

---

## 1. Tutorial: a primeira conversa com o TraceBot

Neste tutorial você sobe o AuditTrace no seu computador, conversa com o TraceBot sem nenhuma chave e, no fim, liga a IA. Leva cerca de 10 minutos.

### Passo 1 — Instale

Você precisa de [Git](https://git-scm.com/), Node.js **24.19.0** (há um `.nvmrc`; com nvm-windows: `nvm install 24.19.0` e `nvm use 24.19.0`) e npm **11 ou superior**.

```bash
git clone https://github.com/flaviocrispin/especificar-e-construir-com-ia.git
cd especificar-e-construir-com-ia
git checkout aluno/bruna-e-huann
cd bruna-e-huann/auditTrace
npm install
```

Todos os comandos deste README rodam **dentro da pasta `auditTrace/`**.

### Passo 2 — Suba a aplicação em dois terminais

```bash
# Terminal 1 — backend em modo demonstrativo (dados em memória)
npm run dev:backend:demo
```

```bash
# Terminal 2 — frontend
npm run dev:frontend
```

Abra [http://localhost:5173/dashboard](http://localhost:5173/dashboard). Se pedir, entre pelo acesso demonstrativo escolhendo qualquer identidade.

### Passo 3 — Converse com o TraceBot

Clique no botão da Trace, no canto inferior direito. Na primeira abertura, o painel prepara a API e mostra quantas perguntas restam na semana. Sem chave de API, as respostas vêm em **modo básico**: o trecho mais relevante da base, com o aviso “Resposta montada direto da base de regras, sem IA.”.

Faça estas perguntas, nesta ordem:

1. **“O que é R01 e quando ela é disparada?”** — veja a resposta e a fonte **R01** em **Fontes**.
2. **“E a aprovação anterior some do histórico?”** — o acompanhamento continua falando da R01.
3. **“Me ajuda a escrever um e-mail para minha mãe?”** — o TraceBot recusa e sugere perguntas.
4. **“Qual o status da compra #12?”** — ele recusa a consulta operacional e indica o módulo **Compras**.
5. **“e sobre a 12ª regra?”** — recusa padrão, porque a base só tem R01 a R04.
6. Clique em **Reiniciar sessão** e confirme — a conversa some, o painel continua aberto e as perguntas restantes não voltam.

### Passo 4 — Ligue a IA

1. Crie uma chave gratuita no [Google AI Studio](https://aistudio.google.com/apikey).
2. Crie o arquivo `auditTrace/.env` (ao lado deste README; ele nunca é versionado) com:

   ```bash
   GEMINI_API_KEY=sua-chave
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

3. Pare o backend do Terminal 1 e suba de novo, agora carregando o `.env`:

   ```bash
   # Terminal 1 — backend em modo demo, carregando o .env da raiz do auditTrace
   node --env-file=.env src/backend/src/server.js --demo
   ```

   ```bash
   # Terminal 2 — frontend (se tiver parado)
   npm run dev --workspace=@audittrace/frontend
   ```

4. Abra [http://localhost:3000/api/agent/health](http://localhost:3000/api/agent/health) e confira `"mode": "ai"` e `"retrieval": "hybrid"`.
5. No painel, pergunte **“O que acontece quando o valor de uma compra já aprovada muda?”** (a pergunta não cita “R01”). A resposta agora é redigida pela IA, cita a R01 e não mostra o aviso de modo básico. Depois pergunte **“qual é a capital da Austrália?”** e veja a recusa padrão, também sem o aviso.

Pronto: você usou o TraceBot nos dois modos. Para entender o que aconteceu por trás, veja [Como funciona](#como-funciona).

---

## 2. Guias práticos

### Como conferir se a IA está ativa

Abra `GET /api/agent/health` ([http://localhost:3000/api/agent/health](http://localhost:3000/api/agent/health)):

| Campo | Valor esperado com a IA | Se vier diferente |
| :--- | :--- | :--- |
| `mode` | `ai` | `basic`: sem `GEMINI_API_KEY` ou chave rejeitada pelo Google. `cooldown`: a cota gratuita do Google acabou (429); volta sozinho no tempo indicado pelo Google. |
| `retrieval` | `hybrid` | `lexical`: o índice vetorial está ausente ou obsoleto (veja o guia do índice abaixo). |
| `vectorIndex.chunks` | `17` | `0`: rode `npm run agent:index:check`. |

O `--env-file=.env` faz o Node parar com erro se o arquivo não existir: confira se o `.env` está na raiz `auditTrace/`. Os scripts `npm run dev:backend:demo` e `npm run dev:backend` também leem o `auditTrace/.env`, se ele existir.

### Como descobrir por que uma resposta veio em modo básico

Rode a avaliação ao vivo (gasta cota da sua chave):

```bash
npm run agent:eval:live
```

Cada resposta em modo básico mostra o motivo (`fallbackReason`), e cada erro mostra o código HTTP devolvido pelo Gemini, sem nunca imprimir a chave. Os motivos mais comuns são `provider_quota` ou `provider_cooldown` (cota esgotada: espere e rode de novo) e `provider_auth_error` (chave inválida ou `GEMINI_MODEL` com nome errado). Os logs do servidor têm os mesmos campos `mode`, `retrieval` e `fallbackReason`.

### Como adicionar ou editar uma regra da base

1. Crie ou edite um arquivo em `src/backend/src/features/agent/knowledge/`, seguindo o formato dos existentes (`R01.md`, por exemplo).
2. No frontmatter, preencha `id`, `title`, `kind` (`rule`, `reference` ou `faq`), `refs` e `route`. O campo `refs` é lido como JSON e precisa de aspas duplas: `refs: ["A.5.3"]`. Por isso essa pasta fica fora do Prettier.
3. Divida o corpo em seções `##` (objetivo, gatilho e referência). Seção vazia ou frontmatter inválido impedem a API de iniciar, e o erro mostra o nome do arquivo.
4. Atualize o índice vetorial, que precisa da `GEMINI_API_KEY` no `.env` e só envia ao Google os trechos novos ou alterados:

   ```bash
   npm run agent:index
   npm run agent:index:check   # deve dizer "Índice vetorial em dia"
   ```

5. Rode `npm test` e confira se o `evaluation.test.js` continua passando. Uma regra nova também deve ganhar casos de avaliação. Commite o `knowledge-index/vectors.json` junto com a regra.

### Como rodar os testes

```bash
npm test                    # backend e frontend, incluindo o TraceBot (sem rede)
npm run test:backend        # só o backend
npm run test:frontend       # só o frontend
npm run test:infra          # infraestrutura (render.yaml, varredura de chaves…)
npm run agent:index:check   # índice vetorial em dia com a base, sem rede
npm run lint
npm run format:check
```

Nenhum teste automatizado usa a internet: o Gemini é simulado com respostas gravadas. Três arquivos de teste do frontend (`*.browser.test.js`, incluindo o do TraceBot) rodam num navegador real e ficam como `skipped` sem a variável `AUDITTRACE_BROWSER_BIN`. Para rodá-los com o Chrome (PowerShell): `$env:AUDITTRACE_BROWSER_BIN = "C:\Program Files\Google\Chrome\Application\chrome.exe"; npm run test:frontend`.

### Como conferir os critérios de aceite à mão

Siga o [roteiro manual de interface](../docs/agent-acceptance-traceability.md#roteiro-manual-de-interface) da matriz de rastreabilidade. Os passos 10 a 12 cobrem a IA ligada, o modo básico e a cota do provedor.

---

## 3. Referência

### Limites de uso

| Limite | Valor |
| :--- | :--- |
| Perguntas por navegador | 150 a cada 7 dias (a janela começa na primeira pergunta) |
| Perguntas por IP | 60 por hora |
| Chamadas ao LLM no ambiente | 500 por dia (renova à meia-noite UTC) |
| Caracteres por pergunta | 500 |
| Conversas | 1 por sessão |
| Tempo máximo por resposta | 60 s no navegador; 50 s para o Gemini no servidor |

O painel mostra quantas perguntas restam e em quantos dias a cota renova, com alerta a partir de 15 restantes. Respostas em modo básico e recusas descontam uma pergunta; falhas e timeouts não descontam. A contagem fica em memória e recomeça se a API reiniciar.

### Variáveis de ambiente

Lidas de `auditTrace/.env` e de `src/backend/.env` (modelo em [`src/backend/.env.example`](src/backend/.env.example)). Nunca use o prefixo `VITE_` para segredos.

| Variável | Padrão | Uso |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | vazio | Chave do Google AI Studio. Sem ela, o TraceBot responde em modo básico. |
| `GEMINI_MODEL` | — | Obrigatória com a chave. Recomendado: `gemini-3.5-flash-lite`. |
| `GEMINI_THINKING_BUDGET` | vazio | Opcional: limita o “pensamento” dos modelos que o aceitam (`0` desliga). |
| `GEMINI_EMBEDDING_MODEL` | `gemini-embedding-001` | Modelo de embeddings do índice e das perguntas. |
| `AGENT_EMBEDDING_DIMENSIONS` | `768` | Dimensões dos vetores. |
| `AGENT_MIN_SIMILARITY` | `0.55` | Corte de similaridade do lado vetorial da busca. |
| `AGENT_CHUNK_MAX_CHARS` | `1200` | Tamanho máximo de um trecho antes de dividir por parágrafo. |
| `LLM_PROVIDER` | vazio | `basic` força o modo básico mesmo com a chave. |
| `AGENT_WEEKLY_LIMIT` | `150` | Cota semanal por navegador. |
| `AGENT_IP_LIMIT_PER_HOUR` | `60` | Cota por IP. |
| `AGENT_GLOBAL_DAILY_LIMIT` | `500` | Teto diário de chamadas ao LLM. |

### API do TraceBot

| Método e rota | O que faz |
| :--- | :--- |
| `POST /api/agent/messages` | Envia `{ conversationId, question, history }` com o cabeçalho `X-Agent-Client`. Devolve `{ answer, sources[], coverage, remaining, resetsAt, suggestedRoute?, mode }`, em que `coverage` é `full`, `partial` ou `none` e `mode` é `ai` ou `basic`. |
| `GET /api/agent/quota` | Cota semanal do navegador (`X-Agent-Client`): `{ limit, remaining, resetsAt }`. |
| `GET /api/agent/health` | `{ provider, model, mode, retrieval, vectorIndex, documentCount, globalLimitReached }`. |

Erros usam `{ error: { code, message } }`: `400 VALIDATION_ERROR`, `429` (cota), `502 AGENT_PROVIDER_ERROR` e `504 AGENT_TIMEOUT`. O contrato completo está no [plano](../docs/plano.md).

### Scripts do TraceBot

| Script | O que faz |
| :--- | :--- |
| `npm run agent:index` | Gera ou atualiza `src/backend/src/features/agent/knowledge-index/vectors.json` (precisa da chave). |
| `npm run agent:index:check` | Confere, sem rede, se o índice está em dia com a base. |
| `npm run agent:eval:live` | Avaliação com o Gemini de verdade: 12 paráfrases e 6 perguntas fora da base (gasta cota). |
| `npm test`, `npm run test:backend`, `npm run test:frontend` | Testes, sem rede. |

Os demais scripts do AuditTrace estão em [Scripts do AuditTrace](#scripts-do-audittrace).

### Arquivos da feature

| Onde | Arquivos |
| :--- | :--- |
| `src/backend/src/features/agent/` | `knowledge/` (base em Markdown), `knowledge-index/vectors.json` (índice), `knowledgeBase.js` (carga e chunking), `retriever.js` (BM25), `vectorStore.js`, `hybridRetriever.js`, `embedder.js`, `geminiClient.js`, `geminiLlmAdapter.js`, `basicAnswerer.js`, `llmAdapter.js`, `agentConfig.js`, `providerState.js`, `responseValidator.js`, `limiter.js`, `agentController.js`, `agentRoutes.js` |
| `src/backend/scripts/` | `buildAgentIndex.js` (`agent:index`) |
| `src/frontend/src/features/agent/` | `components/AgentLauncher.jsx`, `components/AgentPanel.jsx`, `components/AgentMessage.jsx`, `services/agentApi.js`, `services/agentClientId.js`, `storeFactory.js`, `agentStore.js`, `quotaPresentation.js`, `contracts.js` |

---

## 4. Explicação

### Por que um assistente

Para entender o que uma regra faz, quando é disparada e qual é a sua referência ISO, a pessoa precisava navegar por **Políticas e padrões** ou pela documentação. O TraceBot permite perguntar em linguagem natural, por exemplo _“O que é R01 e quando ela é disparada?”_, e receber uma resposta **fundamentada e com a fonte citada**, sem sair da tela em que está.

### Como funciona

```mermaid
flowchart LR
    UI["TraceBot<br/>painel flutuante React"] -->|"POST /api/agent/messages"| C[Controller]
    C --> L["Limiter<br/>cota semanal, IP e teto diário"]
    C --> G["Guardas<br/>ações, regras e controles ISO ausentes"]
    C --> H["Busca híbrida<br/>BM25 + vetores (RRF)"]
    H --> K[("knowledge/*.md<br/>+ vectors.json")]
    H -.->|embedding da pergunta| E["Gemini<br/>gemini-embedding-001"]
    C --> P["Gemini<br/>GEMINI_MODEL, JSON"]
    C --> B["Modo básico<br/>trecho da base, sem IA"]
    C --> V["Validador<br/>fontes e rotas"]
```

1. **Ingestão (fora do servidor):** `npm run agent:index` quebra cada documento da base em trechos por seção `##`, gera um embedding de cada um com o `gemini-embedding-001` e grava o índice em JSON, versionado no Git. Cada trecho tem um hash do conteúdo: se o texto mudar, o vetor antigo deixa de ser usado.
2. **Guardas:** pedidos de ação, regras que não existem (ex.: “regra 5”) e controles ISO fora da base (ex.: “A.8.24”) são recusados antes de chamar a IA.
3. **Busca híbrida:** o BM25 acha códigos exatos (“R03”, “A.5.19”) e a busca vetorial acha paráfrases e sinônimos. As duas listas são unidas por Reciprocal Rank Fusion, e os 5 melhores trechos vão para o modelo.
4. **Geração:** o Gemini recebe só esses trechos e devolve JSON (`answer`, `sourceIds`, `coverage`). O servidor aceita apenas fontes que estavam entre os trechos enviados; sem fonte válida, a resposta vira a recusa padrão.
5. **Modo básico:** sem chave, com chave rejeitada ou com a cota do Google esgotada, o TraceBot monta a resposta com o trecho mais relevante, sem IA, e avisa no painel. Falhas passageiras do Google (5xx) têm uma nova tentativa e depois viram erro, sem descontar a pergunta.

### Princípios de segurança

O TraceBot é **somente leitura por construção**, não só por instrução no prompt:

- O modelo **não tem tools** nem function calling, **nem conexão com o banco**, nem acesso às APIs de Compras, Alertas, Fornecedores ou Auditoria. O pior resultado de um prompt injection é texto ruim, nunca uma escrita.
- O servidor **valida as fontes** citadas pelo modelo. Os rótulos e trechos exibidos em **Fontes** vêm da base, nunca do texto gerado.
- A saída é tratada como **markdown sanitizado**, sem HTML, scripts ou componentes.
- Perguntas e respostas **não são armazenadas** no servidor nem aparecem nos logs; a conversa vive só no `sessionStorage`. A cota é contada por um código anônimo do navegador (no `localStorage`), sem a identidade simulada.
- A `GEMINI_API_KEY` fica só no servidor e é enviada ao Google apenas no cabeçalho `x-goog-api-key`, por um único módulo (`geminiClient.js`), e removida de qualquer mensagem de erro.
- Na camada gratuita, o Google pode usar o conteúdo enviado para melhorar seus produtos. Por isso o painel avisa que as perguntas são processadas por um serviço de IA externo e pede para não digitar dados pessoais.

Esses princípios vêm da [constituição](../docs/constituicao.md) e são verificados por testes e pela [revisão arquitetural](../docs/agent-acceptance-traceability.md#revisão-arquitetural-de-somente-leitura-ca82-ca92-e-ca93).

### Decisões e o que mudamos no que o agente propôs

As decisões e as divergências com o agente de IA estão em [`docs/revisao.md`](../docs/revisao.md). As principais:

- **Índice JSON versionado no lugar do ChromaDB (D4):** em Node, o ChromaDB exige um servidor separado; para 17 trechos, um JSON com busca por cosseno basta e sobrevive ao disco efêmero do Render.
- **Camada gratuita do Gemini com aviso (D3)**, **modelo só no `.env` (D5)** e **corte de similaridade 0,55 (D7)**, calibrado pela avaliação ao vivo.
- **Spec escrita para a funcionalidade errada (R1)** e outras correções (C1 a C7) no que o agente gerou.

### Resultado da avaliação

Com `gemini-3.5-flash-lite`, a busca híbrida pôs a regra certa no top 3 em 12 de 12 paráfrases nas duas rodadas registradas. Na rodada da dupla, a fonte certa foi citada em 12 de 12 (meta: 11) e 6 de 6 perguntas fora da base foram recusadas (meta: 6). Na rodada final, o resultado foi 11 de 12 e 4 de 6: uma resposta sem fonte válida foi barrada pelo validador e duas perguntas caíram no modo básico porque a cota gratuita do Google tinha acabado. O resultado varia com a cota e com o modelo. A saída dos testes e da avaliação está na [Evidência da revisão](../docs/revisao.md#fase-10-depois-da-implementação).

### Limitações do TraceBot

- **Cota em memória:** reiniciar a API zera a contagem de todos os navegadores, e apagar o `localStorage` gera um código novo com cota nova. Os limites por IP e do ambiente continuam valendo.
- **Camada gratuita do Gemini:** tem limite de requisições por minuto e pode devolver `503` em horários de carga. Nesses casos o TraceBot cai para o modo básico ou pede para tentar de novo.
- **Modo básico é extrativo:** sem IA, perguntas de comparação ou de lista recebem só o trecho mais relevante.
- **Índice manual:** ao editar a base, é preciso rodar `npm run agent:index`; o `agent:index:check` e um teste acusam o índice obsoleto.

---

## Projeto base: AuditTrace

O TraceBot vive dentro do **AuditTrace** (**Procurement Risk & Compliance** · _Governança em cada decisão._), Projeto Integrador da formação **Ada DiverseDEV**, em parceria com o **Mercado Eletrônico**, desenvolvido por uma equipe de cinco pessoas.

[![Demonstração online](https://img.shields.io/badge/Demonstra%C3%A7%C3%A3o_online-140C87?style=for-the-badge&logo=githubpages&logoColor=B8E34B)](https://audittrace.github.io/)

![React](https://img.shields.io/badge/React-19-140C87?style=flat-square&logo=react&logoColor=43BCCF)
![Vite](https://img.shields.io/badge/Vite-8-140C87?style=flat-square&logo=vite&logoColor=B8E34B)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-140C87?style=flat-square&logo=tailwindcss&logoColor=43BCCF)
![Node.js](https://img.shields.io/badge/Node.js-24.19.0-140C87?style=flat-square&logo=nodedotjs&logoColor=B8E34B)
![Express](https://img.shields.io/badge/Express-5-140C87?style=flat-square&logo=express&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-140C87?style=flat-square&logo=supabase&logoColor=B8E34B)

### O problema e a solução

Em compras corporativas, a conformidade depende de informações dispersas: quem aprovou, por qual valor, se o fornecedor foi avaliado e se há dependências de risco na cadeia. O AuditTrace é uma camada didática de GRC (governança, riscos e conformidade) para compras B2B:

- **Antes da contratação:** avalia critérios de segurança e dependências diretas e indiretas do fornecedor.
- **Durante a compra:** aplica regras determinísticas de aprovação e segregação de funções.
- **Após a detecção:** organiza alertas em fila de revisão, vincula evidências à trilha de auditoria e registra decisões.

As políticas simuladas são inspiradas em controles da ISO/IEC 27001:2022 (`A.5.3`, `A.5.19`, `A.5.21`, `A.8.15`). O projeto não representa certificação nem conformidade oficial.

### Funcionalidades

| Módulo | Rota | O que oferece |
| :--- | :--- | :--- |
| **Dashboard** | `/dashboard` | Panorama executivo, atividade operacional e riscos e controles. |
| **Compras** | `/compras` | Cadastro, aprovação, alteração de valor e regras R01/R02. |
| **Fornecedores** | `/fornecedores` | Cadastro, avaliação de segurança, dependências e análise de riscos R03/R04. |
| **Central de Alertas** | `/alertas` | Revisão de alertas em fila FIFO, com filtros e ordenação apenas visuais. |
| **Auditoria e Evidências** | `/auditoria` | Trilha de eventos encadeados, evidências, filtros e timeline. |
| **Políticas e padrões** | `/politicas-e-padroes` | Regras R01–R04 e ligação com a ISO/IEC 27001:2022. |
| **TraceBot** (laboratório) | Botão flutuante | Assistente somente leitura que explica as regras com fonte citada. |

A área pública tem a landing (`/`) e o acesso demonstrativo (`/acesso`), onde se escolhe uma identidade simulada:

| Identidade | Nome | Perfil |
| :--- | :--- | :--- |
| `USR-001` | Camila Ribeiro | Auditora: consulta, sem solicitar nem aprovar. |
| `USR-002` | Mariana Costa | Solicitante: cria e edita compras. |
| `USR-003` | Rafael Almeida | Aprovador: aprova ou rejeita. |
| `USR-004` | Joana Martins | Solicitante e aprovadora: usada para demonstrar a R02. |

### Regras de controle

As regras são determinísticas e vivem nas features responsáveis. São exatamente essas regras que o TraceBot explica.

| Regra | Propósito | Comportamento | Referência |
| :--- | :--- | :--- | :--- |
| **R01** | Impedir que um valor alterado herde uma aprovação feita sobre outro. | Invalida a aprovação anterior (mantendo o histórico), exige nova aprovação e registra alerta e evento. | Política interna |
| **R02** | Segregação de funções: quem solicita não aprova a própria compra. | Bloqueia a autoaprovação (HTTP `409`), mantém a compra pendente e registra alerta e evento. | `A.5.3` |
| **R03** | Sinalizar fornecedores críticos sem avaliação de segurança vigente. | Retorna um achado para fornecedor `critical` com avaliação ausente ou vencida. | `A.5.19` |
| **R04** | Revelar riscos indiretos na cadeia de fornecedores. | DFS recursiva nas dependências: um caminho de evidência por fornecedor de risco, mais os ciclos. | `A.5.21` |

R01 e R02 são operacionais; R03 e R04 são consultivas e não bloqueiam operações nem geram alertas persistidos.

### Arquitetura

Monorepo com npm Workspaces e organização **feature-based**: cada módulo expõe sua interface pública por `index.js`. O caminho dos dados é sempre **React → Express → dados**.

```text
auditTrace/
├── src/
│   ├── frontend/            # React + Vite (interface em português)
│   │   ├── src/app/         # rotas, layouts e páginas globais
│   │   ├── src/features/    # alerts, agent, audit, dashboard, policies, public-site, purchases, suppliers
│   │   ├── src/shared/      # componentes de UI, stores e cliente HTTP
│   │   └── test/            # testes do frontend (node:test)
│   └── backend/             # Node.js + Express 5 (ES Modules)
│       ├── src/features/    # alerts, agent, audit, dashboard, purchases, suppliers
│       │   └── agent/       # TraceBot: knowledge/, knowledge-index/ e módulos do RAG
│       ├── scripts/         # buildAgentIndex.js (agent:index)
│       ├── src/demo/        # base demonstrativa em memória
│       └── test/            # testes de infraestrutura
├── database/                # schema, seed e migrations do Supabase/PostgreSQL
├── package.json             # workspaces (src/*) e scripts
└── render.yaml              # serviço da API demonstrativa no Render
```

```mermaid
flowchart TB
    U([Pessoa usuária]) --> F["Frontend<br/>React + Vite"]
    F -->|/api| B["Backend<br/>Express"]
    B --> C{"Composição<br/>em app.js"}
    C -->|dev:backend:demo| D[("Sessão em memória<br/>compartilhada")]
    C -->|dev:backend| S[("Supabase<br/>Auditoria e Evidências")]
    B --> AG["Feature agent (TraceBot)<br/>base markdown + RAG com Gemini"]
```

A feature `agent` não depende de nenhuma outra feature de negócio. No modo padrão, só Auditoria e Evidências usam o Supabase; Alertas, Compras e Dashboard são montados só no modo demonstrativo, e Fornecedores e Políticas ficam em memória nos dois modos. As respostas usam o envelope `{ data: ... }`.

| Prefixo | Operações |
| :--- | :--- |
| `/api/health` | Verificação de disponibilidade. |
| `/api/audit-events` | Consulta da trilha de eventos. |
| `/api/suppliers` | CRUD, avaliações, dependências e análise de risco (R03/R04). |
| `/api/policies` | Catálogo das regras. |
| `/api/purchases` | Cadastro, aprovação, alteração de valor, histórico e rastro (demonstrativo). |
| `/api/alerts` | Consulta com filtros, cabeça da fila, recorte da fila e revisão (demonstrativo). |
| `/api/dashboard` | `GET /api/dashboard/summary` (demonstrativo). |
| `/api/agent` | TraceBot (veja [API do TraceBot](#api-do-tracebot)). |

### Executar o AuditTrace inteiro

O modo demonstrativo é o do [tutorial](#1-tutorial-a-primeira-conversa-com-o-tracebot). A base inicial tem 12 compras, 8 fornecedores, 7 avaliações, 9 dependências, 3 alertas, 5 eventos de auditoria e 3 evidências; reiniciar a API restaura esses cenários.

Para o **modo padrão (com Supabase)**, copie `src/backend/.env.example` para `src/backend/.env`, preencha `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` e rode `npm run dev:backend`. Sem essa configuração, operações que dependem do banco respondem `503 SUPABASE_UNAVAILABLE`.

> [!WARNING]
> Nunca versione o `.env` nem exponha credenciais no frontend. Não use o prefixo `VITE_` para segredos; isso vale também para a `GEMINI_API_KEY` do TraceBot.

Roteiro rápido das regras:

1. Em `/acesso`, escolha uma identidade e abra o `/dashboard`.
2. **R01:** como Mariana (`USR-002`), crie uma compra; como Rafael (`USR-003`), aprove; volte a Mariana e altere o valor.
3. **R02:** como Joana (`USR-004`), crie uma compra e use **Demonstrar R02**.
4. Em `/alertas`, revise o alerta na cabeça da fila; em `/auditoria?fonte=api`, veja eventos e evidências.
5. Em `/fornecedores`, use **Executar R03 e R04**; em `/politicas-e-padroes`, consulte as regras.

### Scripts do AuditTrace

| Script | O que faz |
| :--- | :--- |
| `npm run dev:frontend` | Inicia o Vite (o `npm run dev` é um atalho para ele). |
| `npm run dev:backend:demo` | API demonstrativa em memória, com recarga automática. |
| `npm run dev:backend` | API no modo padrão (Supabase), com recarga automática. |
| `npm run start:backend:demo` | API demonstrativa sem recarga (usada no Render). |
| `npm run build` / `npm run preview` | Build de produção do frontend e servidor local do build. |
| `npm test` | Suítes do backend e do frontend, em sequência. |
| `npm run test:alerts-queue` | Testes da fila FIFO com `console.assert`. |
| `npm run test:infra` | Testes de infraestrutura (configuração e cliente HTTP). |
| `npm run lint` / `npm run format:check` | ESLint e verificação do Prettier. |

### Estruturas de dados e algoritmos

Duas estruturas foram implementadas **do zero, apenas com funções e objetos, sem `class`**:

| Estrutura | Arquivo | Por que |
| :--- | :--- | :--- |
| **Fila FIFO** (`front`/`rear`) | `src/backend/src/features/alerts/alertQueue.js` | Revisão de alertas em ordem estrita de chegada, com `enqueue` e `dequeue` em O(1). `Array.shift()` seria O(n). |
| **Lista ligada** (`head`/`tail`) | `src/backend/src/features/audit/auditLinkedList.js` | Cadeia append-only de eventos de auditoria, com índice `Map` para busca por ID em O(1) médio. |

- **Recursão:** o `toArray()` da lista ligada (caso base `current === null`, profundidade O(n)) e a DFS da R04 (`findRiskPaths`), que visita cada fornecedor uma vez graças ao `Set` de explorados e termina mesmo com ciclos.
- **Complexidade:** fila FIFO O(1) por operação; lista ligada `append` e `findById` O(1) médio, `toArray` O(n); filtros de alertas O(n · m); ordenação O(n log n · c); DFS O(V + E); no TraceBot, BM25 O(T) por consulta (T = termos indexados) e busca vetorial O(N · d) (N = 17 trechos, d = 768 dimensões).

### Limitações e roadmap do AuditTrace

- **Persistência parcial:** só Auditoria e Evidências usam Supabase no modo padrão; o restante é em memória.
- **Identidade demonstrativa:** sem autenticação nem autorização reais.
- **Publicação:** a demonstração online é publicada a partir do repositório original da equipe. O `render.yaml` desta pasta assume o projeto na raiz de um repositório.

Próximos passos: guardar a cota do TraceBot num armazenamento compartilhado ligado a uma conta real; montar o repository Supabase de Alertas e criar repositories para Compras e Fornecedores; implementar autenticação real com políticas RLS restritivas.

### Equipe

| Integrante | Responsabilidade |
| :--- | :--- |
| [Bruna Brozzi](https://github.com/BrunaStefany) (`@BrunaStefany`) | Auditoria e rastreabilidade: lista ligada, eventos, evidências e timeline; banco de dados. **TraceBot (laboratório).** |
| [Huann Almeida](https://github.com/huannvictor) (`@huannvictor`) | Central de alertas: fila FIFO, severidade, revisão e filtros. **TraceBot (laboratório).** |
| [Eliana](https://github.com/Eliana100) (`@Eliana100`) | Fornecedores, GRC e riscos: avaliações, dependências, DFS e R03/R04; Políticas. |
| [Julia Neves](https://github.com/junevz) (`@junevz`) | Compras e governança: aprovação, atores simulados e R01/R02. |
| [Victória Maciel](https://github.com/victorialm-dev) (`@victorialm-dev`) | Arquitetura, UI/UX e integração: Design System, App Shell e Dashboard. |

### Uso responsável de IA

A IA foi usada como apoio na ideação, documentação, banco de dados, interface, código e testes, com revisão humana de toda sugestão antes de ser incorporada. No laboratório, o que o agente propôs e o que a dupla rejeitou, corrigiu ou aceitou com ressalva está registrado em [`docs/revisao.md`](../docs/revisao.md). A equipe continua responsável pela correção, segurança e autoria do que é entregue.
