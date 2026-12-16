# Plano de Execução Atômico (Tasks): Prints das telas do Assistente — Bruna

**Baseado em:** `spec.md`, `plan.md` e `tasks.md`
**Responsável:** Bruna
**Protocolo obrigatório:** TDD estrito (`Red -> Green -> Diff -> Commit`). Não avançar para a próxima tarefa enquanto a suíte atual não estiver verde e o `git diff` auditado.

---

### Fase 1: Passo a passo local

- [x] **D1 — Conferir o passo a passo local**
  - **CA:** CA5.3
  - **Arquivos:** `bruna-e-huann/docs/test/specRunGuide.test.js`; `bruna-e-huann/docs/spec.md` (somente se o teste encontrar divergência)
  - **Ação:** Escrever um teste que leia a seção "Como rodar localmente" da spec e confira a versão Node contra `auditTrace/.nvmrc`, os scripts `npm run` contra `auditTrace/package.json`, a porta 3000 contra `src/backend/src/server.js`, a porta padrão 5173 contra `vite.config.js` e as rotas `/acesso` e `/agent` contra `App.jsx`.
  - **Critério Red:** depois de criar o teste, rodar `node --test "docs/test/*.test.js"`; a falha esperada é o teste ainda não passar antes de corrigir uma divergência real da documentação. Se não houver divergência, registrar no commit que o texto inicial já estava correto.
  - **Critério Green:** corrigir somente o texto divergente em `docs/spec.md`, se houver, até o teste passar; se não houver divergência, manter a spec e registrar a conferência.
  - **Diff:** `bruna-e-huann/docs/test/specRunGuide.test.js`; opcionalmente `bruna-e-huann/docs/spec.md` se houver divergência.
  - **Verificação:** `node --test "docs/test/*.test.js"` (executado da pasta `bruna-e-huann/`).
  - **Commit:** `test(docs): confere o passo a passo local contra o projeto (D1)`

- [x] **D2 — Validar problemas comuns reais**
  - **CA:** CA5.4
  - **Arquivos:** `bruna-e-huann/docs/test/specRunGuide.test.js`; `bruna-e-huann/docs/spec.md`
  - **Ação:** Acrescentar ao teste um caso que confira cada linha da tabela "Problemas comuns" contra sintomas verificáveis no projeto, exigindo que as causas e correções mencionem comandos, portas ou pastas existentes.
  - **Critério Red:** após escrever o teste, inserir temporariamente na spec a linha fictícia "`/agent` volta para a página inicial" e rodar `node --test "docs/test/*.test.js"`; o teste deve falhar por essa linha não corresponder a um sintoma real. Remover a linha temporária antes de concluir a tarefa.
  - **Critério Green:** com a linha temporária removida, executar `node --test "docs/test/*.test.js"` e confirmar que todas as entradas documentadas descrevem situações verificáveis.
  - **Diff:** `bruna-e-huann/docs/test/specRunGuide.test.js`; `bruna-e-huann/docs/spec.md` somente se for necessário corrigir uma entrada real.
  - **Verificação:** `node --test "docs/test/*.test.js"` (executado da pasta `bruna-e-huann/`).
  - **Commit:** `test(docs): problemas comuns só com sintomas reais (D2)`
  - **Depende de:** D1

- [x] **D3 — Registrar a execução num clone limpo**
  - **CA:** CA5.1, CA5.2
  - **Arquivos:** `bruna-e-huann/docs/spec.md`
  - **Ação:** Manualmente, clonar o repositório em uma pasta limpa, seguir os passos 1 a 7 sem pular comandos, abrir `/agent`, enviar a pergunta sugerida sobre R01 e cronometrar o percurso. Registrar na spec a data, quem fez a conferência e o tempo medido, sem preencher valores antes de executar a verificação.
  - **Critério Red:** manual — ainda não há registro de execução em clone limpo na spec.
  - **Critério Green:** a execução termina em menos de 10 minutos, sem credenciais, e a spec registra a data, a pessoa que conferiu e o tempo observado.
  - **Diff:** `bruna-e-huann/docs/spec.md`
  - **Verificação:** manual — repetir os passos 1 a 7 em um clone limpo, confirmar a resposta sobre R01 em menos de 10 minutos e revisar o registro incluído na spec.
  - **Commit:** `docs: registra conferência do passo a passo local (D3)`
  - **Depende de:** D1, D2

### Fase 2: Índice e links

