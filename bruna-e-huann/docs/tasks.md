# Tarefas: prints das telas do Assistente de regras

| Campo | Valor |
| :--- | :--- |
| Data | 16/12/2026 |
| Autores | Bruna e Huann |
| Origem | [spec.md](./spec.md) · [plan.md](./plan.md) · [constitution.md](./constitution.md) |

Cada tarefa cabe numa revisão de 5 minutos e deixa o branch verde.

**Convenções**
- **Caminhos:**
  - `capturas/` = `bruna-e-huann/docs/prototipo/script/capturas/`
  - `docs/` = `bruna-e-huann/docs/`
  - `auditTrace/` = `bruna-e-huann/auditTrace/`
- **Testes:** `node:test` e `node:assert`. "Falha antes" é o resultado esperado quando o teste roda sem a implementação. A falha precisa vir do que ainda não existe, e não de um erro no próprio teste.
- **Commits:** Conventional Commits em português, citando a tarefa (Artigo 6.3). Push direto em `aluno/bruna-e-huann`, com `git pull --rebase` antes.
- **Dono:** só o dono edita os arquivos da tarefa. Se precisar mexer em arquivo da outra pessoa, peça antes.

## Visão geral

| Trilha Capturas (Huann) | Trilha Documentação (Bruna) |
| :--- | :--- |
| C1 Ler a lista de prints da spec | D1 Conferir o passo a passo local |
| C2 Tamanho do PNG e checagem da saída | D2 Problemas comuns reais |
| C3 Respostas simuladas validadas | D3 Rodar num clone limpo |
| C4 Simulação da API | D4 Índice dos prints |
| C5 Playwright e comandos | D5 Links nas pranchetas |
| C6 Sessão do navegador | D7 Registro do teste de clique |
| C7 Estados 1 a 4 | D8 Links no README do AuditTrace |
| C8 Estados 5 e 6 | D6 Diferenças da tela real (espera o C12) |
| C9 Estados 7 e 10 | |
| C10 Estados 8, 9 e 11 | |
| C11 Alternativa B e PNG da A | |
| C12 Gerar e versionar os prints | |
| **I1 Integração e revisão cruzada (as duas pessoas)** | |

---

## Trilha Capturas (Huann)

### C1. Ler a lista de prints da spec

- **CA:** CA1.1
- **Arquivos:**
  - `capturas/lib/specContract.mjs`
  - `capturas/test/specContract.test.js`
- **Teste que falha antes:** `readScreenList(specPath)` devolve um array com os 13 nomes da tabela "Lista de prints" da spec, na ordem, de `01-vazio.png` a `B-trecho-expansivel.png`. Falha com `ERR_MODULE_NOT_FOUND` para `lib/specContract.mjs`.
- **Como verificar:**
  - `node --test docs/prototipo/script/capturas/test/` passa.
  - Ao renomear um arquivo na tabela da spec, sem salvar a mudança, o teste falha.
- **Commit:** `feat(capturas): lê a lista de prints da spec (C1)`

### C2. Tamanho do PNG e checagem da saída

- **CA:** CA1.1, CA1.2
- **Arquivos:**
  - `capturas/lib/screens.mjs`
  - `capturas/test/screens.test.js`
- **Teste que falha antes:**
  - `readPngSize(buffer)` devolve `{ width: 1440, height: 900 }` para um PNG gerado no próprio teste.
  - `assertOutput(dir, list)` lança erro com "faltando: 09-limite-30.png" numa pasta temporária com os outros 12 PNGs.
  - `assertOutput` lança erro com "tamanho errado: 01-vazio.png (800×600)" quando o tamanho não bate.

  Antes da implementação, falha porque o módulo não existe.
- **Como verificar:** os três casos passam, e a pasta temporária é apagada ao final.
- **Commit:** `feat(capturas): confere nomes e tamanho dos prints (C2)`

### C3. Respostas simuladas validadas

- **CA:** CA2.2 (e INV-10)
- **Arquivos:**
  - `capturas/lib/responseShape.mjs`
  - `capturas/fixtures/`, com estas respostas: `r01.json`, `followUpR01.json`, `refusalTopic.json`, `refusalOperational.json`, `missingNorm.json`, `partialR02.json`, `r02TwoSources.json`, `limitReached.json`
  - `capturas/test/fixtures.test.js`
