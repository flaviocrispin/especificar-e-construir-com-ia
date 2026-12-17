# Design doc — Chatbot de consulta às regras (TraceBot)

> Requisitos: [`docs/prd.md`](./prd.md). Este documento trata do **como**; os critérios de aceite são referenciados pelo identificador (ex.: CA6.5) e não são repetidos aqui.
>
> **Revisão de 2026-12-16:** a página `/agent` virou o painel flutuante **TraceBot**, com uma conversa por sessão e cota semanal. As decisões dessa revisão estão na §4.6; as seções anteriores foram ajustadas onde mudaram.
>
> **Revisão de 2026-12-17:** o provedor foi escolhido (Gemini, do Google AI Studio) e a resposta passou a ser um RAG real: busca híbrida (BM25 + vetores) e modo básico sem IA. As decisões estão na §4.7 e, em detalhe, no [`plano.md`](./plano.md) §6. As seções anteriores foram ajustadas onde mudaram.

## 1. Contexto e escopo

O AuditTrace é um monorepo feature-based (React 19 + Vite + Zustand no frontend; Express 5 em ES Modules no backend; Supabase para Auditoria e Evidências). O fluxo obrigatório é **React → Express → dados**, e as features se comunicam apenas por interfaces públicas (`index.js`). Não há autenticação: a identidade vem de `identityStore` e é enviada como `actorId` simulado.

Este design adiciona uma feature `agent` nas duas pontas. Ela responde perguntas sobre as regras usando uma **base de conhecimento nova** e um **LLM** (desde 17/12, o Gemini; §4.7). A feature não se integra a nenhuma outra feature de negócio.

## 2. Objetivos

- Fundamentar as respostas na base e verificar as fontes **no servidor**, sem depender apenas de o modelo obedecer ao prompt.
- Garantir somente leitura **por construção**: a feature não tem caminho técnico para escrever em nenhum lugar.
- Isolar o provedor de LLM atrás de um adaptador, para que a escolha (pergunta em aberto 1) não afete o restante do design.
- Rodar nos dois modos de execução (`--demo` e padrão) sem nova infraestrutura.

## 3. Não objetivos

- ~~Escolher o provedor ou o modelo de LLM.~~ Revisto em 17/12: o provedor é o Gemini, e o modelo fica em `GEMINI_MODEL` (§4.7).
- ~~Busca semântica (embeddings).~~ Revisto em 17/12: a busca lexical não encontrava paráfrases, e a busca passou a ser híbrida, sem banco (§4.7).
- Persistir conversas, métricas de uso ou a cota semanal em banco.
- Resolver a identificação robusta de quem pergunta sem autenticação (ver §6).

## 4. Design

### 4.1 Visão geral

```mermaid
flowchart LR
    UI[TraceBot flutuante<br/>React/] -->|POST /api/agent/messages| C[agent controller]
    UI -->|GET /api/agent/quota| C
    C --> L[Limiter<br/>semana + IP + global]
    C --> R[Retriever<br/>BM25 em memória]
    R --> K[(knowledge/*.md<br/>carregado no boot)]
    C --> P[LLM adapter]
    C --> V[Validador de resposta]
```

Desde 17/12, o `Retriever` é a busca híbrida (BM25 + vetores do índice JSON) e o `LLM adapter` é o Gemini, com o modo básico como alternativa sem IA (§4.7).

### 4.2 Base de conhecimento

- **Formato:** arquivos markdown em `src/backend/src/features/agent/knowledge/`, um por regra ou documento, com frontmatter `id`, `title`, `kind` (`rule` | `reference` | `faq`), `refs` (ex.: `A.5.3`) e `route` (ex.: `/politicas-e-padroes`).
- **Manutenção:** a base é editada por pull request, revisado como código. Isso responde ao **processo** da pergunta em aberto 2, mas não define o **responsável**.
- **Carga:** no boot, os arquivos são lidos, divididos em trechos (por seção `##`) e indexados num índice BM25 em memória; desde 17/12, os vetores desses trechos vêm do índice gerado por `npm run agent:index` (§4.7). O processo falha ao iniciar se algum arquivo tiver frontmatter inválido ou `id` duplicado.
- **Consequência:** a feature **não importa** o cliente Supabase nem recebe credenciais de banco. Isso atende CA8.2 de forma mais forte que uma credencial só de leitura, porque a conexão nem existe.