- [x] **D4 — Criar o índice dos prints**
  - **CA:** CA3.1
  - **Arquivos:** `bruna-e-huann/docs/prototipo/script/capturas/telas/README.md`; `bruna-e-huann/docs/test/screensIndex.test.js`
  - **Ação:** Criar teste que leia a lista de prints da tabela da spec e exija no índice um link `./<arquivo>.png` e uma descrição de uma linha para cada um dos 13 itens, na mesma ordem, além de um link para a especificação de interface. Em seguida, escrever o índice que satisfaz o contrato.
  - **Critério Red:** depois de criar o teste, rodar `node --test "docs/test/*.test.js"`; ele deve falhar porque `telas/README.md` ainda não existe.
  - **Critério Green:** criar `telas/README.md` com os 13 links e descrições na ordem da spec, mais o link para `../../../especificacao-interface-agent.md`; `node --test "docs/test/*.test.js"` deve passar. Os PNGs podem ainda não existir até C12.
  - **Diff:** `bruna-e-huann/docs/prototipo/script/capturas/telas/README.md`; `bruna-e-huann/docs/test/screensIndex.test.js`
  - **Verificação:** `node --test "docs/test/*.test.js"` (executado da pasta `bruna-e-huann/`).
  - **Commit:** `docs: índice dos prints das telas do agente (D4)`

- [x] **D5 — Ligar as pranchetas aos prints**
  - **CA:** CA3.2, CA3.4
  - **Arquivos:** `bruna-e-huann/docs/prototipo/especificacao-interface-agent.md`; `bruna-e-huann/docs/test/interfaceLinks.test.js`
  - **Ação:** Escrever teste que exija os 13 links `script/capturas/telas/<arquivo>.png`, um link para `script/capturas/telas/README.md` e o texto "referência secundária" junto ao link do claude.ai. Depois, inserir cada link na linha correspondente à prancheta.
  - **Critério Red:** depois de criar o teste, rodar `node --test "docs/test/*.test.js"`; a falha esperada aponta os links ausentes ou a falta da indicação "referência secundária".
  - **Critério Green:** adicionar os links na prancheta correspondente, ligar ao índice e identificar o link do claude.ai como referência secundária; o teste deve passar.
  - **Diff:** `bruna-e-huann/docs/prototipo/especificacao-interface-agent.md`; `bruna-e-huann/docs/test/interfaceLinks.test.js`
  - **Verificação:** `node --test "docs/test/*.test.js"` (executado da pasta `bruna-e-huann/`).
  - **Commit:** `docs: liga cada prancheta ao print da tela real (D5)`

### Fase 3: Teste de clique

- [x] **D7 — Registrar o teste de clique**
  - **CA:** CA4.1, CA4.2, CA4.3, CA4.4
  - **Arquivos:** `bruna-e-huann/docs/prototipo/especificacao-interface-agent.md`; `bruna-e-huann/docs/test/clickTest.test.js`
  - **Ação:** Escrever teste que exija a seção `## Teste de clique` e os termos "regra 5", "R04", "CA3.4" e "Pendente". Registrar quem testou, quando, a tarefa pedida, a conclusão do fluxo sem travar e o caso em que a pergunta sobre "regra 5" recebeu resposta sobre R04, marcando-o como pendente e descrevendo a mudança planejada. Os nomes e a data ainda são informação em aberto: não inventá-los.
  - **Critério Red:** depois de criar o teste, rodar `node --test "docs/test/*.test.js"`; a falha esperada é a ausência da seção de teste de clique.
  - **Critério Green:** incluir a seção com o resultado e o caso pendente; usar `[PERGUNTA: nomes de quem participou do teste de clique]` e `[PERGUNTA: data do teste de clique]` até confirmar os dados; o teste deve passar.
  - **Diff:** `bruna-e-huann/docs/prototipo/especificacao-interface-agent.md`; `bruna-e-huann/docs/test/clickTest.test.js`
  - **Verificação:** `node --test "docs/test/*.test.js"` (executado da pasta `bruna-e-huann/`).
  - **Commit:** `docs: registra o teste de clique do assistente (D7)`

### Fase 4: README do AuditTrace

