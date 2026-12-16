# Constituição do Projeto AuditTrace

| Campo | Valor |
| :--- | :--- |
| Versão | 1.0.0 |
| Ratificada em | 15/12/2026 |
| Responsáveis | Bruna e Huann |
| Escopo | Todo o código, todos os documentos e todas as specs de `bruna-e-huann/auditTrace/` e `bruna-e-huann/docs/` |

Este documento é a fonte única da verdade para specs, decisões de arquitetura, revisões de código e geração de código por pessoas ou agentes de IA. Em caso de conflito, esta Constituição prevalece sobre PRD, design doc, spec, plano, tarefas, README e comentários de código. Ela só muda por emenda formal (Artigo 6.4).

## Convenções de leitura

As palavras abaixo seguem a RFC 2119:

- **DEVE** / **NÃO DEVE**: obrigação absoluta. Uma violação bloqueia a revisão.
- **DEVERIA** / **NÃO DEVERIA**: obrigação com exceção possível, que precisa estar justificada por escrito na spec ou no commit.
- **PREFERENCIALMENTE**: escolha padrão. Desviar dela não exige justificativa formal.
- **PODE**: é permitido, mas não é obrigatório.

Itens marcados com `[SUPOSIÇÃO - VALIDAR]` são decisões inferidas que a dupla ainda precisa confirmar. Enquanto não forem confirmados, valem como regra.

---

## Artigo 1: Visão, escopo e invariantes do negócio

### 1.1 Propósito central

O AuditTrace é uma camada didática de apoio à decisão em governança, riscos e conformidade (GRC) para compras corporativas B2B. Ele aplica regras determinísticas de aprovação e de avaliação de fornecedores, organiza os alertas numa fila de revisão e mantém uma trilha de auditoria imutável. Um assistente de IA somente leitura explica essas regras. O sistema existe para mostrar, com dados fictícios, como controles inspirados na ISO/IEC 27001:2022 podem ser rastreáveis do gatilho até a evidência.

### 1.2 Usuários

- Analistas de compras, de GRC e de segurança da informação, além de revisores, representados pelas identidades demonstrativas `USR-001` a `USR-004`.
- Professores e revisores da disciplina, que avaliam o projeto pelo GitHub e pela demonstração online. `[SUPOSIÇÃO - VALIDAR]`

### 1.3 Não objetivos (anti-escopo)

O AuditTrace **NÃO DEVE**:

1. Ser um ERP nem processar pagamentos, notas fiscais, estoque ou contratos.
2. Emitir certificação ou declarar conformidade oficial com qualquer norma.
3. Ter autenticação ou autorização reais. A identidade é simulada (`actorId`). Introduzir autenticação real exige uma emenda MAJOR.
4. Armazenar dados pessoais reais ou dados de empresas reais.
5. Ter um motor centralizado ou configurável de políticas. Cada regra vive na feature responsável por ela.
6. Deixar um LLM tomar, alterar ou sugerir decisões de conformidade, como aprovar, rejeitar, revisar alertas ou classificar fornecedores.
7. Persistir conversas do Assistente de regras no servidor, nem mantê-las entre sessões.
8. Ter interface em outro idioma além do português do Brasil.
9. Ter um layout móvel dedicado. A interface é desenhada para desktop. `[SUPOSIÇÃO - VALIDAR]`

### 1.4 Invariantes de domínio

Nenhuma spec, plano ou código **PODE** violar estas regras. Cada invariante **DEVE** ter ao menos um teste automatizado que falhe se ela for quebrada.