### 4.3 Fluxo de uma pergunta

1. **Validação:** o controller recebe `{ conversationId, question, history[] }` e o cabeçalho `X-Agent-Client` (até 16/12, `X-Agent-Session`; ver §4.6). Ele valida o tamanho da pergunta e corta o `history` nas últimas 10 trocas, o que limita o custo da memória.
2. **Limites:** o `Limiter` confere a cota semanal do navegador, a cota por IP e o teto global diário (§6). A cota **só é debitada quando a resposta dá certo** (CA6.5).
3. **Recuperação:** o `Retriever` monta a consulta com a pergunta mais a última pergunta do histórico, para resolver referências como "dela" (CA2.1), e devolve os 5 trechos mais relevantes acima de um score mínimo. Se nenhum trecho passar do corte, a resposta padrão de "fora da base" é devolvida **sem chamar o LLM**.
4. **Geração:** o adaptador recebe um system prompt fixo, os trechos delimitados com seus `id` e o histórico. Nenhuma tool é declarada. O modelo deve responder em JSON: `{ answer, sourceIds[], coverage: "full" | "partial" | "none", suggestedRoute? }`.
5. **Validação da resposta:**
   - `sourceIds` precisa ser um subconjunto dos trechos enviados ao modelo.
   - Uma resposta `full` ou `partial` sem fonte válida é trocada pela recusa padrão.
   - `suggestedRoute` precisa estar numa lista de rotas permitidas.
   - Os rótulos das fontes exibidos ao usuário vêm do **frontmatter**, nunca do texto do modelo.
6. **Retorno:** `{ answer, sources[{id,title,route}], coverage, remaining, resetsAt }` e, desde 17/12, `mode` (`ai` ou `basic`; §4.7).

Timeout: o servidor aborta a chamada ao LLM em 50 s (`AbortController`) e responde `504`. O cliente usa 60 s para cobrir a rede.

### 4.4 Adaptador de LLM

Interface única `generate({ system, messages, signal }) → { text, usage }`, com duas implementações, escolhidas só no servidor: o adaptador do **Gemini**, usado quando há `GEMINI_API_KEY` (o modelo vem de `GEMINI_MODEL`), e o **modo básico** (`basicAnswerer.js`, o antigo `fake`), que monta a resposta com o trecho da base, sem IA. O modo básico é usado sem chave, com a chave rejeitada, com a cota do Google esgotada e nos testes com `node --test`. Assim o modo demonstrativo funciona offline e os testes não custam nada nem usam a rede. `LLM_PROVIDER=basic` força o modo básico mesmo com a chave.

### 4.5 Frontend

- **Estrutura:** a feature fica em `features/agent/` (`components/AgentLauncher`, `components/AgentPanel`, `components/AgentMessage`, `services/agentApi.js`). Não há rota: o botão flutuante é montado no layout logado (§4.6).
- **Estado:** um store Zustand com o middleware `persist` sobre `sessionStorage`, que guarda a conversa única e o restante da cota. O store assina `identityStore` e se limpa quando a identidade muda (CA5.3). O `sessionStorage` já se apaga ao fechar a aba (CA5.2). O código anônimo do navegador fica fora desse store, em `localStorage` (§4.6).
- **Contador:** o restante de perguntas e a data de renovação exibidos vêm sempre do servidor (`remaining` e `resetsAt`).
- **Renderização:**
   - Markdown sem HTML bruto (`react-markdown` sem `rehype-raw`, com links restritos a rotas internas).
   - As fontes são renderizadas a partir de `sources[]` estruturado, nunca a partir do texto do modelo (CA8.5).