- [x] **D8 — Ligar o README ao índice e ao passo a passo**
  - **CA:** CA3.5
  - **Arquivos:** `bruna-e-huann/auditTrace/README.md`; `bruna-e-huann/docs/test/readmeLinks.test.js`
  - **Ação:** Criar teste que procure, na seção do Assistente de regras do README do AuditTrace, links para `../docs/prototipo/script/capturas/telas/README.md` e `../docs/spec.md#como-rodar-localmente`. Adicionar os dois links a essa seção.
  - **Critério Red:** depois de criar o teste, rodar `node --test "docs/test/*.test.js"`; a falha esperada indica que um ou ambos os links ainda não existem no README.
  - **Critério Green:** inserir os links para o índice e para a seção "Como rodar localmente" e confirmar que o teste passa.
  - **Diff:** `bruna-e-huann/auditTrace/README.md`; `bruna-e-huann/docs/test/readmeLinks.test.js`
  - **Verificação:** `node --test "docs/test/*.test.js"` (executado da pasta `bruna-e-huann/`).
  - **Commit:** `docs: README aponta para os prints e o passo a passo (D8)`

### Fase 5: Conferência dos prints

- [ ] **D6 — Registrar diferenças entre pranchetas e tela real**
  - **CA:** CA3.3
  - **Arquivos:** `bruna-e-huann/docs/prototipo/especificacao-interface-agent.md`
  - **Ação:** Depois da geração dos prints por Huann, comparar cada print da lista com a prancheta correspondente e preencher a coluna de diferenças com cada divergência e seu motivo; se não houver divergências, registrar explicitamente que não há diferenças.
  - **Critério Red:** manual — a especificação ainda não registra o resultado da comparação entre os prints gerados e as pranchetas.
  - **Critério Green:** a especificação documenta as diferenças observadas e seus motivos, ou declara que não há diferenças.
  - **Diff:** `bruna-e-huann/docs/prototipo/especificacao-interface-agent.md`
  - **Verificação:** manual — conferir visualmente cada print gerado contra sua prancheta e verificar se todas as diferenças, ou a ausência delas, estão registradas.
  - **Commit:** `docs: anota diferenças entre pranchetas e tela real (D6)`
  - **Depende de:** Huann: `bruna-e-huann/docs/prototipo/script/capturas/telas/*.png` (C12)

### Fase 6: Integração e revisão cruzada

- [ ] **I1 — Conferir integração e revisar os prints de Huann**
  - **CA:** Todos os critérios de aceite da spec
  - **Arquivos:** Nenhum arquivo novo. Se houver falha, a correção deve ser feita e commitada pela pessoa responsável pelo arquivo, com referência à tarefa de origem.
  - **Ação:** Rodar os comandos de integração do plano e revisar, como Bruna, os CA1.x e CA2.x da trilha de Capturas contra a tabela de rastreabilidade da spec. Após o push, abrir no GitHub o índice e a especificação de interface e conferir se as imagens carregam.
  - **Critério Red:** manual — a integração e a revisão cruzada ainda não foram registradas como concluídas.
  - **Critério Green:** os comandos passam, Bruna confere os CA1.x e CA2.x, e os links das imagens abrem no GitHub após o push.
  - **Diff:** nenhum arquivo esperado; alterações necessárias ficam restritas ao arquivo e à pessoa responsável pela tarefa que falhou.
  - **Verificação final:** na pasta `bruna-e-huann/auditTrace/`, rodar `npm run capture:agent -- --check-only`, `npm run test:prototipo`, `npm run lint` e `npm run format:check`; na pasta `bruna-e-huann/`, revisar os CA1.x e CA2.x pela tabela da spec. Depois do push, conferir no GitHub as imagens do índice e da especificação de interface.
  - **Commit:** Somente se houver ajuste: `docs: ajustes da revisão cruzada (I1)`.
  - **Depende de:** D1, D2, D3, D4, D5, D7, D8, D6; Huann: trilha Capturas C1–C12

---

### Perguntas em aberto

- [PERGUNTA: Quais os nomes das pessoas da outra dupla que fizeram o teste de clique?]
- [PERGUNTA: Em que data o teste de clique foi realizado?]

### Checklist antes de entregar

- [x] As tarefas da trilha de Bruna aparecem na ordem definida: D1, D2, D3, D4, D5, D7, D8, D6, I1.
- [x] Cada tarefa lista CA, Arquivos, Ação, Critério Red, Critério Green, Diff, Verificação e Commit.
- [x] Nenhum arquivo pertencente à trilha de Huann aparece em "Arquivos" ou como alteração esperada de Bruna.
- [x] `tasks.md` não foi alterado.
