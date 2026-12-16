# Plano de Execução Atômico (Tasks): Prints das telas do Assistente — Huann

**Baseado em:** `spec.md`, `plan.md` e `tasks.md`
**Responsável:** Huann
**Protocolo obrigatório:** TDD estrito (`Red -> Green -> Diff -> Commit`). Não avançar para a próxima tarefa enquanto a suíte atual não estiver verde e o `git diff` auditado.

> **Notas sobre as fontes**
>
> - O `prompt-tasks.md` cita `plano.md` e `tarefas.md`. Os arquivos atuais se chamam `plan.md` e `tasks.md`, e foram eles que serviram de fonte.
> - No Node 24.19.0, `node --test <pasta>/` falha, porque trata a pasta como se fosse um arquivo de teste. Por isso, todos os comandos abaixo usam glob entre aspas, por exemplo `node --test "docs/prototipo/script/capturas/test/*.test.js"`. Um glob que não encontra nenhum arquivo é ignorado sem erro.

Caminhos a partir de `bruna-e-huann/`. Abreviação: `capturas/` = `docs/prototipo/script/capturas/`.

---

### Fase 1: Funções puras

- [ ] **C1 — Ler a lista de prints da spec**
  - **CA:** CA1.1
  - **Arquivos:**
    - `docs/prototipo/script/capturas/lib/specContract.mjs`
    - `docs/prototipo/script/capturas/test/specContract.test.js`
  - **Ação:**
    - `readScreenList(specPath)` lê a tabela abaixo de `## Lista de prints` em `docs/spec.md` e devolve os 13 nomes de arquivo da coluna "Arquivo", sem as crases e na ordem da tabela.
    - Teste 1: com a spec real, o resultado tem tamanho 13, o primeiro é `01-vazio.png` e o último é `B-trecho-expansivel.png`.
    - Teste 2: com uma spec temporária em que `05-erro.png` vira `05-falha.png`, o resultado contém `05-falha.png`.
  - **Critério Red:** `node --test "docs/prototipo/script/capturas/test/*.test.js"` falha com `ERR_MODULE_NOT_FOUND` para `lib/specContract.mjs`.
  - **Critério Green:** ler o arquivo, localizar a seção, filtrar as linhas da tabela que começam com `|` e extrair a segunda coluna. Se a seção não existir, lançar o erro "seção Lista de prints não encontrada".
  - **Diff:** os dois arquivos acima.
  - **Verificação:** `node --test "docs/prototipo/script/capturas/test/*.test.js"`
  - **Commit:** `feat(capturas): lê a lista de prints da spec (C1)`

- [ ] **C2 — Conferir nomes e tamanho dos prints**
  - **CA:** CA1.1, CA1.2
  - **Arquivos:**
    - `docs/prototipo/script/capturas/lib/screens.mjs`
    - `docs/prototipo/script/capturas/test/screens.test.js`
  - **Ação:**
    - `readPngSize(buffer)` devolve `{ width: 1440, height: 900 }` para um PNG válido montado no próprio teste (assinatura, IHDR, IDAT com `zlib.deflateSync` e IEND, com `zlib.crc32`).
    - Para um buffer que não é PNG, lança "não é um PNG".
    - `assertOutput(dir, list)`, numa pasta temporária com 12 dos 13 PNGs, lança um erro que contém "faltando: 09-limite-30.png".
    - Com `01-vazio.png` de 800×600, o erro contém "tamanho errado: 01-vazio.png (800×600)".
    - Com um `extra.png` fora da lista, o erro contém "sobrando: extra.png".
    - Um `README.md` na pasta é ignorado, porque o índice da Bruna fica em `telas/`.
    - Com os 13 PNGs corretos, a função não lança erro.
  - **Critério Red:** o mesmo comando falha com `ERR_MODULE_NOT_FOUND` para `lib/screens.mjs`.
  - **Critério Green:** ler o IHDR (largura e altura em big-endian nos bytes 16–23). `assertOutput` considera só `*.png`, junta todos os problemas numa única mensagem e lança um `Error`.
  - **Diff:** os dois arquivos acima.
  - **Verificação:** `node --test "docs/prototipo/script/capturas/test/*.test.js"`. A pasta temporária (`fs.mkdtemp` em `os.tmpdir()`) é apagada no `after`.
  - **Commit:** `feat(capturas): confere nomes e tamanho dos prints (C2)`