- **Cold start:** na primeira abertura do painel, ele reaproveita `apiReadiness.js` para aquecer a API antes da primeira pergunta (CA7.5).

### 4.6 TraceBot flutuante e cota semanal (revisão de 2026-12-16)

**Interface**

- **Botão sempre presente, painel carregado sob demanda.** `AgentLauncher` é montado no `SharedLayout` (telas do sistema) e não no `PublicLayout` (CA10.1). Ele é leve: não importa `agentApi` nem o painel. Na primeira vez em que é clicado, carrega `AgentPanel` com `React.lazy`. Antes disso não há nenhuma requisição ao assistente (CA10.9).
- **Painel montado depois da primeira abertura.** Minimizar só esconde o painel (`hidden`), sem desmontá-lo. Assim uma resposta em andamento continua quando o painel é minimizado, e o botão mostra o indicador de carregamento ou de resposta nova (CA10.7). Como o `SharedLayout` não é desmontado ao trocar de rota, o painel e a conversa continuam abertos entre telas (CA10.3, CA5.1).
- **Não modal.** O painel é `position: fixed`, sem overlay e sem bloquear o foco do resto da página. A semântica é de diálogo não modal (`role="dialog"`, `aria-modal="false"`). Esc dentro do painel minimiza e devolve o foco ao botão (CA10.4).
- **Rolagem.** O painel tem altura fixa (cerca de 600 px, limitada pela altura da janela). A lista de mensagens é a única área rolável (`min-h-0 flex-1 overflow-y-auto`). Na página antiga, a área de conversa tinha só altura mínima: crescia com as mensagens e nunca rolava, e o `overscroll-contain` prendia a roda do mouse (CA10.5).
- **Celular.** Até 640 px, o painel ocupa a tela inteira (CA10.8).
- **Sem rota.** A rota `/agent`, o item do menu e `AgentPage.jsx` saem. `/agent` cai na rota coringa e mostra a página de não encontrado (CA10.10).

**Conversa única**

- O store guarda uma única `conversation` com `id`, mensagens e contagem. "Reiniciar sessão" troca o `id` e apaga as mensagens (CA5.4). O `history` enviado vem só dessa conversa.

**Cota semanal**

- **Quem é contado.** O navegador gera um UUID, guardado em `localStorage` (`audittrace-agent-client`), e o envia no cabeçalho `X-Agent-Client`. Esse código não muda ao fechar a aba, trocar a identidade ou reiniciar a sessão (CA6.10) e não carrega dados pessoais nem o `actorId` (CA9.3).
- **Janela.** O `Limiter` guarda, por código, `{ windowStart, completed, pending }`. A janela começa no primeiro `commit()` e dura 7 dias. Ao reservar ou consultar, uma janela vencida volta a zero (CA6.9). O limite vem de `AGENT_WEEKLY_LIMIT` (padrão 150), e a duração é fixa no código.
- **Contrato.** Toda resposta `200` traz `remaining` e `resetsAt` (ISO 8601, ou `null` antes da primeira pergunta). A cota esgotada devolve `429 AGENT_WEEKLY_LIMIT` com `details.resetsAt` (CA6.4). `GET /api/agent/quota` devolve `{ limit, remaining, resetsAt }` sem chamar o LLM nem debitar nada; o painel o chama ao abrir (CA6.3).
- **Memória, não banco.** A contagem fica em memória para manter a feature sem caminho de escrita (§2). Se o processo reiniciar, a contagem recomeça. Numa proposta comercial, a cota ficaria numa tabela ligada a um usuário autenticado (registrado em `revisao.md`).

| Alternativa para a cota | Por que não |
| :--- | :--- |
| Contar pela identidade simulada (`actorId`) | No ambiente público, todos que escolhem a mesma identidade dividiriam a cota; e o `actorId` passaria a circular pela feature. |
| Contar só por IP | Redes compartilhadas (empresa, faculdade) dividiriam 150 perguntas. A cota por IP continua existindo como proteção por hora. |
| Guardar a contagem no Supabase | Criaria um caminho de escrita na feature, contra o somente leitura por construção (§2 e Constituição). |