| ID | Invariante |
| :--- | :--- |
| **INV-01** | **R01 (revalidação):** uma aprovação vale apenas para o valor aprovado. Se o valor de uma compra aprovada mudar, a aprovação vigente **DEVE** ser invalidada, a compra **DEVE** voltar a pendente e o histórico da aprovação invalidada **DEVE** ser mantido. |
| **INV-02** | **R02 (segregação de funções):** quem solicita uma compra **NÃO DEVE** aprová-la. A tentativa **DEVE** ser bloqueada com HTTP `409` (`SELF_APPROVAL_FORBIDDEN`), e a compra **DEVE** continuar pendente. |
| **INV-03** | Todo disparo de R01 ou R02 **DEVE** gerar um alerta e um evento de auditoria na mesma operação. Não pode existir disparo sem os dois registros. |
| **INV-04** | A trilha de auditoria é **append-only**. Um evento **NÃO DEVE** ser alterado nem apagado; uma correção **DEVE** gerar um evento novo. No Supabase isso é garantido por trigger (`audit_events is append-only`); no modo demonstrativo, pela interface do repositório, que não expõe atualização nem exclusão. |
| **INV-05** | R03 e R04 são **consultivas**: **NÃO DEVEM** bloquear operações nem gerar alertas persistidos. |
| **INV-06** | A fila de alertas é **FIFO**. Filtros e ordenação na interface são apenas visuais e **NÃO DEVEM** mudar a ordem de revisão. |
| **INV-07** | Toda regra de controle (R01 a R04) **DEVE** ser determinística: as mesmas entradas produzem o mesmo resultado, sem aleatoriedade, sem relógio implícito (a data é injetada) e sem LLM. |
| **INV-08** | O Assistente de regras é **somente leitura por construção**. O módulo `agent` **NÃO DEVE** importar cliente de banco, repositórios ou serviços de outra feature, e o LLM **NÃO DEVE** receber tools nem function calling. |
| **INV-09** | Toda resposta do Assistente com conteúdo **DEVE** citar ao menos uma fonte validada no servidor contra os trechos realmente enviados ao modelo. Uma resposta sem fonte válida **DEVE** virar a recusa padrão. O Assistente **NÃO DEVE** responder com conhecimento geral do modelo. |
| **INV-10** | Todos os dados (seed, demonstração, fixtures e base de conhecimento) **DEVEM** ser fictícios. |

---

## Artigo 2: Princípios arquiteturais e de design

### 2.1 Princípios

| # | Princípio | Regra verificável | Trade-off aceito |
| :--- | :--- | :--- | :--- |
| **P1** | **Determinismo e explicabilidade acima de sofisticação.** | Regras de domínio são funções puras ou serviços com dependências injetadas, testadas sem rede. A IA só explica regras, nunca as executa. | Menos "inteligência" (nada de ML para detectar fraude) em troca de decisões auditáveis e reproduzíveis. |
| **P2** | **Segurança por construção, não por instrução.** | Quando houver escolha, remover a capacidade é melhor que negar a permissão, e negar a permissão é melhor que instruir no prompt. Uma garantia que só existe no prompt **NÃO DEVE** ser contada como controle de segurança. | Menos flexibilidade, por exemplo nada de "agente que consulta compras", em troca de uma superfície de ataque mínima. |
| **P3** | **Isolamento por feature.** | Uma feature só é consumida pelo `index.js` dela. Imports entre features de negócio **NÃO DEVEM** existir; a composição acontece em `app.js` (backend) e nas rotas e layouts de `app/` (frontend). | Alguma duplicação entre features em troca de poder mudar ou remover uma sem quebrar as outras. |
| **P4** | **Executável sem infraestrutura.** | Toda feature **DEVE** funcionar no modo `--demo`: em memória, offline e sem chaves. Integrações externas (Supabase, LLM) ficam atrás de uma porta com implementação em memória ou `fake`. | Duas implementações por porta (memória e real) em troca de demonstração e CI sem custo nem segredos. |
| **P5** | **Custo e operação mínimos.** | Nenhuma spec **PODE** exigir infraestrutura paga ou um serviço novo sem emenda. Estado efêmero (cotas, cache, fila do demo) PODE viver em memória e zerar quando o processo reiniciar. | Perder estado no restart e aceitar cold start de até cerca de 75 s no Render em troca de custo zero. |
| **P6** | **Um único caminho de dados: React → Express → dados.** | O frontend **NÃO DEVE** acessar Supabase, LLM ou qualquer serviço de dados diretamente. Toda leitura e escrita passa pela API. | Mais código no backend em troca de um ponto único para validar, autorizar e registrar. |

### 2.2 Padrões adotados

- **Monólito modular feature-based** num monorepo com npm Workspaces (`src/frontend`, `src/backend`).
- **Composição explícita (composition root):** `app.js` monta as features e escolhe as implementações conforme o modo. As features expõem fábricas `createX(...)` e recebem as dependências por parâmetro; **NÃO DEVEM** instanciar singletons de infraestrutura por conta própria.
- **Portas e adaptadores** nos pontos de I/O: repositórios (memória ou Supabase) e o adaptador de LLM (`generate({ system, messages, signal })`).
- **Camadas dentro de cada feature do backend:** rotas → controller → service → repository. As regras de domínio ficam no service ou em módulos puros, nunca em rotas ou controllers.
- **Contrato HTTP único:** sucesso como `{ data }`; erro como `{ error: { code, message, details? } }`, com `code` em `UPPER_SNAKE_CASE` registrado em `shared/http/apiResponses.js`.
- **Estado do frontend:** Zustand. Estado de sessão sensível ao usuário (como as conversas do Assistente) **DEVE** usar `sessionStorage` e ser limpo quando a identidade muda.