- [ ] **C3 — Validar as respostas simuladas pelo contrato**
  - **CA:** CA2.2 (e INV-10)
  - **Arquivos:**
    - `docs/prototipo/script/capturas/lib/responseShape.mjs`
    - `docs/prototipo/script/capturas/fixtures/r01.json`
    - `docs/prototipo/script/capturas/fixtures/followUpR01.json`
    - `docs/prototipo/script/capturas/fixtures/refusalTopic.json`
    - `docs/prototipo/script/capturas/fixtures/refusalOperational.json`
    - `docs/prototipo/script/capturas/fixtures/missingNorm.json`
    - `docs/prototipo/script/capturas/fixtures/partialR02.json`
    - `docs/prototipo/script/capturas/fixtures/r02TwoSources.json`
    - `docs/prototipo/script/capturas/fixtures/limitReached.json`
    - `docs/prototipo/script/capturas/test/fixtures.test.js`
  - **Ação:**
    - `isAgentResponse(value)` segue o JSDoc de `auditTrace/src/frontend/src/features/agent/contracts.js`:
      - `answer` é string;
      - `sources[]` tem `id`, `title` e `excerpt` como strings e `route` dentro de `AGENT_ALLOWED_ROUTES`;
      - `coverage` é `full`, `partial` ou `none`;
      - `remaining` é inteiro de 0 a 30;
      - `suggestedRoute`, quando existe, é uma rota permitida.
    - O teste lê cada JSON de `fixtures/`, exige o envelope `{ data }` e valida o `data`.
    - Uma cópia de `r01` com `coverage: "talvez"` é rejeitada.
    - Nenhum texto de fixture contém `key`, `token` ou `secret`.
    - Fixtures de recusa (`coverage: "none"`) têm `sources: []`, e `refusalOperational` tem `suggestedRoute: "/compras"`.
    - `remaining`: `r01` = 29, `followUpR01` = 28, `limitReached` = 0.
  - **Critério Red:** o comando falha com `ERR_MODULE_NOT_FOUND` para `lib/responseShape.mjs`. A pasta `fixtures/` ainda não existe.
  - **Critério Green:**
    - O validador lê as rotas permitidas importando `contracts.js` só para leitura. Esse arquivo é ESM puro e não depende do Vite.
    - Os textos das fixtures saem de `auditTrace/src/backend/src/features/agent/knowledge/*.md`, e os excertos são cópias literais dos trechos.
  - **Diff:** os arquivos acima.
  - **Verificação:** `node --test "docs/prototipo/script/capturas/test/*.test.js"`
  - **Commit:** `test(capturas): respostas simuladas validadas pelo contrato (C3)`

- [ ] **C4 — Simular as rotas da API do agente**
  - **CA:** CA1.4
  - **Arquivos:**
    - `docs/prototipo/script/capturas/lib/mockApi.mjs`
    - `docs/prototipo/script/capturas/test/mockApi.test.js`
  - **Ação:** a função pura `resolveMockResponse(scenario, request)`, com `request = { method, path, body }`, devolve:

    | Cenário | Requisição | Retorno |
    | :--- | :--- | :--- |
    | `default` | `GET /api/health` | `{ status: 200, body: { data: { status: 'ok' } } }` |
    | `default` | `POST /api/agent/messages` com uma pergunta que cita R01 | a fixture `r01` |
    | `default` | `POST /api/agent/messages` com "E a aprovação anterior some do histórico?" | `followUpR01` |
    | `error` | `POST /api/agent/messages` | `{ status: 500 }` |
    | `timeout` | `POST /api/agent/messages` | `{ hold: true }` |
    | `coldStart` | `GET /api/health` | `{ hold: true }` |
    | qualquer | rota desconhecida | `{ status: 404 }` |

    Recusas, norma ausente e parcial são escolhidas pelo texto da pergunta, por uma tabela de palavras-chave.
  - **Critério Red:** o comando falha com `ERR_MODULE_NOT_FOUND` para `lib/mockApi.mjs`.
  - **Critério Green:** um mapa de cenários e regras por expressão regular. As fixtures são lidas com `fs.readFileSync`. Nenhum `import` do Playwright no topo do arquivo.
  - **Diff:** os dois arquivos acima.
  - **Verificação:** `node --test "docs/prototipo/script/capturas/test/*.test.js"`. Além disso, `grep -n "playwright" docs/prototipo/script/capturas/lib/mockApi.mjs` não deve encontrar nada.
  - **Commit:** `feat(capturas): simula as rotas da API do agente (C4)`