### 4.7 RAG com Gemini e modo básico (revisão de 2026-12-17)

- **Por quê.** O adaptador `fake` copiava o trecho recuperado, e o BM25 só achava o que tinha as mesmas palavras da pergunta: "separação de funções" não chegava à R02. A pergunta em aberto 1 do PRD (provedor) foi respondida com o Gemini.
- **Ingestão fora do servidor.** `npm run agent:index` divide a base em trechos (uma seção `##` por trecho, com um hash do conteúdo), gera os embeddings com o `gemini-embedding-001` (768 dimensões) e grava um índice JSON versionado no Git. O servidor só lê esse arquivo: não chama a API no boot e não depende de disco persistente. Um trecho cujo hash não bate com a base atual nunca é usado (CA11.8).
- **Busca híbrida.** BM25 para códigos exatos ("R03", "A.5.19") e cosseno sobre os vetores para paráfrases, unidos por Reciprocal Rank Fusion; os 5 melhores trechos vão ao modelo (CA11.1, CA11.2). Se o embedding da pergunta falhar, a busca segue só com BM25.
- **Guardas antes da IA.** Pedidos de ação, regras inexistentes e controles ISO fora da base são recusados sem chamar o modelo, porque a busca pelo sentido sempre encontra algo parecido (CA3.4, CA11.9).
- **Geração.** O Gemini devolve JSON (`answer`, `sourceIds`, `coverage`) e o validador continua sendo a última palavra: fonte fora dos trechos enviados vira recusa (CA11.3).
- **Falhas.** Sem chave, com chave rejeitada ou com `429`, a resposta sai em **modo básico** (`mode: "basic"`), e depois de um `429` o servidor espera o tempo indicado pelo Google antes de tentar de novo (CA11.4, CA11.5). Falha passageira (5xx ou rede) tem uma nova tentativa e depois vira `502`, sem desconto (CA11.7).
- **Contrato.** A resposta ganha `mode` (`ai` ou `basic`), e o painel mostra "Resposta montada direto da base de regras, sem IA." no modo básico.

| Alternativa para o vector store | Por que não |
| :--- | :--- |
| ChromaDB | Em Node, é só cliente: exige um servidor Chroma à parte, que seria um segundo serviço no Render gratuito, com disco efêmero. Para 17 trechos, não se justifica (decisão D4 em `revisao.md`). |
| pgvector no Supabase (alternativa B da §5) | Criaria uma conexão de banco na feature, contra o somente leitura por construção, e não funcionaria no `--demo` offline. |

## 5. Alternativas consideradas

| Alternativa | Prós | Contras |
| :--- | :--- | :--- |
| **A. Base inteira no prompt** (sem recuperação) | Implementação mínima; o modelo vê todo o contexto, então nenhum trecho relevante fica de fora. | O custo cresce com a base em **cada** mensagem; as citações ficam menos precisas; tende a estourar a janela de contexto quando houver FAQ e textos longos. |
| **B. RAG com embeddings no Supabase (pgvector)** | Busca semântica entende sinônimos e paráfrases; escala para bases grandes; a base pode ser editada sem deploy. | Exige migration, extensão e um segundo provedor (de embeddings); cria uma conexão de banco na feature, que teria de provar que é só leitura via RLS; não funciona no modo `--demo` offline. |
| **C. Function calling** (o modelo chama `getRule(id)`) | O modelo busca exatamente o que precisa; o código fica parecido com um agente "de verdade". | Abre uma superfície de tools que o PRD quer zerada (CA8.1); a latência aumenta com chamadas encadeadas; o comportamento depende do suporte do provedor. |
| **Escolhida: BM25 em memória sobre markdown versionado** | Não usa banco nem dependência pesada; funciona em `--demo`; a revisão por PR dá rastreabilidade; as fontes são verificáveis. | A busca é lexical (sinônimos podem falhar); mudar a base exige deploy. A mitigação é manter a interface `Retriever` trocável por B quando a base crescer. |
| **Revisão de 17/12: busca híbrida com índice JSON** | Entende paráfrases sem banco nem servidor extra; o BM25 continua achando os códigos exatos; funciona sem chave, só com o BM25. | O índice precisa ser gerado de novo (`npm run agent:index`) quando a base muda; um teste e o `agent:index:check` acusam o índice obsoleto (§4.7). |