---

## Artigo 3: Stack tecnológica e dependências

### 3.1 Tecnologias aprovadas

| Camada | Tecnologia | Papel |
| :--- | :--- | :--- |
| Runtime | Node.js `24.19.0` (`.nvmrc`), npm `>= 11` | Execução, workspaces e test runner nativo |
| Frontend | React 19, Vite 8, React Router 8 | Interface e roteamento |
| Estilo e UI | Tailwind CSS 4, Radix UI, `class-variance-authority`, `lucide-react` | Design system em `shared/components/ui` |
| Estado | Zustand 5 | Stores globais e de feature |
| Conteúdo | `react-markdown` (sem `rehype-raw`) | Renderização segura de respostas do Assistente |
| Backend | Express 5 (ES Modules) | API HTTP |
| Dados | Supabase (PostgreSQL) via `@supabase/supabase-js` | Persistência de Auditoria e Evidências |
| IA | Adaptador próprio; provedor escolhido por `LLM_PROVIDER` (`fake` por padrão) | Geração de texto do Assistente |
| Testes | `node:test` + `node:assert` | Unitários, de API e de integração |
| Qualidade | ESLint 10 (flat config), Prettier 3 | Lint e formatação |
| Deploy | Render (API, plano free, modo demo); GitHub Pages (frontend) | Demonstração pública |

### 3.2 Política de novas dependências

Uma nova dependência de runtime (`dependencies`) ou um novo serviço externo **DEVE** cumprir **todos** os critérios abaixo, registrados na spec ou no design doc da feature:

1. **Necessidade:** o problema não se resolve em até cerca de 100 linhas de código próprio nem com a biblioteca padrão do Node ou com uma dependência já aprovada. `[SUPOSIÇÃO - VALIDAR]`
2. **Alternativas:** ao menos uma alternativa foi comparada, incluindo "não adicionar nada".
3. **Saúde:** licença permissiva (MIT, Apache-2.0, BSD ou ISC), release nos últimos 12 meses e nenhuma vulnerabilidade alta ou crítica aberta em `npm audit`.
4. **Peso:** no frontend, o impacto no bundle de produção **DEVE** ser medido. Um acréscimo acima de 30 kB gzip exige justificativa. `[SUPOSIÇÃO - VALIDAR]`
5. **Modo demo:** a dependência **NÃO DEVE** quebrar o princípio P4. Um serviço externo **DEVE** ter um adaptador `fake` ou em memória.
6. **Custo:** um serviço externo pago, ou com cobrança por uso, **DEVE** ter limite de gasto configurado e um teto aplicado no código (como `AGENT_GLOBAL_DAILY_LIMIT`).

Dependências de desenvolvimento (`devDependencies`) **DEVERIAM** cumprir os critérios 1 a 3. Versões **DEVEM** ficar fixadas pelo `package-lock.json`, que **DEVE** ser versionado. Adicionar um framework, ORM ou state manager concorrente de um já aprovado (por exemplo Redux, Prisma ou Next.js) exige emenda.

---

## Artigo 4: Padrões de código, qualidade e testes

### 4.1 Idioma e nomenclatura

- **Código e banco em inglês:** identificadores, nomes de arquivo, tabelas, colunas e códigos de erro.
- **Texto de interface em português do Brasil.** Documentos (PRD, design, spec, plano, tarefas) também.
- **Mensagens de commit** seguem Conventional Commits (`feat:`, `fix:`, `docs:`, `refac:`, `test:`), com a descrição em português.

| Item | Convenção | Exemplo |
| :--- | :--- | :--- |
| Componente React | `PascalCase.jsx` | `AgentMessage.jsx` |
| Módulo JS | `camelCase.js` | `responseValidator.js` |
| Teste | `<módulo>.test.js`; teste que precisa de navegador: `<módulo>.browser.test.js` | `limiter.test.js` |
| Fábrica | `create<Coisa>` | `createAgentRoutes` |
| Tabela e coluna | `snake_case` | `audit_events.created_at` |
| Migração | `AAAAMMDDHHMMSS_<descricao_snake>.sql` | `20261203140100_normalize_data_harden_rls_and_checks.sql` |
| Código de erro | `UPPER_SNAKE_CASE` | `SELF_APPROVAL_FORBIDDEN` |
| Variável de ambiente | `UPPER_SNAKE_CASE`; só as públicas usam o prefixo `VITE_` | `AGENT_IP_LIMIT_PER_HOUR` |