### Fase 2: Navegador

- [ ] **C5 — Adicionar o Playwright e os comandos**
  - **CA:** prepara CA1.1 a CA1.4
  - **Arquivos:**
    - `auditTrace/src/frontend/package.json` (devDependency `playwright`)
    - `auditTrace/package.json` (scripts `capture:agent` e `test:prototipo`)
    - `auditTrace/package-lock.json`
    - `docs/prototipo/script/capturas/captureAgentScreens.mjs` (esqueleto)
  - **Ação:**
    - `capture:agent` = `node ../docs/prototipo/script/capturas/captureAgentScreens.mjs`.
    - `test:prototipo` = `node --test "../docs/prototipo/script/capturas/test/*.test.js" "../docs/test/*.test.js"`. Esse script também roda os testes da Bruna; ele é só um comando, não um arquivo dela.
    - O esqueleto carrega o Playwright com `createRequire(<auditTrace/src/frontend/package.json>)` e verifica se o Vite responde em `http://localhost:5173`. Se não responder, sai com código 1 e a mensagem "Inicie o frontend com npm run dev:frontend".
  - **Critério Red:** `npm run capture:agent` (na pasta `auditTrace/`) dá "Missing script".
  - **Critério Green:** `npm install -D playwright --workspace=@audittrace/frontend`, depois `npx playwright install chromium`, e então os dois scripts.
  - **Diff:** os quatro arquivos acima.
  - **Verificação:**
    - Com o Vite parado, `npm run capture:agent` sai com código diferente de 0 e mostra a mensagem acima.
    - Com o Vite rodando, sai com código 0.
    - `npm run test:prototipo` roda os testes de C1 a C4.
    - `npm audit --audit-level=high` não mostra vulnerabilidade alta nem crítica.
  - **Commit:** `chore(capturas): adiciona playwright e comandos de captura (C5)`

- [ ] **C6 — Montar a sessão do navegador com identidade e tela fixas**
  - **CA:** CA1.1, CA1.3
  - **Arquivos:**
    - `docs/prototipo/script/capturas/lib/session.mjs`
    - `docs/prototipo/script/capturas/test/session.test.js`
    - `docs/prototipo/script/capturas/captureAgentScreens.mjs`
  - **Ação:**
    - `contextOptions()` devolve:
      - `viewport: { width: 1440, height: 900 }`
      - `deviceScaleFactor: 1`
      - `locale: 'pt-BR'`
      - `timezoneId: 'America/Sao_Paulo'`
      - `reducedMotion: 'reduce'`
    - `initialStorage({ conversations, remaining })` devolve:
      - `localStorage['audittrace-demo-actor'] = 'USR-003'`;
      - o valor de `sessionStorage['audittrace-agent-session']` no formato do `persist` do Zustand (`{ state, version: 0 }`), com UUIDs v4 fixos.
    - `session.mjs` importa o Playwright só dentro da função que abre o navegador.
  - **Critério Red:** o comando de teste falha com `ERR_MODULE_NOT_FOUND` para `lib/session.mjs`.
  - **Critério Green:**
    - As funções puras acima.
    - `openAgentPage(browser, { scenario, storage })`: cria o contexto, aplica `addInitScript` com o storage, aplica `page.route('**/api/**')` usando `resolveMockResponse`, abre `/agent` e espera `document.fonts.ready`.
    - O script gera um rascunho em `os.tmpdir()`.
  - **Diff:** os três arquivos acima.
  - **Verificação:**
    - O comando de teste passa.
    - O rascunho de `/agent` mostra "Rafael Almeida" no cabeçalho.
    - `readPngSize` do rascunho devolve 1440×900.
    - O rascunho não é versionado.
  - **Commit:** `feat(capturas): sessão do navegador com identidade e tela fixas (C6)`

### Fase 3: Estados