## 6. Preocupações transversais

### Segurança

- **Prompt injection:** o modelo não tem tools, conexão de banco nem acesso às outras features. O pior resultado possível de uma injeção é **texto ruim**, e o validador (§4.3, passo 5) descarta respostas sem fonte válida. Os trechos da base vão delimitados e marcados como dados no prompt.
- **Abuso e custo:** a cota semanal é contornável, porque o código do navegador é gerado pelo cliente (basta limpar o `localStorage`). Por isso há três camadas:
   - cota semanal por código do navegador
   - cota por IP (janela de 1 h)
   - **teto global diário** de chamadas ao LLM, que, ao ser atingido, devolve `429` com uma mensagem amigável

  Os contadores ficam em memória e zeram quando o processo reinicia, o que é aceitável no ambiente acadêmico.
- **Segredos:** a `GEMINI_API_KEY` fica só no backend (`.env` local ou variável do Render, nunca versionada), seguindo a regra existente para credenciais privilegiadas. Só o `geminiClient.js` a envia, no cabeçalho `x-goog-api-key`, e ela é removida de qualquer mensagem de erro. Nenhuma variável `VITE_*` é usada para isso.
- **Saída:** o markdown é sanitizado e não aceita HTML (§4.5). O `answer` passa por um limite de tamanho antes de ser enviado.

### Privacidade

- O servidor **não armazena** perguntas nem respostas; o histórico vive só no `sessionStorage` do navegador.
- O texto da pergunta é enviado ao provedor de LLM. A recomendação era exigir **não uso para treinamento**; na camada gratuita do Gemini, o Google pode usar o conteúdo para melhorar seus produtos. Aceitamos isso no ambiente acadêmico (decisão D-RAG-1, D3 em `revisao.md`), e o painel avisa que as perguntas são processadas por um serviço de IA externo (CA9.4).
- A interface mostra um aviso para não digitar dados pessoais.
- O `actorId` **não** é enviado ao LLM.

### Observabilidade

- **Log estruturado por requisição**, sem o texto da pergunta nem da resposta:
   - `requestId`
   - hash do código do navegador (até 16/12, do `sessionId`)
   - latência total e do LLM
   - tokens de entrada e saída
   - `coverage` e `sourceIds`
   - desfecho (`ok`, `out_of_scope`, `rejected_no_source`, `timeout`, `limit`, `provider_error`)
   - desde 17/12: `mode` (`ai` ou `basic`), `retrieval` (`hybrid` ou `lexical`) e `fallbackReason` (por que caiu no modo básico ou na busca lexical)
- **Sinais de qualidade:** uma taxa alta de `rejected_no_source` indica alucinação ou recuperação fraca; muitos `out_of_scope` em perguntas válidas indicam lacuna na base.
- **Conjunto de avaliação:** cerca de 30 perguntas com fonte e `coverage` esperados, incluindo casos de H3 e de injeção de H8. Ele roda no CI contra o modo básico, para cobrir validação e roteamento. Contra o Gemini de verdade, `npm run agent:eval:live` mede 12 paráfrases e 6 perguntas fora da base.
- A avaliação determinística do CI está em `auditTrace/src/backend/src/features/agent/evaluation.test.js`. A tabela CA → teste e o roteiro manual da interface estão em [`agent-acceptance-traceability.md`](./agent-acceptance-traceability.md).
- **Endpoint de status:** `GET /api/agent/health` informa o provedor e o modelo, o modo (`ai`, `basic` ou `cooldown`), o tipo de busca, o estado do índice vetorial, o número de documentos carregados e se o teto global foi atingido.