- **Teste que falha antes:**
  - Cada JSON de `fixtures/` passa por `isAgentResponse()`, escrito a partir do JSDoc de `auditTrace/src/frontend/src/features/agent/contracts.js`, dentro do envelope `{ data }`.
  - Um caso com `coverage: "talvez"` é rejeitado.
  - Nenhuma fixture contém `key`, `token` ou `secret`.

  Antes da implementação, falha porque o módulo e a pasta não existem.
- **Como verificar:** o teste passa, e cada fixture usa só as regras R01 a R04 e dados fictícios.
- **Commit:** `test(capturas): respostas simuladas validadas pelo contrato (C3)`

### C4. Simulação da API

- **CA:** CA1.4
- **Arquivos:**
  - `capturas/lib/mockApi.mjs`
  - `capturas/test/mockApi.test.js`
- **Teste que falha antes:** a função pura `resolveMockResponse(scenario, request)` devolve:
  - a fixture `r01` para a pergunta sobre a R01;
  - `{ status: 500 }` no cenário `error`;
  - `{ hold: true }` nos cenários `timeout` e `coldStart`;
  - `{ status: 404 }` para uma rota desconhecida.

  Antes da implementação, falha porque o módulo não existe.
- **Como verificar:** o teste passa, e o `mockApi.mjs` não importa o Playwright no topo do arquivo.
- **Commit:** `feat(capturas): simula as rotas da API do agente (C4)`

### C5. Playwright e comandos

- **CA:** prepara CA1.1 a CA1.4
- **Arquivos:**
  - `auditTrace/src/frontend/package.json` (devDependency `playwright`)
  - `auditTrace/package.json` (scripts `capture:agent` e `test:prototipo`)
  - `auditTrace/package-lock.json`
  - `capturas/captureAgentScreens.mjs` (esqueleto)
- **Teste que falha antes:** `npm run capture:agent` (na pasta `auditTrace/`) dá "Missing script".
- **Como verificar:**
  - `npx playwright install chromium` termina sem erro.
  - Com o Vite parado, `npm run capture:agent` sai com código diferente de 0 e a mensagem "Inicie o frontend com npm run dev:frontend".
  - Com o Vite rodando, sai com código 0.
  - `npm run test:prototipo` roda os testes do C1 ao C4.
  - `npm audit` não mostra vulnerabilidade alta nem crítica.
- **Commit:** `chore(capturas): adiciona playwright e comandos de captura (C5)`

### C6. Sessão do navegador

- **CA:** CA1.1, CA1.3
- **Arquivos:**
  - `capturas/lib/session.mjs`
  - `capturas/test/session.test.js`
  - `capturas/captureAgentScreens.mjs`
- **Teste que falha antes:** `contextOptions()` devolve viewport 1440 × 900, `deviceScaleFactor: 1`, `locale: 'pt-BR'`, `timezoneId: 'America/Sao_Paulo'` e `reducedMotion: 'reduce'`. Falha porque o módulo não existe.
- **Como verificar:**
  - O teste passa.
  - O script gera um PNG de rascunho de `/agent` com "Rafael Almeida" no cabeçalho.
  - `readPngSize` desse PNG devolve 1440 × 900.
  - O rascunho não é versionado.
- **Commit:** `feat(capturas): sessão do navegador com identidade e tela fixas (C6)`

### C7. Estados 1 a 4: fluxo principal

- **CA:** CA2.1
- **Arquivos:** `capturas/states/mainFlow.mjs`, `capturas/captureAgentScreens.mjs`
- **Teste que falha antes:** `npm run capture:agent -- --only 01,02,03,04` sai com "estado desconhecido: 01".
- **Como verificar:** os 4 PNGs são gerados, e cada um bate com a sua prancheta:
  - `02-carregando`: skeleton e "Pode levar até 60 s";
  - `03-resposta-r01`: fonte R01 aberta e "29 de 30 perguntas restantes";
  - `04-acompanhamento`: "28 de 30".
- **Commit:** `feat(capturas): prints do fluxo principal (C7)`

### C8. Estados 5 e 6: erro e timeout

- **CA:** CA1.4, CA2.1
- **Arquivos:** `capturas/states/failures.mjs`
- **Teste que falha antes:** `--only 05,06` sai com "estado desconhecido: 05".
- **Como verificar:**
  - O `05-erro` mostra "Não foi possível gerar a resposta" e **Tentar novamente**.
  - O `06-timeout` mostra "Sem resposta em 60 segundos" e é gerado em menos de 10 s.
  - Se o `page.clock` não disparar o timeout, aplicar a mitigação do plano e registrar isso no commit.
- **Commit:** `feat(capturas): prints de erro e timeout (C8)`

### C9. Estados 7 e 10: recusas e resposta parcial

