# Design doc — Chatbot de consulta às regras (`/agent`)

> Requisitos: [`docs/prd.md`](./prd.md). Este documento trata do **como**; os critérios de aceite são referenciados pelo identificador (ex.: CA6.5) e não são repetidos aqui.

## 1. Contexto e escopo

O AuditTrace é um monorepo feature-based (React 19 + Vite + Zustand no frontend; Express 5 em ES Modules no backend; Supabase para Auditoria e Evidências). O fluxo obrigatório é **React → Express → dados**, e as features se comunicam apenas por interfaces públicas (`index.js`). Não há autenticação: a identidade vem de `identityStore` e é enviada como `actorId` simulado.

Este design adiciona uma feature `agent` nas duas pontas. Ela responde perguntas sobre as regras usando uma **base de conhecimento nova** e um **LLM de provedor ainda indefinido**. A feature não se integra a nenhuma outra feature de negócio.

## 2. Objetivos

- Fundamentar as respostas na base e verificar as fontes **no servidor**, sem depender apenas de o modelo obedecer ao prompt.
- Garantir somente leitura **por construção**: a feature não tem caminho técnico para escrever em nenhum lugar.
- Isolar o provedor de LLM atrás de um adaptador, para que a escolha (pergunta em aberto 1) não afete o restante do design.
- Rodar nos dois modos de execução (`--demo` e padrão) sem nova infraestrutura.

## 3. Não objetivos

- Escolher o provedor ou o modelo de LLM.
- Busca semântica (embeddings). O tamanho previsto da base não justifica isso agora.
- Persistir conversas ou métricas de uso em banco.
- Resolver a identificação robusta de sessão sem autenticação (ver §6).

## 4. Design

### 4.1 Visão geral

```mermaid
flowchart LR
    UI[/agent<br/>React/] -->|POST /api/agent/messages| C[agent controller]
    C --> L[Limiter<br/>sessão + global]
    C --> R[Retriever<br/>BM25 em memória]
    R --> K[(knowledge/*.md<br/>carregado no boot)]
    C --> P[LLM adapter]
    C --> V[Validador de resposta]
```

### 4.2 Base de conhecimento

- **Formato:** arquivos markdown em `src/backend/src/features/agent/knowledge/`, um por regra ou documento, com frontmatter `id`, `title`, `kind` (`rule` | `reference` | `faq`), `refs` (ex.: `A.5.3`) e `route` (ex.: `/politicas-e-padroes`).
- **Manutenção:** a base é editada por pull request, revisado como código. Isso responde ao **processo** da pergunta em aberto 2, mas não define o **responsável**.
- **Carga:** no boot, os arquivos são lidos, divididos em trechos (por seção `##`) e indexados num índice BM25 em memória. O processo falha ao iniciar se algum arquivo tiver frontmatter inválido ou `id` duplicado.
- **Consequência:** a feature **não importa** o cliente Supabase nem recebe credenciais de banco. Isso atende CA8.2 de forma mais forte que uma credencial só de leitura, porque a conexão nem existe.

### 4.3 Fluxo de uma pergunta

1. **Validação:** o controller recebe `{ conversationId, question, history[] }` e o cabeçalho `X-Agent-Session`. Ele valida o tamanho da pergunta e corta o `history` nas últimas 10 trocas, o que limita o custo da memória.
2. **Limites:** o `Limiter` confere a cota da sessão e o teto global diário (§6). A cota **só é debitada quando a resposta dá certo** (CA6.5).
3. **Recuperação:** o `Retriever` monta a consulta com a pergunta mais a última pergunta do histórico, para resolver referências como "dela" (CA2.1), e devolve os 5 trechos mais relevantes acima de um score mínimo. Se nenhum trecho passar do corte, a resposta padrão de "fora da base" é devolvida **sem chamar o LLM**.
4. **Geração:** o adaptador recebe um system prompt fixo, os trechos delimitados com seus `id` e o histórico. Nenhuma tool é declarada. O modelo deve responder em JSON: `{ answer, sourceIds[], coverage: "full" | "partial" | "none", suggestedRoute? }`.
5. **Validação da resposta:**
   - `sourceIds` precisa ser um subconjunto dos trechos enviados ao modelo.
   - Uma resposta `full` ou `partial` sem fonte válida é trocada pela recusa padrão.
   - `suggestedRoute` precisa estar numa lista de rotas permitidas.
   - Os rótulos das fontes exibidos ao usuário vêm do **frontmatter**, nunca do texto do modelo.
6. **Retorno:** `{ answer, sources[{id,title,route}], coverage, remaining }`.

Timeout: o servidor aborta a chamada ao LLM em 50 s (`AbortController`) e responde `504`. O cliente usa 60 s para cobrir a rede.

### 4.4 Adaptador de LLM

Interface única `generate({ system, messages, signal }) → { text, usage }`. A implementação é escolhida por `LLM_PROVIDER` e a chave vem de `LLM_API_KEY`, ambas apenas no servidor. Existe uma implementação `fake` determinística, usada em `--demo` sem chave e nos testes com `node --test`. Assim o modo demonstrativo funciona offline e os testes não custam nada.