Os arquivos em `kebab-case` que já existem (como em `suppliers/`) **PODEM** ficar como estão, mas arquivos novos **DEVEM** seguir a tabela acima.

### 4.2 Tipagem

O projeto é JavaScript (ES Modules), sem TypeScript. Em compensação:

- Toda entrada externa (corpo HTTP, query, cabeçalhos, frontmatter da base, resposta do LLM) **DEVE** ser validada no servidor antes do uso, com erro `VALIDATION_ERROR` e `details` indicando o campo.
- Contratos compartilhados entre o frontend e a API **DEVERIAM** ficar num módulo `contracts.js` da feature, com JSDoc dos formatos.
- Migrar para TypeScript exige emenda.

### 4.3 Organização de diretórios

```text
src/backend/src/features/<feature>/
  index.js            # única interface pública
  <feature>Routes.js  # Express Router
  <feature>Controller.js
  <feature>Service.js / módulos puros de regra
  <x>Repository.js    # porta + implementações (memória, Supabase)
  *.test.js           # ao lado do código testado

src/frontend/src/features/<feature>/
  index.js
  pages/  components/  services/  (stores, utils, data quando houver)
```

Código reutilizado por duas ou mais features **DEVE** ir para `shared/`. O `shared/` **NÃO DEVE** importar de `features/`.

### 4.4 Estratégia de testes

Uma spec só está **concluída** quando cumprir todos os itens abaixo:

1. **Rastreabilidade:** cada critério de aceite (CA) da spec está ligado a ao menos um teste automatizado ou, se for só visual, a uma verificação manual registrada, numa tabela de rastreabilidade (modelo: `docs/agent-acceptance-traceability.md`).
2. **Unitários:** toda regra de domínio e todo validador têm teste dos caminhos feliz, de borda e de erro. Os invariantes do Artigo 1.4 afetados pela spec têm teste que falha quando são violados.
3. **API:** toda rota nova ou alterada tem teste via `createApp(...)` cobrindo o sucesso, cada código de erro documentado e o envelope de resposta.
4. **Integração:** fluxos que atravessam features (como compra → alerta → auditoria) têm teste em `systemIntegration.test.js` ou equivalente, no modo demo.
5. **Interface:** estados de tela descritos na spec (vazio, carregando, erro, limite) têm verificação. Por enquanto ela PODE ser manual com prints versionados; testes de navegador automatizados são PREFERENCIAIS. `[SUPOSIÇÃO - VALIDAR]`
6. **Sem rede:** nenhum teste do CI **PODE** chamar o Supabase real ou um provedor real de LLM. Use repositórios em memória e o adaptador `fake`.
7. **Cobertura mínima:** 80% das linhas em `src/backend/src/features/**`, medida com `node --test --experimental-test-coverage`. Linhas de módulos de regra (R01 a R04, limiter, validador e retriever do agent) **DEVEM** ter 100% dos ramos cobertos. `[SUPOSIÇÃO - VALIDAR]`
8. **Verde:** `npm run lint`, `npm run format:check`, `npm run test:backend` e os testes do frontend passam sem erros.

### 4.5 Erros, logs e observabilidade

- Erros esperados **DEVEM** ser criados com `createApiError(code, message, { details })` e tratados pelo `apiErrorHandler`. Rotas **NÃO DEVEM** montar respostas de erro por conta própria.
- Erros inesperados **DEVEM** virar `500 INTERNAL_ERROR` com uma mensagem genérica. Stack trace e mensagens internas **NÃO DEVEM** chegar ao cliente.
- O frontend **DEVE** mostrar todo erro de rede ou de API como um estado visível, com ação de nova tentativa quando fizer sentido. Falhas silenciosas são proibidas.
- Logs do backend **DEVEM** ser estruturados (JSON, uma linha por evento), com `requestId`, rota, status, latência e desfecho. `console.log` solto é permitido apenas em `server.js` e em scripts de desenvolvimento. `[SUPOSIÇÃO - VALIDAR]`
- Logs **NÃO DEVEM** conter texto de perguntas ou respostas do Assistente, chaves, tokens, nem o `sessionId` em claro (só o hash dele).
- Toda integração externa **DEVE** ter um timeout explícito (`AbortController`) e um desfecho de log próprio (por exemplo `timeout` ou `provider_error`).
- Toda feature com dependência externa **DEVERIA** expor um `GET /api/<feature>/health`.