- **CA:** CA2.1
- **Arquivos:** `capturas/states/outOfScope.mjs`
- **Teste que falha antes:** `--only 07,10` sai com "estado desconhecido: 07".
- **Como verificar:**
  - O `07` mostra as duas recusas e o link para Compras.
  - O `10` mostra "Esse conteúdo não está na base de regras" e o aviso âmbar "Parte da pergunta está fora da base" com a fonte R02.
- **Commit:** `feat(capturas): prints de recusa e resposta parcial (C9)`

### C10. Estados 8, 9 e 11: limites e cold start

- **CA:** CA1.4, CA2.1
- **Arquivos:** `capturas/states/limits.mjs`
- **Teste que falha antes:** `--only 08,09,11` sai com "estado desconhecido: 08".
- **Como verificar:**
  - O `08` mostra a borda vermelha e "0 caracteres restantes".
  - O `09` mostra três conversas no painel, a faixa "Você usou as 30 perguntas desta sessão" e o campo desabilitado.
  - O `11` mostra "Preparando o assistente" e o campo bloqueado.
  - Nenhum desses estados precisa da API rodando.
- **Commit:** `feat(capturas): prints de limites e cold start (C10)`

### C11. Alternativa B e PNG da A

- **CA:** CA1.5, CA2.1
- **Arquivos:**
  - `capturas/states/citation.mjs`
  - `capturas/telas/A-fonte-rodape.png` (exportado à mão do Claude Design)
- **Teste que falha antes:**
  - `--only B` sai com "estado desconhecido: B".
  - `--check-only` acusa "faltando: A-fonte-rodape.png".
- **Como verificar:**
  - O `B` mostra duas fontes, com a R02 aberta e "Trecho da base de regras".
  - O `A` existe e mede 1440 × 900.
- **Commit:** `feat(capturas): alternativa B e prancheta da alternativa A (C11)`

### C12. Gerar e versionar os prints

- **CA:** CA1.1, CA1.2, CA1.3
- **Arquivos:** `capturas/telas/*.png` (os 13)
- **Teste que falha antes:** `npm run capture:agent -- --check-only` falha, listando os 12 prints automatizados que faltam.
- **Como verificar:**
  - `npm run capture:agent` gera tudo, e `--check-only` passa.
  - Rodando de novo, `git status` não mostra mudança nos PNGs (CA1.3).
  - A pasta soma menos de 5 MB.
  - **Avisar a Bruna** que os prints existem, para ela começar o D6.
- **Commit:** `docs(capturas): adiciona os 13 prints do assistente de regras (C12)`

---

## Trilha Documentação (Bruna)

### D1. Conferir o passo a passo local

- **CA:** CA5.3
- **Arquivos:**
  - `docs/test/specRunGuide.test.js`
  - `docs/spec.md` (só se o teste encontrar uma divergência)
- **Teste que falha antes:** lê a seção "Como rodar localmente" e confere contra o projeto:
  - a versão do Node é a do `auditTrace/.nvmrc`;
  - cada `npm run <script>` existe em `auditTrace/package.json`;
  - a porta 3000 é o padrão em `src/backend/src/server.js`;
  - a porta 5173 continua sendo o padrão do Vite (sem `port` em `vite.config.js`);
  - as rotas `/acesso` e `/agent` existem em `App.jsx`.

  A falha antes vem de `docs/test/` ainda não existir. Se tudo passar na primeira execução, registre isso no commit.
- **Como verificar:** `node --test "docs/test/*.test.js"` (da pasta `bruna-e-huann/`) passa.
- **Commit:** `test(docs): confere o passo a passo local contra o projeto (D1)`

### D2. Problemas comuns reais

- **CA:** CA5.4
- **Arquivos:**
  - `docs/test/specRunGuide.test.js`
  - `docs/spec.md`
- **Teste que falha antes:** um caso novo exige que cada linha da tabela "Problemas comuns" cite um comando, uma porta ou uma pasta que exista no projeto. Para ver o teste falhar, acrescente temporariamente à spec a linha falsa antiga ("`/agent` volta para a página inicial").
- **Como verificar:** com a linha falsa, o teste falha; sem ela, passa. A linha falsa não entra no commit.
- **Commit:** `test(docs): problemas comuns só com sintomas reais (D2)`

### D3. Rodar num clone limpo