### 4.5 Frontend

- **Estrutura:** a feature fica em `features/agent/` (`pages/AgentPage`, `components/`, `services/agentApi.js`) e a rota `/agent` entra no layout logado.
- **Estado:** um store Zustand com o middleware `persist` sobre `sessionStorage`, que guarda as conversas, o `sessionId` (UUID) e o restante da cota. O store assina `identityStore` e se limpa quando a identidade muda (CA5.3). O `sessionStorage` já se apaga ao fechar a aba (CA5.2).
- **Contador:** o restante de perguntas exibido vem sempre do `remaining` do servidor. O contador local é só otimista.
- **Renderização:**
   - Markdown sem HTML bruto (`react-markdown` sem `rehype-raw`, com links restritos a rotas internas).
   - As fontes são renderizadas a partir de `sources[]` estruturado, nunca a partir do texto do modelo (CA8.5).
- **Cold start:** ao entrar em `/agent`, a página reaproveita `apiReadiness.js` para aquecer a API antes da primeira pergunta.

## 5. Alternativas consideradas

| Alternativa | Prós | Contras |
| :--- | :--- | :--- |
| **A. Base inteira no prompt** (sem recuperação) | Implementação mínima; o modelo vê todo o contexto, então nenhum trecho relevante fica de fora. | O custo cresce com a base em **cada** mensagem; as citações ficam menos precisas; tende a estourar a janela de contexto quando houver FAQ e textos longos. |
| **B. RAG com embeddings no Supabase (pgvector)** | Busca semântica entende sinônimos e paráfrases; escala para bases grandes; a base pode ser editada sem deploy. | Exige migration, extensão e um segundo provedor (de embeddings); cria uma conexão de banco na feature, que teria de provar que é só leitura via RLS; não funciona no modo `--demo` offline. |
| **C. Function calling** (o modelo chama `getRule(id)`) | O modelo busca exatamente o que precisa; o código fica parecido com um agente "de verdade". | Abre uma superfície de tools que o PRD quer zerada (CA8.1); a latência aumenta com chamadas encadeadas; o comportamento depende do suporte do provedor. |
| **Escolhida: BM25 em memória sobre markdown versionado** | Não usa banco nem dependência pesada; funciona em `--demo`; a revisão por PR dá rastreabilidade; as fontes são verificáveis. | A busca é lexical (sinônimos podem falhar); mudar a base exige deploy. A mitigação é manter a interface `Retriever` trocável por B quando a base crescer. |

## 6. Preocupações transversais

### Segurança

- **Prompt injection:** o modelo não tem tools, conexão de banco nem acesso às outras features. O pior resultado possível de uma injeção é **texto ruim**, e o validador (§4.3, passo 5) descarta respostas sem fonte válida. Os trechos da base vão delimitados e marcados como dados no prompt.
- **Abuso e custo:** o limite de sessão é contornável, porque o `sessionId` é gerado pelo cliente. Por isso há três camadas:
   - cota por `sessionId`
   - cota por IP (janela de 1 h)
   - **teto global diário** de chamadas ao LLM, que, ao ser atingido, devolve `429` com uma mensagem amigável

  Os contadores ficam em memória e zeram quando o processo reinicia, o que é aceitável no ambiente acadêmico.
- **Segredos:** `LLM_API_KEY` fica só no backend (Render env), seguindo a regra existente para credenciais privilegiadas. Nenhuma variável `VITE_*` é usada para isso.
- **Saída:** o markdown é sanitizado e não aceita HTML (§4.5). O `answer` passa por um limite de tamanho antes de ser enviado.

### Privacidade

- O servidor **não armazena** perguntas nem respostas; o histórico vive só no `sessionStorage` do navegador.
- O texto da pergunta é enviado ao provedor de LLM. A escolha do provedor deve exigir **não uso para treinamento** e a menor retenção disponível.
- A interface mostra um aviso para não digitar dados pessoais.
- O `actorId` **não** é enviado ao LLM.

### Observabilidade

- **Log estruturado por requisição**, sem o texto da pergunta nem da resposta:
   - `requestId`
   - hash do `sessionId`
   - latência total e do LLM
   - tokens de entrada e saída
   - `coverage` e `sourceIds`
   - desfecho (`ok`, `out_of_scope`, `rejected_no_source`, `timeout`, `limit`, `provider_error`)
- **Sinais de qualidade:** uma taxa alta de `rejected_no_source` indica alucinação ou recuperação fraca; muitos `out_of_scope` em perguntas válidas indicam lacuna na base.
- **Conjunto de avaliação:** cerca de 30 perguntas com fonte e `coverage` esperados, incluindo casos de H3 e de injeção de H8. Ele roda sob demanda contra o provedor real e no CI contra o adaptador `fake`, para cobrir validação e roteamento.
- A avaliação determinística do CI está em `auditTrace/src/backend/src/features/agent/evaluation.test.js`. A tabela CA → teste e o roteiro manual da interface estão em [`agent-acceptance-traceability.md`](./agent-acceptance-traceability.md).
- **Endpoint de status:** `GET /api/agent/health` informa o provedor configurado, o número de documentos carregados e se o teto global foi atingido.