---

## Artigo 5: Segurança, privacidade e dados

### 5.1 Identidade e autorização

- Como não há autenticação real (Artigo 1.3), o `actorId` é **não confiável**. Mesmo assim, toda regra que depende de quem age (R02) **DEVE** ser aplicada no backend. O frontend PODE esconder botões, mas isso nunca é controle.
- Todo limite de uso (tamanho de entrada, cotas, número de itens) **DEVE** ser validado no backend, mesmo que também seja validado no cliente.
- A interface **DEVE** deixar claro que a identidade é demonstrativa.

### 5.2 Segredos

- `SUPABASE_SERVICE_ROLE_KEY`, `LLM_API_KEY` e qualquer outra credencial privilegiada **DEVEM** existir só em variáveis de ambiente do backend (arquivo `.env` local ou ambiente do Render).
- Segredos **NÃO DEVEM** usar o prefixo `VITE_` nem aparecer no bundle, em logs, em respostas da API, em fixtures ou em commits. O arquivo `.env` **DEVE** continuar no `.gitignore`; só o `.env.example`, sem valores, é versionado.
- Se um segredo vazar, ele **DEVE** ser revogado na hora. Apagar o commit não basta.

### 5.3 Superfície de entrada e saída

- O corpo JSON **DEVE** ter tamanho limitado; payloads acima do limite recebem `413 PAYLOAD_TOO_LARGE`.
- O CORS **DEVE** aceitar só as origens listadas em `CORS_ALLOWED_ORIGINS`.
- Conteúdo gerado por LLM ou vindo do usuário **DEVE** ser renderizado como texto ou markdown sanitizado, sem HTML bruto, e com links restritos a uma lista de rotas internas permitidas.
- Qualquer entrada de texto enviada a um LLM **DEVE** ser tratada como possível prompt injection. A mitigação **DEVE** ser estrutural (princípio P2), não só textual.

### 5.4 Privacidade

- O servidor **NÃO DEVE** armazenar perguntas ou respostas do Assistente. O histórico das conversas vive só no `sessionStorage` do navegador.
- O `actorId` e qualquer identificador de pessoa **NÃO DEVEM** ser enviados a provedores de LLM.
- Telas com entrada de texto livre **DEVEM** avisar para não digitar dados pessoais.
- Um provedor de LLM real só **PODE** ser habilitado se o contrato ou os termos dele garantirem que os dados não serão usados para treinamento, com a menor retenção disponível. A escolha **DEVE** ficar registrada no design doc.

### 5.5 Modelagem e migração de dados

- O schema **DEVE** estar em inglês e em `snake_case`, com chaves estrangeiras e `check constraints` para domínios fechados (status, criticidade, risco).
- Toda tabela em `public` **DEVE** ter RLS habilitado e **NÃO DEVE** ter policies para `anon` nem `authenticated`. O acesso é exclusivo do backend via `service_role` (princípio P6).
- Mudanças de schema **DEVEM** ser feitas por migração nova em `database/migrations/`. Uma migração já aplicada **NÃO DEVE** ser editada. O `database/schema.sql` **DEVE** refletir o estado após a última migração no mesmo commit.
- Migrações **DEVEM** ser idempotentes quando possível (`if not exists`) e **NÃO DEVEM** apagar dados de `audit_events` nem de `evidence`.
- Toda entidade nova persistida no Supabase **DEVE** ter um repositório em memória equivalente para o modo demo (princípio P4).

### 5.6 Retenção

| Dado | Retenção |
| :--- | :--- |
| Eventos de auditoria e evidências (Supabase) | Indefinida; append-only (INV-04). `[SUPOSIÇÃO - VALIDAR]` |
| Dados do modo demo | Até o processo reiniciar |
| Conversas do Assistente | Até a aba fechar, a identidade mudar ou a pessoa sair |
| Contadores de cota do Assistente | Em memória; o global zera à meia-noite UTC |
| Logs | O que o plano do Render retiver; nenhum dado pessoal registrado |

---

## Artigo 6: Governança de especificações

### 6.1 Fluxo obrigatório

Nenhuma funcionalidade **PODE** ser codificada antes de ter os artefatos abaixo, em `bruna-e-huann/docs/` (ou numa subpasta por feature):