- **CA:** CA5.1, CA5.2
- **Arquivos:** `docs/spec.md` (linha "Conferido em … por …, tempo: … min")
- **Teste que falha antes:** manual. Antes, a spec não tem o registro da conferência.
- **Como verificar:**
  - Num `git clone` novo, seguir os passos 1 a 7 sem pular nenhum e cronometrar.
  - O tempo tem que ficar abaixo de 10 minutos, sem pedir nenhuma credencial.
  - Registrar na spec a data, quem fez e o tempo.
- **Commit:** `docs: registra conferência do passo a passo local (D3)`

### D4. Índice dos prints

- **CA:** CA3.1
- **Arquivos:**
  - `capturas/telas/README.md`
  - `docs/test/screensIndex.test.js`
- **Teste que falha antes:** lê a lista de prints da spec, com uma função própria em `docs/test/`, e exige no README:
  - um link `./<arquivo>.png` para cada nome, na mesma ordem;
  - uma descrição de uma linha para cada print;
  - um link para `../../../especificacao-interface-agent.md`.

  Falha porque o README não existe.
- **Como verificar:** o teste passa. Os links podem apontar para PNGs que ainda não existem até o C12.
- **Commit:** `docs: índice dos prints das telas do agente (D4)`

### D5. Links nas pranchetas

- **CA:** CA3.2, CA3.4
- **Arquivos:**
  - `docs/prototipo/especificacao-interface-agent.md`
  - `docs/test/interfaceLinks.test.js`
- **Teste que falha antes:** exige na especificação de interface:
  - os 13 links `script/capturas/telas/<arquivo>.png`;
  - um link para `script/capturas/telas/README.md`;
  - o texto "referência secundária" na mesma linha do link do claude.ai.

  Falha porque os links ainda não estão lá.
- **Como verificar:** o teste passa, e cada link está na linha da prancheta certa.
- **Commit:** `docs: liga cada prancheta ao print da tela real (D5)`

### D7. Registro do teste de clique

- **CA:** CA4.1 a CA4.4
- **Arquivos:**
  - `docs/prototipo/especificacao-interface-agent.md`
  - `docs/test/clickTest.test.js`
- **Teste que falha antes:** exige a seção `## Teste de clique` com os termos "regra 5", "R04", "CA3.4" e "Pendente". Falha porque a seção não existe.
- **Como verificar:**
  - O teste passa.
  - A seção traz quem testou e quando (pergunta em aberto da spec), a tarefa pedida, que o fluxo foi concluído sem travar e o caso da "regra 5" marcado como pendente, com o que a dupla vai mudar.
- **Commit:** `docs: registra o teste de clique do assistente (D7)`

### D8. Links no README do AuditTrace

- **CA:** CA3.5
- **Arquivos:**
  - `auditTrace/README.md`
  - `docs/test/readmeLinks.test.js`
- **Teste que falha antes:** exige, na seção do Assistente de regras, links para `../docs/prototipo/script/capturas/telas/README.md` e para `../docs/spec.md#como-rodar-localmente`. Falha porque os links não existem.
- **Como verificar:** o teste passa, e os links abrem no GitHub depois do push.
- **Commit:** `docs: README aponta para os prints e o passo a passo (D8)`

### D6. Diferenças da tela real (depois do C12)

- **CA:** CA3.3
- **Arquivos:** `docs/prototipo/especificacao-interface-agent.md`
- **Teste que falha antes:** manual. Antes, a especificação não diz se a tela real difere das pranchetas.
- **Como verificar:**
  - Comparar cada print com a prancheta e, para cada diferença, anotar o que muda e por quê.
  - Se não houver nenhuma diferença, escrever isso na especificação.
- **Commit:** `docs: anota diferenças entre pranchetas e tela real (D6)`

---

## I1. Integração e revisão cruzada (Huann e Bruna)

- **CA:** todos
- **Arquivos:** nenhum novo. Se um passo abaixo falhar, a correção é commitada pelo dono do arquivo, com o número da tarefa de origem.
- **Teste que falha antes:** não se aplica. Esta tarefa só roda a verificação final.
- **Como verificar:**
  1. `npm run capture:agent -- --check-only` passa.
  2. `npm run test:prototipo` passa.
  3. `npm run lint` e `npm run format:check` passam. Se o ESLint não alcançar `docs/`, isso fica anotado como pendência.
  4. Huann confere os CA3.x a CA5.x, e Bruna confere os CA1.x e CA2.x, pela tabela de rastreabilidade da spec.
  5. Depois do push, o índice e a especificação de interface mostram todas as imagens no GitHub.
- **Commit:** só se houver ajuste, por exemplo `docs: ajustes da revisão cruzada (I1)`.