- [ ] **C7 — Gerar os prints do fluxo principal (estados 1 a 4)**
  - **CA:** CA2.1
  - **Arquivos:**
    - `docs/prototipo/script/capturas/states/mainFlow.mjs`
    - `docs/prototipo/script/capturas/captureAgentScreens.mjs`
  - **Ação:**
    - O script aceita `--only 01,02,...` e `--check-only`. Um id fora do registro de estados encerra com "estado desconhecido: <id>".
    - Os 4 estados são produzidos assim:
      - `01`: abre `/agent` vazio;
      - `02`: clica na sugestão da R01 com a resposta segurada e espera o `role="status"` "Gerando resposta";
      - `03`: libera a resposta `r01`;
      - `04`: envia o acompanhamento.
  - **Critério Red:** `npm run capture:agent -- --only 01,02,03,04` sai com "estado desconhecido: 01".
  - **Critério Green:** um registro `{ id, file, run(page) }` por estado. As capturas usam `page.screenshot({ animations: 'disabled', caret: 'hide' })`.
  - **Diff:** os dois arquivos acima e os 4 PNGs em `capturas/telas/`. Os PNGs entram no commit do C12.
  - **Verificação:** `npm run capture:agent -- --only 01,02,03,04`, e conferir cada PNG:
    - `02` mostra o skeleton e "Pode levar até 60 s";
    - `03` mostra a fonte R01 aberta e "29 de 30 perguntas restantes";
    - `04` mostra "28 de 30".
  - **Commit:** `feat(capturas): prints do fluxo principal (C7)`

- [ ] **C8 — Gerar os prints de erro e timeout (estados 5 e 6)**
  - **CA:** CA1.4, CA2.1
  - **Arquivos:** `docs/prototipo/script/capturas/states/failures.mjs`
  - **Ação:**
    - `05`: no cenário `error`, o `POST` devolve 500.
    - `06`: no cenário `timeout`, o `POST` fica segurado, e `page.clock` avança 61 s.
  - **Critério Red:** `--only 05,06` sai com "estado desconhecido: 05".
  - **Critério Green:**
    - Capturar quando aparecer "Não foi possível gerar a resposta" ou "Sem resposta em 60 segundos".
    - Se o `page.clock` não disparar o `AbortSignal.timeout` do `apiClient`, aplicar a mitigação do plano: responder `504` com `{ error: { code: 'AGENT_TIMEOUT' } }`, que a `AgentPage` já trata como timeout. Registrar a escolha no commit.
  - **Diff:** o arquivo acima.
  - **Verificação:**
    - `npm run capture:agent -- --only 05,06` termina em menos de 10 s.
    - Os dois PNGs mostram **Tentar novamente**.
  - **Commit:** `feat(capturas): prints de erro e timeout (C8)`

- [ ] **C9 — Gerar os prints de recusa e resposta parcial (estados 7 e 10)**
  - **CA:** CA2.1
  - **Arquivos:** `docs/prototipo/script/capturas/states/outOfScope.mjs`
  - **Ação:**
    - `07`: "Me ajuda a escrever um e-mail?" recebe `refusalTopic`, e depois "Qual o status da compra #12?" recebe `refusalOperational`.
    - `10`: "O que diz o controle A.8.24 da ISO?" recebe `missingNorm`, e depois a pergunta parcial sobre a R02 recebe `partialR02`.
  - **Critério Red:** `--only 07,10` sai com "estado desconhecido: 07".
  - **Critério Green:** a função de estado envia as duas perguntas pelo campo e espera o texto final de cada cartão.
  - **Diff:** o arquivo acima.
  - **Verificação:**
    - O `07` mostra as duas recusas e "Abrir o módulo Compras".
    - O `10` mostra "Esse controle não está na base" e "Parte da pergunta está fora da base", com a fonte R02.
  - **Commit:** `feat(capturas): prints de recusa e resposta parcial (C9)`

- [ ] **C10 — Gerar os prints de limites e cold start (estados 8, 9 e 11)**
  - **CA:** CA1.4, CA2.1
  - **Arquivos:** `docs/prototipo/script/capturas/states/limits.mjs`
  - **Ação:**
    - `08`: preenche o campo com 500 caracteres e tenta digitar mais um.
    - `09`: usa `initialStorage` com três conversas pré-carregadas e `remaining: 0`.
    - `11`: no cenário `coldStart`, o `GET /api/health` fica segurado.
  - **Critério Red:** `--only 08,09,11` sai com "estado desconhecido: 08".
  - **Critério Green:** as três funções de estado. Nenhuma depende da API real.
  - **Diff:** o arquivo acima.
  - **Verificação:**
    - O `08` mostra a borda vermelha e "0 caracteres restantes".
    - O `09` mostra três conversas, "Você usou as 30 perguntas desta sessão" e o campo desabilitado.
    - O `11` mostra "Preparando o assistente" e o campo bloqueado.
  - **Commit:** `feat(capturas): prints de limites e cold start (C10)`