1. **PRD** (`prd.md`): o quê e por quê, com objetivos, premissas, histórias com CA no formato Dado / Quando / Então, perguntas em aberto e fora de escopo.
2. **Design doc** (`design.md`): o como, com alternativas consideradas e as preocupações transversais do Artigo 5.
3. **Protótipo**, se houver tela nova ou alterada: HTML exportado ou prints versionados no repositório, com estados de tela e o registro do teste de clique. Links privados (como `claude.ai/artifact/...`) **NÃO DEVEM** ser a única cópia.
4. **Spec** (`spec.md`): jornadas, critérios de sucesso verificáveis e o que fica fora do escopo da entrega.
5. **Plano** (`plano.md`): a direção técnica, a ordem de execução, a verificação e os riscos.
6. **Tarefas** (`tarefas.md`): tarefas pequenas, ordenadas, cada uma com critério de pronto e apontando para os CA que atende.

Correções de bug e refatorações sem mudança de comportamento **PODEM** pular os passos 1 a 3, mas **DEVEM** citar no commit o invariante ou CA que protegem.

### 6.2 Critérios de aceite de uma spec

Uma spec só está em conformidade com esta Constituição se contiver:

1. **Identificação:** título, data, autor e link para o PRD e o design doc de origem.
2. **Histórias e CA numerados** (`H<n>`, `CA<n>.<m>`), testáveis e sem termos vagos ("rápido", "intuitivo") que não tenham uma métrica.
3. **Fora do escopo** explícito.
4. **Invariantes afetados:** a lista dos INV do Artigo 1.4 que a spec toca e como cada um continua garantido. Se nenhum for afetado, a spec diz isso.
5. **Comportamento no modo demo** (princípio P4).
6. **Segurança e privacidade:** novas entradas, dados guardados, segredos e superfícies de LLM, se houver.
7. **Contrato da API**, se houver rota nova: método, caminho, corpo, respostas e códigos de erro.
8. **Plano de testes** e a tabela de rastreabilidade CA → teste (Artigo 4.4).
9. **Dependências novas**, justificadas pelos critérios do Artigo 3.2, ou a declaração de que não há nenhuma.
10. **Perguntas em aberto** com responsável. Nenhuma pergunta que mude contrato, dados ou segurança **PODE** continuar em aberto quando a implementação começar.
11. **Checklist de conformidade**: uma linha por artigo (1 a 5), marcada como "conforme" ou "não se aplica", com justificativa quando não se aplicar.

Agentes de IA que geram código **DEVEM** receber esta Constituição e a spec como contexto e **DEVEM** se recusar a implementar o que violar um invariante, apontando o conflito em vez de contorná-lo.

### 6.3 Revisão de código

Todo commit que muda comportamento **DEVE**:

- passar no Artigo 4.4, item 8 (lint, formatação e testes verdes);
- citar a spec ou a tarefa (`T<n>`) que implementa;
- não misturar mudança de comportamento com refatoração ampla.

O trabalho da disciplina é entregue com push direto no branch `aluno/bruna-e-huann`. Pull requests para a `main` **NÃO DEVEM** ser abertos.

### 6.4 Processo de emenda

1. **Proposta:** um commit que altera só o `constitution.md`, com a mensagem `docs(constituição): <resumo>`. O commit descreve a motivação, os artigos afetados e o impacto nas specs e no código existentes.
2. **Classificação** (versionamento semântico do documento):
   - **MAJOR:** remove ou redefine um invariante ou um não objetivo, ou troca um princípio. Exemplos: autenticação real, ou permitir que o LLM escreva dados.
   - **MINOR:** adiciona um artigo, um invariante, um princípio ou uma tecnologia aprovada.
   - **PATCH:** redação, exemplos ou a confirmação de uma `[SUPOSIÇÃO - VALIDAR]` sem mudar o sentido.
3. **Aprovação:** as duas pessoas da dupla aprovam e registram a aprovação no histórico abaixo. Emendas MAJOR **DEVEM** também ser comunicadas ao professor da disciplina. `[SUPOSIÇÃO - VALIDAR]`
4. **Adequação:** se a emenda tornar specs ou código não conformes, ela **DEVE** listar as tarefas de adequação. Até essas tarefas terminarem, a versão anterior vale para o que já existe, e a nova versão vale para o que começar depois da emenda.

### 6.5 Histórico de versões

| Versão | Data | Tipo | Mudança | Aprovado por |
| :--- | :--- | :--- | :--- | :--- |
| 1.0.0 | 15/12/2026 | Ratificação | Versão inicial | Pendente: Bruna e Huann |
