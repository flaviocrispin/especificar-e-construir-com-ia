<div align="center">

# AuditTrace

**Procurement Risk & Compliance** · _Governança em cada decisão._

Apoio à decisão para riscos e conformidade em compras corporativas B2B: políticas, fornecedores, alertas e trilha de auditoria em um único fluxo, agora com um **assistente de IA para consultar as regras de auditoria**.

Projeto Integrador da formação **Ada DiverseDEV**, em parceria com o **Mercado Eletrônico**, usado como projeto modelo da disciplina **Especificar e Construir com IA** pela dupla **Bruna e Huann**.

[![Demonstração online](https://img.shields.io/badge/Demonstra%C3%A7%C3%A3o_online-140C87?style=for-the-badge&logo=githubpages&logoColor=B8E34B)](https://audittrace.github.io/)

![React](https://img.shields.io/badge/React-19-140C87?style=flat-square&logo=react&logoColor=43BCCF)
![Vite](https://img.shields.io/badge/Vite-8-140C87?style=flat-square&logo=vite&logoColor=B8E34B)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-140C87?style=flat-square&logo=tailwindcss&logoColor=43BCCF)
![Node.js](https://img.shields.io/badge/Node.js-24.19.0-140C87?style=flat-square&logo=nodedotjs&logoColor=B8E34B)
![Express](https://img.shields.io/badge/Express-5-140C87?style=flat-square&logo=express&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-140C87?style=flat-square&logo=supabase&logoColor=B8E34B)

[Novidade: TraceBot](#novidade-tracebot-o-assistente-de-regras) ·
[Sobre](#sobre-o-audittrace) ·
[Funcionalidades](#funcionalidades) ·
[Regras](#regras-de-controle) ·
[Arquitetura](#arquitetura) ·
[Como executar](#como-executar) ·
[Estruturas de dados](#estruturas-de-dados-e-algoritmos) ·
[Testes](#testes-e-validações) ·
[Equipe](#equipe)

</div>

> [!NOTE]
> Protótipo acadêmico. O AuditTrace não é um ERP nem um sistema de certificação, e não tem autenticação real: a identidade é demonstrativa e o `actorId` é simulado. Todos os dados são fictícios.

---

## Novidade: TraceBot, o assistente de regras

> [!IMPORTANT]
> **Status: implementado.** Para iniciar localmente em modo demonstrativo, siga a seção de execução local abaixo.

O assistente começou como a página `/agent` e, em 16/12/2026, virou o **TraceBot**: um botão flutuante com a Trace, presente em todas as telas do sistema, que abre um painel de chat sem bloquear a aplicação. O painel tem uma conversa por sessão, "Minimizar" (que guarda a conversa) e "Reiniciar sessão" (que a apaga, depois de confirmar), e uma cota de **150 perguntas a cada 7 dias** por navegador. As decisões e o motivo de cada uma estão na [revisão](../docs/revisao.md#mudança-da-tela-do-agent-ao-tracebot).

### O que foi feito no laboratório

O AuditTrace já existia: foi construído por uma equipe de cinco pessoas no Projeto Integrador. No laboratório da disciplina **Especificar e Construir com IA** (dezembro de 2026), a dupla **Bruna e Huann** especificou e construiu **só o Assistente de regras**, hoje o painel flutuante **TraceBot**.

| Feito no laboratório (Bruna e Huann) | Já existia no AuditTrace (Projeto Integrador) |
| :--- | :--- |
| Documentos do ciclo SDD em [`docs/`](../docs/): PRD, design doc, protótipo, [constituição](../docs/constituicao.md), spec, plano, tarefas, rastreabilidade e revisão | Compras com R01 e R02, Alertas com fila FIFO, Auditoria com lista ligada, Fornecedores com R03 e R04 (DFS), Políticas e Dashboard |
| Backend `src/backend/src/features/agent/`: base de regras em Markdown, busca BM25, cotas, adaptador de LLM, validador de respostas, controller e rotas `/api/agent` | Arquitetura do monorepo, composição da API em `app.js`, modos padrão e demonstrativo, envelope de respostas e Supabase |
| Frontend `src/frontend/src/features/agent/`: botão flutuante e painel do TraceBot (carregado só no primeiro clique), store da conversa, código anônimo do navegador, textos da cota, cliente da API e componente de mensagem | Design System, layout logado, identidades demonstrativas e `apiReadiness` (reaproveitado pelo Assistente para preparar a API) |
| Ligações nos arquivos existentes: botão no `SharedLayout.jsx` e montagem em `app.js` (a rota `/agent` e o item do menu foram removidos na mudança para o TraceBot) | Testes das demais features |
| Testes do Assistente (`agent*.test.js`, `limiter.test.js`, `llm.test.js`, `evaluation.test.js`, `agent.test.js` e o teste de navegador `agentPanel.browser.test.js`) e o script `npm test` | — |

### Documentação do Assistente nas 4 formas

| Forma | Para quem | Onde está |
| :--- | :--- | :--- |
| **Tutorial** (aprender fazendo) | Quem nunca usou o Assistente | [Rodar localmente e fazer as primeiras perguntas](#tracebot-assistente-de-regras--rodar-localmente) |
| **Guia prático** (resolver uma tarefa) | Quem precisa conferir ou alterar algo | [Conferir os critérios com o roteiro manual](../docs/agent-acceptance-traceability.md#roteiro-manual-de-interface) · [Rodar os testes](#testes-e-validações) · [Adicionar ou editar uma regra da base](#como-adicionar-ou-editar-uma-regra-da-base) |
| **Referência** (consultar fatos) | Quem precisa de um valor exato | [Limites de uso](#limites-de-uso) · [Endpoints da API](#endpoints-da-api) · [Scripts](#scripts-disponíveis) · [Spec](../docs/spec.md) · [Plano técnico, com o contrato da API](../docs/plano.md) |
| **Explicação** (entender o porquê) | Quem quer entender as decisões | [Princípios de segurança](#princípios-de-segurança) · [Como funciona](#como-funciona) · [Design doc](../docs/design.md) · [Revisão das decisões sobre o código gerado](../docs/revisao.md) |

Hoje, para entender o que uma regra faz, quando é disparada e qual é a sua referência ISO, a pessoa precisa navegar por **Políticas e padrões** ou pela documentação. O chatbot permite perguntar em linguagem natural, por exemplo _"O que é R01 e quando ela é disparada?"_, e receber uma resposta **fundamentada e com a fonte citada**.

### O que ele faz

- **Responde sobre as regras R01–R04** e as referências da ISO/IEC 27001:2022, sempre citando a regra ou o documento que sustenta a resposta.
- **Entende perguntas de acompanhamento** dentro da mesma conversa (_"E qual a referência ISO dela?"_).
- **Recusa o que não está na base**: perguntas fora do tema, controles não cadastrados e pedidos de dados operacionais (nesse caso, indica o módulo certo, como `/compras`).
- **Uma conversa por sessão**, com memória. "Minimizar" recolhe o painel e guarda a conversa; "Reiniciar sessão" apaga a conversa depois de confirmar. Fechar a aba ou trocar a identidade também descarta a conversa.

### Princípios de segurança

O chatbot é **somente leitura por construção**, não só por instrução no prompt:

- O LLM **não tem tools** nem function calling, **nem conexão com o banco**, nem acesso às APIs de Compras, Alertas, Fornecedores ou Auditoria. O pior resultado de um prompt injection é texto ruim, nunca uma escrita.
- O servidor **valida as fontes** citadas pelo modelo; respostas sem fonte válida viram a recusa padrão. Os rótulos das fontes vêm da base, nunca do texto gerado.
- A saída é tratada como **markdown sanitizado**, sem HTML, scripts ou componentes.
- Perguntas e respostas **não são armazenadas** no servidor; a conversa vive só no `sessionStorage`. A cota é contada por um código anônimo do navegador (no `localStorage`), sem a identidade simulada nem dados pessoais.

### Limites de uso

| Limite                     | Valor                                                       |
| :------------------------- | :---------------------------------------------------------- |
| Perguntas por navegador    | 150 a cada 7 dias (a janela começa na primeira pergunta)     |
| Caracteres por pergunta    | 500                                                         |
| Conversas                  | 1 por sessão                                                |
| Tempo máximo por resposta  | 60 s                                                        |

O painel mostra quantas perguntas restam e em quantos dias a cota renova, com alerta a partir de 15 restantes. Falhas e timeouts não consomem perguntas, e "Reiniciar sessão", fechar a aba ou trocar a identidade não devolvem perguntas. O backend revalida os limites e aplica a cota semanal por navegador (`AGENT_WEEKLY_LIMIT`), a cota por IP (`AGENT_IP_LIMIT_PER_HOUR`) e um teto global diário de chamadas ao LLM (`AGENT_GLOBAL_DAILY_LIMIT`). A contagem fica em memória e recomeça se a API reiniciar.

### Como funciona

```mermaid
flowchart LR
    UI["TraceBot<br/>painel flutuante React"] -->|"POST /api/agent/messages<br/>GET /api/agent/quota"| C[Controller]
    C --> L["Limiter<br/>cota semanal, IP e teto global"]
    C --> R["Retriever<br/>BM25 em memória"]
    R --> K[("knowledge/*.md<br/>versionado no repositório")]
    C --> P["Adaptador de LLM<br/>provedor trocável"]
    C --> V["Validador<br/>fontes e rotas"]
```

- **Base de conhecimento:** arquivos markdown versionados em `src/backend/src/features/agent/knowledge/`, revisados por pull request e indexados com BM25 na inicialização.
- **Provedor de LLM agnóstico:** interface única `generate()`, com um adaptador `fake` determinístico para o modo demonstrativo offline e para os testes.
- **Frontend:** feature `features/agent/` com o botão flutuante no layout logado e o painel carregado sob demanda (`React.lazy`), store Zustand com uma conversa persistida em `sessionStorage`, contador de caracteres e da cota semanal, skeleton de carregamento e "Tentar novamente".
- **Cota semanal:** 150 perguntas a cada 7 dias por navegador, contadas por um código anônimo (`X-Agent-Client`, guardado em `localStorage`). A contagem fica na memória do servidor: reiniciar a API a zera (veja [Limitações conhecidas](#limitações-conhecidas)).

### Documentação

| Documento                          | Conteúdo                                                                                       |
| :--------------------------------- | :--------------------------------------------------------------------------------------------- |
| [PRD](../docs/prd.md)              | Objetivos, premissas, 8 histórias com critérios de aceite, perguntas em aberto e fora de escopo. |
| [Design doc](../docs/design.md)    | Arquitetura, fluxo de uma pergunta, alternativas consideradas, segurança, privacidade e observabilidade. |
| [Constituição](../docs/constituicao.md) | Os 5 princípios que nenhuma spec, plano ou código do Assistente pode violar. |
| [Spec](../docs/spec.md)            | Jornadas, critérios de sucesso (Dado/Quando/Então) e fora do escopo do Assistente. |
| [Plano técnico](../docs/plano.md)  | Direção técnica, contrato da API, ordem de execução, verificação e riscos. |
| [Protótipo](<../docs/prototipo/Protótipo agent flutuante — Assistente de regras.html>) | HTML exportado do Claude Design com os estados do TraceBot flutuante. O prompt usado está em [`prompt-claude-design-assistente-flutuante.md`](../docs/prototipo/prompt-claude-design-assistente-flutuante.md). |
| [Como rodar localmente](#tracebot-assistente-de-regras--rodar-localmente) | Passo a passo do modo demonstrativo, sem chave de API. |

### Como adicionar ou editar uma regra da base

1. Crie ou edite um arquivo em `src/backend/src/features/agent/knowledge/`, seguindo o formato dos existentes (`R01.md`, por exemplo).
2. No frontmatter, preencha `id`, `title`, `kind` (`rule`, `reference` ou `faq`), `refs` e `route`. O campo `refs` é lido como JSON e precisa de aspas duplas: `refs: ["A.5.3"]`. Por isso essa pasta fica fora do Prettier.
3. Divida o corpo em seções `##` (objetivo, gatilho e referência). Seção vazia ou frontmatter inválido impedem a API de iniciar, e o erro mostra o nome do arquivo.
4. Rode `npm test` e confira se o `evaluation.test.js` continua passando. Uma regra nova também deve ganhar casos de avaliação.

**Limitação atual:** o adaptador `fake` atende ao modo demonstrativo e aos testes; ainda não há integração com um provedor real de LLM.

---

## Sobre o AuditTrace

### O problema

Em compras corporativas, a conformidade depende de informações dispersas: quem aprovou, por qual valor, se o fornecedor foi avaliado e se há dependências de risco na cadeia. Quando um valor muda depois da aprovação, quando alguém aprova a própria solicitação ou quando um fornecedor crítico não tem avaliação atual, a falha costuma ser percebida tarde e sem evidência organizada.

### A solução

O AuditTrace é uma camada didática de GRC (governança, riscos e conformidade) para compras B2B, voltada a analistas de compras, GRC, segurança da informação e revisores:

- **Antes da contratação:** avalia critérios de segurança e dependências diretas e indiretas do fornecedor.
- **Durante a compra:** aplica regras determinísticas de aprovação e segregação de funções.
- **Após a detecção:** organiza alertas em fila de revisão, vincula evidências à trilha de auditoria e registra decisões.

As políticas simuladas são inspiradas em controles da ISO/IEC 27001:2022 (`A.5.3`, `A.5.19`, `A.5.21`, `A.8.15`). O projeto não representa certificação nem conformidade oficial.

---

## Funcionalidades

| Módulo                     | Rota                   | O que oferece                                                                                  | Status         |
| :------------------------- | :--------------------- | :--------------------------------------------------------------------------------------------- | :------------- |
| **Dashboard**              | `/dashboard`           | Panorama executivo, atividade operacional e riscos e controles.                                | Implementado   |
| **Compras**                | `/compras`             | Cadastro, aprovação, alteração de valor e regras R01/R02.                                      | Implementado   |
| **Fornecedores**           | `/fornecedores`        | Cadastro, avaliação de segurança, dependências e análise de riscos R03/R04.                    | Implementado   |
| **Central de Alertas**     | `/alertas`             | Revisão de alertas em fila FIFO, com filtros e ordenação apenas visuais.                       | Implementado   |
| **Auditoria e Evidências** | `/auditoria`           | Trilha de eventos encadeados, evidências, filtros e timeline.                                  | Implementado   |
| **Políticas e padrões**    | `/politicas-e-padroes` | Regras R01–R04 e ligação com a ISO/IEC 27001:2022.                                             | Implementado   |
| **TraceBot (Assistente de regras)** | Botão flutuante nas telas do sistema | Chatbot somente leitura que explica as regras com fonte citada.          | **Implementado** |

A área pública tem a landing (`/`) e o acesso demonstrativo (`/acesso`), onde se escolhe uma identidade simulada.

### Identidades demonstrativas

| Identidade | Nome           | Perfil                                                         |
| :--------- | :------------- | :------------------------------------------------------------- |
| `USR-001`  | Camila Ribeiro | Auditora: consulta, sem solicitar nem aprovar.                 |
| `USR-002`  | Mariana Costa  | Solicitante: cria e edita compras.                             |
| `USR-003`  | Rafael Almeida | Aprovador: aprova ou rejeita.                                  |
| `USR-004`  | Joana Martins  | Solicitante e aprovadora: usada para demonstrar a R02.         |

---

## Regras de controle

As regras são determinísticas e vivem nas features responsáveis; não há motor centralizado de políticas. São exatamente essas regras que o chatbot explica.

| Regra   | Propósito                                                           | Comportamento                                                                                         | Referência       | Natureza    |
| :------ | :------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------- | :--------------- | :---------- |
| **R01** | Impedir que um valor alterado herde uma aprovação feita sobre outro. | Invalida a aprovação anterior (mantendo o histórico), exige nova aprovação e registra alerta e evento. | Política interna | Operacional |
| **R02** | Segregação de funções: quem solicita não aprova a própria compra.    | Bloqueia a autoaprovação (HTTP `409`), mantém a compra pendente e registra alerta e evento.          | `A.5.3`          | Operacional |
| **R03** | Sinalizar fornecedores críticos sem avaliação de segurança vigente.  | Retorna um achado para fornecedor `critical` com avaliação ausente ou vencida.                        | `A.5.19`         | Consultiva  |
| **R04** | Revelar riscos indiretos na cadeia de fornecedores.                  | DFS recursiva nas dependências: um caminho de evidência por fornecedor de risco, mais os ciclos.     | `A.5.21`         | Consultiva  |

R03 e R04 não bloqueiam operações nem geram alertas persistidos.

**Avaliação de segurança de fornecedores:** cinco respostas booleanas (`A.5.1`, `A.5.15`, `A.5.24`, `A.5.21`, `A.8.8`). A pontuação é a porcentagem de respostas positivas: `low` de 80 a 100, `medium` de 50 a 79 e `high` abaixo de 50; sem avaliação vigente, `unassessed`. Os cortes são critérios didáticos, não exigências da ISO.

---

## Arquitetura

### Estrutura do projeto

Monorepo com npm Workspaces e organização **feature-based**: cada módulo expõe sua interface pública por `index.js`.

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
│       │   └── agent/knowledge/ # regras em Markdown usadas pelo Assistente
│       ├── src/demo/        # base demonstrativa em memória
│       └── test/            # testes de infraestrutura
├── database/                # schema, seed e migrations do Supabase/PostgreSQL
├── package.json             # workspaces (src/*) e scripts
└── render.yaml              # serviço da API demonstrativa no Render
```

A feature `agent` fica em `src/frontend/src/features/agent/` e `src/backend/src/features/agent/`, sem dependência de nenhuma outra feature de negócio.

### Fluxo de comunicação

O caminho dos dados é sempre **React → Express → dados**.

```mermaid
flowchart TB
    U([Pessoa usuária]) --> F["Frontend<br/>React + Vite"]
    F -->|/api| B["Backend<br/>Express"]
    B --> C{"Composição<br/>em app.js"}
    C -->|dev:backend:demo| D[("Sessão em memória<br/>compartilhada")]
    C -->|dev:backend| S[("Supabase<br/>Auditoria e Evidências")]
    B --> AG["Feature agent<br/>base markdown + adaptador fake"]
```

### Fluxo entre Compras, Alertas e Auditoria

```mermaid
flowchart TB
    A([Alteração de valor<br/>ou aprovação]) --> B{Compras}
    B -->|R01| C[Invalida a aprovação]
    B -->|R02| D[Bloqueia a autoaprovação<br/>HTTP 409]
    C --> E[Registra alerta e evento]
    D --> E
    E --> F[Alertas<br/>fila FIFO]
    E --> G[Auditoria<br/>lista ligada]
    F --> H[Revisão do alerta] --> G
```

### Persistência por modo

| Módulo           | Modo demonstrativo (`--demo`) | Modo padrão               |
| :--------------- | :---------------------------- | :------------------------ |
| **Auditoria**    | Memória                       | Supabase (`audit_events`) |
| **Evidências**   | Memória                       | Supabase (`evidence`)     |
| **Alertas**      | Memória                       | Não montado*              |
| **Compras**      | Memória                       | Não montado               |
| **Fornecedores** | Memória                       | Memória                   |
| **Políticas**    | Catálogo em memória           | Catálogo em memória       |
| **Dashboard**    | Resumo em memória             | Indisponível (`503`)      |

_\*Alertas já tem um repository Supabase implementado, com reidratação da fila FIFO, mas ainda não está montado na API._

### Endpoints da API

| Prefixo             | Operações                                                                      | Modo                   |
| :------------------ | :----------------------------------------------------------------------------- | :--------------------- |
| `/api/health`       | Verificação de disponibilidade.                                                | Padrão e demonstrativo |
| `/api/audit-events` | Consulta da trilha de eventos.                                                 | Padrão e demonstrativo |
| `/api/suppliers`    | CRUD, avaliações, dependências e análise de risco (R03/R04).                   | Padrão e demonstrativo |
| `/api/policies`     | Catálogo das regras.                                                           | Padrão e demonstrativo |
| `/api/purchases`    | Cadastro, consulta, aprovação, alteração de valor, histórico e rastro.         | Demonstrativo          |
| `/api/alerts`       | Consulta com filtros, cabeça da fila, recorte da fila e revisão.               | Demonstrativo          |
| `/api/dashboard`    | `GET /api/dashboard/summary`.                                                  | Demonstrativo          |
| `/api/agent`        | `POST /api/agent/messages`, `GET /api/agent/quota` (cota semanal, com o cabeçalho `X-Agent-Client`) e `GET /api/agent/health`. Com `GEMINI_API_KEY` e `GEMINI_MODEL`, responde com o Gemini (RAG); sem a chave, em modo básico. | Padrão e demonstrativo |

As respostas usam o envelope `{ data: ... }`. No modo demonstrativo, o cabeçalho `X-AuditTrace-Persistence: memory-demo` indica dados em memória.

---

## Como executar

### Pré-requisitos

- [Git](https://git-scm.com/)
- Node.js **24.19.0** (há um `.nvmrc`; com nvm-windows: `nvm install 24.19.0` e `nvm use 24.19.0`)
- npm **11 ou superior**

### Instalação

Todos os comandos rodam **dentro da pasta `auditTrace/`**:

```bash
git clone https://github.com/flaviocrispin/especificar-e-construir-com-ia.git
cd especificar-e-construir-com-ia
git checkout aluno/bruna-e-huann
cd bruna-e-huann/auditTrace
npm install
```

### Modo demonstrativo (recomendado, sem credenciais)

Em dois terminais, na pasta `auditTrace/`:

```bash
npm run dev:frontend       # interface (o Vite informa o endereço)
npm run dev:backend:demo   # API em http://127.0.0.1:3000, dados em memória
```

A base inicial tem 12 compras, 8 fornecedores, 7 avaliações, 9 dependências, 3 alertas, 5 eventos de auditoria e 3 evidências. Reiniciar a API restaura esses cenários.

### TraceBot (Assistente de regras) — rodar localmente

Na raiz da aplicação `auditTrace/`, instale as dependências:

```bash
npm install
```

Inicie os serviços em dois terminais, ambos na raiz `auditTrace/`:

```bash
# Terminal 1 — backend em modo demo
npm run dev:backend:demo
```

```bash
# Terminal 2 — frontend
npm run dev:frontend
```

Abra [http://localhost:5173/dashboard](http://localhost:5173/dashboard) (se necessário, entre pelo acesso demonstrativo) e clique no botão da Trace no canto inferior direito. Na primeira abertura, o painel prepara a API e mostra a cota da semana. Sem `GEMINI_API_KEY`, o TraceBot responde em **modo básico**: mostra o trecho mais relevante da base, sem IA, com o aviso “Resposta montada direto da base de regras, sem IA.”.

#### TraceBot com Gemini (RAG)

O modelo recomendado para `GEMINI_MODEL` é **`gemini-3.5-flash-lite`**: foi com ele que o TraceBot foi validado no localhost e acertou todas as perguntas da avaliação ao vivo (12 de 12 paráfrases com a fonte certa e 6 de 6 recusas). Com outros modelos que testamos, a geração caiu no modo básico ou devolveu erro.

1. Crie uma chave no Google AI Studio e crie o arquivo `auditTrace/.env` (na raiz da aplicação, ao lado deste README). Ele nunca é versionado:

   ```bash
   GEMINI_API_KEY=sua-chave
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

2. Na raiz `auditTrace/`, confira o índice vetorial da base de regras. Ele já vem versionado em `src/backend/src/features/agent/knowledge-index/vectors.json`; só é preciso gerá-lo de novo quando a base mudar (o comando só envia ao Google os trechos novos ou alterados):

   ```bash
   npm run agent:index:check   # confere sem rede
   npm run agent:index         # gera ou atualiza, se o check acusar diferença
   ```

3. Inicie os serviços em dois terminais, ambos na raiz `auditTrace/`:

   ```bash
   # Terminal 1 — backend em modo demo, carregando o .env da raiz do auditTrace
   node --env-file=.env src/backend/src/server.js --demo
   ```

   ```bash
   # Terminal 2 — frontend
   npm run dev --workspace=@audittrace/frontend
   ```

   O `--env-file=.env` faz o Node parar com erro se o arquivo não existir; nesse caso, confira se o `.env` está na raiz `auditTrace/`. O índice é lido quando o backend sobe: se rodar `npm run agent:index` com o backend ligado, reinicie-o.

4. Abra [http://localhost:5173/dashboard](http://localhost:5173/dashboard) e o TraceBot. Para conferir que a IA está ativa, abra [http://localhost:3000/api/agent/health](http://localhost:3000/api/agent/health): `mode` deve ser `ai` (`basic` sem chave, `cooldown` com a cota do Google esgotada) e `retrieval` deve ser `hybrid`. No painel, as respostas da IA não mostram o aviso “Resposta montada direto da base de regras, sem IA.”. Pergunte, por exemplo, **“qual é a capital da Austrália?”** e confira a recusa padrão, sem esse aviso.

Outros comandos: `npm run agent:index:check` confere o índice sem rede (útil no CI); `npm run agent:eval:live` roda a avaliação com o Gemini de verdade e gasta cota. Se a cota gratuita acabar (429), o assistente entra em modo básico até o tempo indicado pelo Google. A camada gratuita pode usar as perguntas para melhorar os produtos do Google: por isso o painel pede para não digitar dados pessoais.

Testes manuais rápidos:

1. Pergunte **“O que é R01 e quando ela é disparada?”**; confira a explicação e a fonte R01.
2. Na mesma conversa, pergunte **“E a aprovação anterior some do histórico?”**; confira se o acompanhamento mantém o contexto de R01.
3. Pergunte **“Me ajuda a escrever um e-mail para minha mãe?”**; confira a recusa e as sugestões.
4. Pergunte **“Qual o status da compra #12?”**; confira a recusa de consulta operacional e o link para **Compras**.
5. Clique em **Reiniciar sessão** e confirme; confira que a conversa foi apagada, que o painel continua aberto e que o número de perguntas restantes não voltou.
6. Pergunte **“e sobre a 12ª regra?”**; confira a recusa padrão, porque a base só tem R01 a R04.

Veja a [matriz de rastreabilidade CA → testes e o roteiro manual completo](../docs/agent-acceptance-traceability.md).

### Modo padrão (com Supabase)

Copie `src/backend/.env.example` para `src/backend/.env`, preencha `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` e rode `npm run dev:backend` no lugar do modo demonstrativo. Sem essa configuração, operações que dependem do banco respondem `503 SUPABASE_UNAVAILABLE`.

> [!WARNING]
> Nunca versione o `.env` nem exponha credenciais no frontend. Não use o prefixo `VITE_` para segredos; isso vale também para a `GEMINI_API_KEY` do TraceBot.

### Roteiro rápido

1. Em `/acesso`, escolha uma identidade e abra o `/dashboard`.
2. **R01:** como Mariana (`USR-002`), crie uma compra; como Rafael (`USR-003`), aprove; volte a Mariana e altere o valor.
3. **R02:** como Joana (`USR-004`), crie uma compra e use **Demonstrar R02**.
4. Em `/alertas`, revise o alerta na cabeça da fila; em `/auditoria?fonte=api`, veja eventos e evidências.
5. Em `/fornecedores`, use **Executar R03 e R04**; em `/politicas-e-padroes`, consulte as regras.

### Scripts disponíveis

| Script                       | O que faz                                                    |
| :--------------------------- | :----------------------------------------------------------- |
| `npm run dev:frontend`       | Inicia o Vite (o `npm run dev` é um atalho para ele).        |
| `npm run dev:backend:demo`   | API demonstrativa em memória, com recarga automática.        |
| `npm run dev:backend`        | API no modo padrão (Supabase), com recarga automática.       |
| `npm run start:backend:demo` | API demonstrativa sem recarga (usada no Render).             |
| `npm run build`              | Build de produção do frontend.                               |
| `npm run preview`            | Serve o build localmente.                                    |
| `npm test`                   | Suítes do backend e do frontend, em sequência.               |
| `npm run test:backend`       | Toda a suíte do backend.                                     |
| `npm run test:frontend`      | Testes do frontend (`src/frontend/test/`).                   |
| `npm run test:alerts-queue`  | Testes da fila FIFO com `console.assert`.                    |
| `npm run test:infra`         | Testes de infraestrutura (configuração e cliente HTTP).      |
| `npm run lint`               | ESLint.                                                      |
| `npm run format:check`       | Verificação do Prettier.                                     |

---

## Estruturas de dados e algoritmos

Duas estruturas foram implementadas **do zero, apenas com funções e objetos, sem `class`**:

| Estrutura                        | Arquivo                                            | Por que                                                                                                     |
| :------------------------------- | :------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| **Fila FIFO** (`front`/`rear`)   | `src/backend/src/features/alerts/alertQueue.js`    | Revisão de alertas em ordem estrita de chegada, com `enqueue` e `dequeue` em O(1). `Array.shift()` seria O(n). |
| **Lista ligada** (`head`/`tail`) | `src/backend/src/features/audit/auditLinkedList.js` | Cadeia append-only de eventos de auditoria, com índice `Map` para busca por ID em O(1) médio.              |

Também são usados `Map` (indexação por ID), `Set` (deduplicação, filtros e nós visitados na DFS), `Array` e `Object`.

### Recursão

- **`toArray()` da lista ligada:** caso base `current === null`; passo recursivo acumula o valor e segue para `next`. Profundidade O(n) na pilha.
- **DFS da R04 (`findRiskPaths`):** cada fornecedor é visitado uma vez graças ao `Set` de explorados, então a recursão termina mesmo com ciclos. Tempo O(V + E) na travessia.

### Complexidade

| Operação                                       | Tempo              |
| :--------------------------------------------- | :----------------- |
| Fila FIFO: `enqueue`, `dequeue`, `peek`, `size` | O(1)               |
| Lista ligada: `append`, `findById`             | O(1) médio         |
| Lista ligada: `toArray` (recursiva)            | O(n)               |
| Filtros de alertas                             | O(n · m)           |
| Ordenação de alertas                           | O(n log n · c)     |
| DFS de fornecedores (travessia)                | O(V + E)           |
| Retriever BM25 do chatbot                      | O(T) por consulta, T = termos indexados |

---

## Testes e validações

As estruturas usam `console.assert` (silenciosos quando passam); serviços, rotas e infraestrutura usam `node:test`.

```bash
npm test                    # backend e frontend, incluindo o Assistente
npm run test:backend        # só o backend
npm run test:frontend       # só o frontend
npm run test:alerts-queue   # fila FIFO
npm run test:infra          # infraestrutura
```

Três arquivos de teste do frontend (`*.browser.test.js`, incluindo o do TraceBot) rodam num navegador real e ficam como `skipped` sem a variável `AUDITTRACE_BROWSER_BIN`. Para rodá-los com o Chrome instalado (PowerShell): `$env:AUDITTRACE_BROWSER_BIN = "C:\Program Files\Google\Chrome\Application\chrome.exe"; npm run test:frontend`.

Antes de enviar alterações:

```bash
npm run lint
npm run format:check
npm run build
```

Para o chatbot, 30 perguntas de avaliação (com fonte e cobertura esperadas, incluindo recusas e tentativas de injeção) rodam contra o adaptador `fake`. A [matriz de rastreabilidade](../docs/agent-acceptance-traceability.md) liga cada critério da spec ao seu teste.

---

## Limitações conhecidas

- **Persistência parcial:** só Auditoria e Evidências usam Supabase no modo padrão; o restante é em memória.
- **Identidade demonstrativa:** sem autenticação nem autorização reais.
- **R03 e R04 consultivas:** não geram alertas nem eventos persistidos.
- **Provedor real de LLM:** o TraceBot usa o adaptador `fake` no modo demonstrativo; a integração com um provedor real ainda não está implementada.
- **Cota semanal em memória:** a contagem das 150 perguntas fica na memória do servidor. Reiniciar a API zera a contagem de todos os navegadores, e apagar o `localStorage` gera um código novo com cota nova; os limites por IP (60 por hora) e do ambiente (500 chamadas ao LLM por dia) continuam valendo.
- **Publicação:** a demonstração online é publicada a partir do repositório original da equipe. O `render.yaml` desta pasta assume o projeto na raiz de um repositório.

## Roadmap

1. Integrar um provedor real de LLM ao TraceBot, após a escolha do provedor e do modelo, e guardar a cota semanal num armazenamento compartilhado ligado a uma conta real.
2. Montar o repository Supabase de Alertas e criar repositories para Compras e Fornecedores.
3. Implementar autenticação real com políticas RLS restritivas.

---

## Equipe

| Integrante                                                               | Responsabilidade                                                                  |
| :----------------------------------------------------------------------- | :-------------------------------------------------------------------------------- |
| [Bruna Brozzi](https://github.com/BrunaStefany) (`@BrunaStefany`)        | Auditoria e rastreabilidade: lista ligada, eventos, evidências e timeline; banco de dados. **Chatbot TraceBot.** |
| [Huann Almeida](https://github.com/huannvictor) (`@huannvictor`)         | Central de alertas: fila FIFO, severidade, revisão e filtros. **Chatbot TraceBot.** |
| [Eliana](https://github.com/Eliana100) (`@Eliana100`)                    | Fornecedores, GRC e riscos: avaliações, dependências, DFS e R03/R04; Políticas.   |
| [Julia Neves](https://github.com/junevz) (`@junevz`)                     | Compras e governança: aprovação, atores simulados e R01/R02.                      |
| [Victória Maciel](https://github.com/victorialm-dev) (`@victorialm-dev`) | Arquitetura, UI/UX e integração: Design System, App Shell e Dashboard.            |

O AuditTrace foi desenvolvido pela equipe de cinco pessoas no Projeto Integrador. O Assistente de regras (TraceBot), da especificação ao código e aos testes, é a entrega da dupla Bruna e Huann na disciplina Especificar e Construir com IA (veja [O que foi feito no laboratório](#o-que-foi-feito-no-laboratório)).

## Uso responsável de IA

A IA foi usada como apoio na ideação, documentação, banco de dados, interface e testes, com revisão humana de toda sugestão antes de ser incorporada. A equipe continua responsável pela correção, segurança e autoria do que é entregue.

---

<div align="center">

<img src="src/frontend/src/assets/trace/acenando-feliz.svg" alt="Trace, a coruja mascote do AuditTrace, acenando" width="110">

**AuditTrace** · _Governança em cada decisão._

</div>