- [ ] **C11 — Gerar a alternativa B e incluir a prancheta da A**
  - **CA:** CA1.5, CA2.1
  - **Arquivos:**
    - `docs/prototipo/script/capturas/states/citation.mjs`
    - `docs/prototipo/script/capturas/telas/A-fonte-rodape.png`
  - **Ação:**
    - `B`: conversa sobre a R02 com `r02TwoSources`. A primeira fonte vem aberta e mostra "Trecho da base de regras".
    - `A`: PNG de 1440×900 da prancheta "Alternativa A" do protótipo no Claude Design. [PERGUNTA: como exportar a prancheta A como PNG de 1440×900?]
  - **Critério Red:**
    - `--only B` sai com "estado desconhecido: B".
    - `--check-only` acusa "faltando: A-fonte-rodape.png".
  - **Critério Green:** o estado `B` e o PNG da A copiado para `telas/`. A A não é gerada pelo script; o script só a confere.
  - **Diff:** os dois arquivos acima.
  - **Verificação:** `npm run capture:agent -- --only B`. Depois, `readPngSize` do PNG da A devolve 1440×900.
  - **Commit:** `feat(capturas): alternativa B e prancheta da alternativa A (C11)`

### Fase 4: Geração final

- [ ] **C12 — Gerar e versionar os prints**
  - **CA:** CA1.1, CA1.2, CA1.3
  - **Arquivos:** os 13 PNGs em `docs/prototipo/script/capturas/telas/*.png`
  - **Ação:** gerar os 12 PNGs automatizados, conferir os 13 com `assertOutput` e rodar a geração duas vezes.
  - **Critério Red:** `npm run capture:agent -- --check-only` falha listando os 12 PNGs automatizados que faltam.
  - **Critério Green:** `npm run capture:agent` gera tudo e termina chamando `assertOutput`.
  - **Diff:** só PNGs em `capturas/telas/`.
  - **Verificação:**
    - `npm run capture:agent -- --check-only` passa.
    - Depois de uma segunda execução, `git status -s` não mostra mudança nos PNGs (CA1.3).
    - `du -sh docs/prototipo/script/capturas/telas` mostra menos de 5 MB.
  - **Commit:** `docs(capturas): adiciona os 13 prints do assistente de regras (C12)`
  - **Depende de:** C11 (PNG da A). Ao terminar, avisar a Bruna para ela começar o D6.

### Fase 5: Integração

- [ ] **I1 — Integração e revisão cruzada (parte do Huann)**
  - **CA:** CA3.1 a CA5.4 (revisão cruzada da trilha da Bruna)
  - **Arquivos:** nenhum novo
  - **Ação:** rodar a verificação final e conferir os CA da trilha Documentação pela tabela de rastreabilidade da spec.
  - **Critério Red:** não se aplica.
  - **Critério Green:** todos os comandos abaixo passam. Uma falha em arquivo da Bruna é comunicada a ela, e não corrigida por mim.
  - **Diff:** nenhum, ou só arquivos de Huann com ajuste.
  - **Verificação final** (na pasta `auditTrace/`):
    1. `npm run capture:agent -- --check-only`
    2. `npm run test:prototipo`
    3. `npm run lint` e `npm run format:check`. Se o ESLint não alcançar `docs/`, anotar como pendência.
    4. Conferir CA3.1 a CA5.4 da Bruna.
    5. Depois do push, as imagens aparecem no índice e na especificação de interface no GitHub.
  - **Commit:** `docs: ajustes da revisão cruzada (I1)`, só se houver ajuste.
  - **Depende de:** Bruna, nos arquivos `capturas/telas/README.md`, `docs/test/*`, `docs/prototipo/especificacao-interface-agent.md` e `auditTrace/README.md`.

---

## Perguntas

1. [PERGUNTA: como exportar a prancheta A do Claude Design como PNG de 1440×900?] Essa pergunta já está em aberto na spec, com Huann como responsável.
