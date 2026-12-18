# Progresso do projeto

Mostra o que já foi entregue e o que mudou em cada entrega. É atualizado pelo Claude Code **em toda implementação validada**: testes passando e confirmação da pessoa para commitar. Regras completas na seção "Git e GitHub" do [`AGENTS.md`](../AGENTS.md).

Para evitar conflito entre os dois agentes, cada trilha edita só a própria tabela e a própria seção de registro. Entradas novas entram no **topo** da seção.

Status possíveis: `pendente`, `em andamento`, `validada`.

## Status: Fase 0 e Fase final (compartilhado)

| Tarefa | Status | Responsável | Data |
|---|---|---|---|
| 0.1 Esqueleto Next.js + `motor/` + testes | validada | Os dois | 2026-12-10 |
| 0.2 Spike de deploy da Python Function | validada | Adriano | 2026-12-13 |
| 0.3 Supabase na nuvem (plano Free) | validada | Adriano | 2026-12-13 |
| 0.4 Congelar contratos | em andamento (exemplo do motor pronto) | Os dois | |
| 0.5 Stubs das Server Actions | validada | Adriano | 2026-12-10 |
| X1 Cenário de demonstração e usuários fictícios | validada | Adriano | 2026-12-13 |
| X2 Teste ponta a ponta manual | validada | Adriano (pela Julia, com o OK dela) | 2026-12-16 |
| X3 Revisão cruzada e `revisao.md` | validada | Os dois | 2026-12-16 |
| X4 README Diátaxis | validada | Julia (pasta da dupla) e Adriano (projeto) | 2026-12-16 |
| X5 Checklist de entrega | validada | Os dois | 2026-12-16 |

## Status: backend (Adriano, Claude Code)

| Tarefa | Status | Data |
|---|---|---|
| M1 Modelos e `config.py` | validada | 2026-12-10 |
| M2 Vencedor com desempate | validada | 2026-12-10 |
| M3 R3, preços próximos | validada | 2026-12-10 |
| M4 R1, cobertura | validada | 2026-12-10 |
| M5 R2, rodízio | validada | 2026-12-10 |
| M6 Fingerprint e evidências | validada | 2026-12-10 |
| M7 Endpoint do motor | validada | 2026-12-10 |
| S1 Migrações e RLS | validada | 2026-12-13 |
| S2 Sessão, cadastro e `proxy.ts` | validada | 2026-12-13 |
| S3 Ações do comprador | validada | 2026-12-13 |
| S4 Ações do fornecedor e `calcularTotal` | validada | 2026-12-13 |
| S5 `processarPendentes()` | validada | 2026-12-13 |
| S6 Ações do compliance | validada | 2026-12-13 |
| S7 Avaliação do fornecedor | validada | 2026-12-13 |

## Status: frontend (Julia, Claude Code)

| Tarefa | Status | Data |
|---|---|---|
| F1 Layout, navegação e formatação | validada | 2026-12-14 |
| F2 Login e cadastro | validada | 2026-12-14 |
| F3 Nova cotação | validada | 2026-12-14 |
| F4 Lista e detalhe do comprador | validada | 2026-12-14 |
| F5 Convites e proposta | validada | 2026-12-14 |
| F6 Resultado do fornecedor | validada | 2026-12-14 |
| F7 Painel de compliance | validada | 2026-12-14 |
| F8 Avaliação com estrelas | validada | 2026-12-14 |

## Modelo de entrada

```markdown
### AAAA-MM-DD · <ID da tarefa> · <título curto>
- **Quem:** <Adriano ou Julia> com Claude Code
- **Histórias:** H<n>, H<n>
- **O que mudou:** <1 a 3 linhas: comportamento novo ou alterado, do ponto de vista de quem usa ou integra>
- **Arquivos principais:** <caminhos>
- **Testes:** <comando> → <resumo da saída, ex.: "14 passed in 0.21s">
- **Impacto na outra trilha:** <nenhum, ou o que a outra pessoa precisa saber (ex.: ação real substituiu o stub)>
```

## Registro: compartilhado

### 2026-12-10 · Especificação · Avaliação do fornecedor como desempate
- **Quem:** Adriano com Claude Code
- **Histórias:** H9 (novos critérios), H16 (nova)
- **O que mudou:** o comprador passa a avaliar o vencedor de 1 a 5. Em empate de total, vence o fornecedor com a maior avaliação na categoria. O contrato do motor ganhou `avaliacao` e `vencedor_id`, e o das ações ganhou `avaliarFornecedor`. Nova tabela `avaliacoes`. O motor pode usar bibliotecas externas se uma medição justificar (TD-16).
- **Arquivos principais:** `docs/prd.md`, `docs/contrato-motor.md`, `docs/contrato-acoes.md`, `docs/modelo-dados.md`, `docs/plano.md`, `docs/tradeoffs.md`, `AGENTS.md`
- **Testes:** não se aplica
- **Impacto na outra trilha:** nova tarefa F8 para a Julia (estrelas na cotação encerrada) e campo `avaliacao` em `obterCotacaoComprador`.

### 2026-12-09 · Planejamento · Divisão entre backend e frontend e fluxo de git
- **Quem:** Adriano com Claude Code
- **Histórias:** nenhuma (documentação)
- **O que mudou:** a divisão passou a ser Adriano no backend e Julia no frontend, com `contrato-acoes.md` como fronteira. Definido o fluxo de git para os dois agentes (pull com rebase antes de todo commit, sem branches de tarefa) e criado este registro.
- **Arquivos principais:** `AGENTS.md`, `CLAUDE.md`, `docs/plano.md`, `docs/contrato-acoes.md`, `docs/tradeoffs.md` (TD-14), `docs/progresso.md`
- **Testes:** não se aplica
- **Impacto na outra trilha:** a Julia deve ler a seção "Git e GitHub" do `AGENTS.md` e o `contrato-acoes.md` antes de começar.

### 2026-12-09 · Planejamento · Documentos iniciais
- **Quem:** Adriano com Claude Code
- **Histórias:** nenhuma (documentação)
- **O que mudou:** criados PRD, design, modelo de dados, contrato do motor, trade-offs, plano, constituição, `AGENTS.md` e `CLAUDE.md`.
- **Arquivos principais:** `docs/`, `AGENTS.md`, `CLAUDE.md`
- **Testes:** não se aplica
- **Impacto na outra trilha:** nenhum

## Registro: backend (Adriano)

### 2026-12-18 · README · Link do site no ar em destaque
- **Quem:** Adriano com Claude Code
- **O que mudou:** o `README.md` do projeto mostra o link clicável de https://bid-shield-cotacoes.vercel.app logo no início e explica que os três perfis entram pelo botão de demonstração, sem senha. O site no ar já roda o código mais recente (deploy de 17/12, depois do último commit de código).
- **Arquivos principais:** `README.md`
- **Testes:** só documentação; nenhum código mudou.
- **Impacto na outra trilha:** nenhum.

### 2026-12-17 · Correção · Cliente do Supabase fora da pré-renderização de validação
- **Quem:** Adriano com Claude Code
- **O que mudou:** no `npm run dev`, a validação de navegação instantânea do Next 16.3 pré-renderiza as telas. O cliente do Supabase lia o relógio ao conferir a sessão, e as consultas interrompidas viravam `acao_falhou` (visto em "Nova cotação"). `clienteDoUsuario` passou a chamar `await io()` antes de abrir o cliente. O README diz em que pasta rodar os comandos e tira o `-q` que escondia a contagem do `pytest`.
- **Arquivos principais:** `lib/servidor/supabase.ts`, `tests/servidor/cliente-io.test.ts`, `README.md`, `docs/revisao.md`
- **Testes:** `npm test` → 204 passed, 1 skipped; `npm run test:integracao` → 102 passed; build sem erros. No `next dev` contra o Supabase local, "Nova cotação" carregou sem `Date.now` nem `acao_falhou` no log.
- **Impacto na outra trilha:** nenhum. O `analise_falhou: fetch failed` no modo real local só indica o motor local desligado.

### 2026-12-16 · Feedback da aula 07 · Spec autossuficiente e constituição com 5 princípios
- **Quem:** Adriano com Claude Code, conferido por um revisor independente contra o PRD e o código
- **O que mudou:**
  - **`docs/spec.md`:** deixou de ser um resumo do PRD. Traz o quê, o porquê, a funcionalidade principal (encerramento com alertas), as jornadas, uma tabela com os limites de R1, R2 e R3, 16 critérios em Dado/Quando/Então (com e sem alerta para cada regra) e o fora do escopo, sem detalhes técnicos.
  - **`docs/constituicao.md`:** de 10 para 5 princípios (os antigos 1, 2, 3, 7 e 10). As regras técnicas (RLS, centavos, motor puro, simplicidade e segredos) foram para "Regras de design", no `docs/design.md` (TD-20).
  - **Coerência:** PRD, `AGENTS.md` e os dois READMEs citam a spec e os 5 princípios; se a spec e o PRD divergirem, vale o PRD.
- **Arquivos principais:** `docs/spec.md`, `docs/constituicao.md`, `docs/design.md`, `docs/tradeoffs.md`, `docs/prd.md`, `AGENTS.md`, `README.md`, `../README.md`
- **Testes:** só documentos mudaram; a varredura de segredos (`tests/servidor/sem-senha.test.ts`) continua passando.
- **Impacto na outra trilha:** nenhum no código. A constituição citada pelo agente da Julia agora tem 5 princípios.

### 2026-12-16 · X2 a X5 e lentidão · Revisão final, README, capturas e site mais rápido
- **Quem:** Adriano com Claude Code, com o OK da Julia (o design dela não foi alterado)
- **O que mudou:**
  - **Lentidão:** funções da Vercel em `pdx1`, ao lado do banco (`vercel.json`); encerramento numa ida ao banco só (`pendentes_para_analise`, já aplicada na nuvem); perfil e encerramento uma vez por requisição (`cache` do React); `listarConvites` devolve o `resultado`, o que acaba com o N+1 da página do fornecedor; a lista do comprador só se relê sozinha com cotação aberta.
  - **Contrato:** `listarConvites` ganhou o campo `resultado` (`docs/contrato-acoes.md` e `tipos.ts`).
  - **Documentos:** `docs/spec.md` novo; PRD 0.3 (premissas novas, H17 alinhado à tela, novo critério do H8, protótipo congelado e carregamento resolvido no código); `docs/revisao.md` com a revisão final e o feedback da aula 04; checklist de entrega.
  - **X2:** roteiro nos três perfis, no Supabase local com o motor local, com 12 capturas em `docs/capturas/`.
  - **X4:** `README.md` completo no projeto e status do README da dupla atualizado.
  - **Testes novos:** R1 que cresce (H13) e varredura de segredos nos arquivos (H17). Os 63 critérios do PRD têm teste.
- **Arquivos principais:** `lib/servidor/encerramento.ts`, `lib/servidor/real/*.ts`, `supabase/migrations/20261216014532_pendentes_para_analise.sql`, `vercel.json`, `app/fornecedor/page.tsx`, `app/comprador/page.tsx`, `components/fornecedor/ConvitesFiltrados.tsx`, `README.md`, `docs/`
- **Testes:** `npm test` → 202 passed, 1 skipped (roda só com os segredos no ambiente; rodado à parte, 12 de 12); `npm run test:integracao` → 102 passed; `.venv/bin/python -m pytest` → 152 passed; lint e `npm run build` sem erros.
- **Impacto na outra trilha:** as telas mudaram só nos três arquivos acima, por desempenho, sem mudança visual. Falta publicar na Vercel.

### 2026-12-14 · Integração das telas · Erros internos do Next passam pelas ações
- **Quem:** Adriano com Claude Code
- **O que mudou:** com as telas da Julia, o build mostrou `acao_falhou` em `listarCategorias` e `listarFornecedores`. O `protegido` (falha genérica das ações) capturava também os erros que o Next usa como controle de fluxo (`redirect()`, `notFound()` e a interrupção do pré-render). Agora ele os devolve com `unstable_rethrow`, e só falhas reais viram "Não foi possível concluir". Nenhuma página do build tinha gravado a mensagem de falha.
- **Arquivos principais:** `lib/servidor/real/comum.ts`, `tests/servidor/fachadas.test.ts`
- **Testes:** `npm test` → 173 passed; `npm run test:integracao` → 97 passed; `.venv/bin/python -m pytest` → 152 passed; lint, `tsc` e `npm run build` sem erros nem `acao_falhou`.
- **Impacto na outra trilha:** nenhum. As telas F1 a F8 foram publicadas na Vercel neste mesmo dia.

### 2026-12-14 · Feedback da aula 04 · PRD aponta para o protótipo
- **Quem:** Adriano com Claude Code, aprovado pela Julia
- **O que mudou:** o `docs/prd.md` ganhou a seção "Protótipo e decisões de interação", com o link para `docs/prototipo/index.html` e as decisões do protótipo. As perguntas em aberto 1 (o spike confirmou o Python na Vercel; falta o aceite do instrutor) e 4 (Versão A, "venceu / não venceu") foram atualizadas, e a versão do PRD passou a 0.2. O README da dupla já tinha o status atualizado.
- **Arquivos principais:** `docs/prd.md`
- **Ficou em aberto (Julia):** as duas alternativas lado a lado e o estado de carregamento no protótipo (itens 1 e 2 do feedback).

### 2026-12-14 · Guia para o agente da Julia · Integração e deploy sem quebrar a operação
- **Quem:** Adriano com Claude Code (conferido por um revisor independente contra o código)
- **O que mudou:** o `AGENTS.md` ganhou a seção "Guia para o agente da Julia (frontend)", que cobre:
  - o que falta e de quem é, e o que mudou no backend desde os stubs;
  - os modos stub e real, e como trocar entre eles;
  - o motor local;
  - as regras de integração: `<Suspense>` por causa do Cache Components, login só como Server Action, prazo com fuso, erros por campo e `router.refresh()`;
  - os testes de tela e o checklist antes do push e do deploy.
- **Arquivos principais:** `AGENTS.md`
- **Impacto na outra trilha:** leitura obrigatória antes da primeira tela real. Leituras feitas num Server Component fora de `<Suspense>` quebram o `npm run build`.

### 2026-12-14 · `encerrada_em` igual ao prazo · Ordem estável para a R2
- **Quem:** Adriano com Claude Code (decisão aprovada pelo Adriano e pela Julia)
- **Histórias:** H9, H11
- **O que mudou:** `encerrar_vencidas` grava `encerrada_em = prazo`, e não mais a hora da leitura. Antes, cotações vencidas em dias diferentes e encerradas pela mesma leitura empatavam, e a R2 as ordenava pelo UUID. O motor e o contrato v1 não mudam; as cotações já encerradas ficam como estão (TD-19).
- **Arquivos principais:** `supabase/migrations/20261214015618_encerrada_em_igual_ao_prazo.sql`, `tests/integracao/varredura.test.ts`, `docs/design.md`, `docs/modelo-dados.md`, `docs/tradeoffs.md` (TD-19)
- **Testes:** `npm run test:integracao` → 97 passed; `npm test` → 71 passed; `.venv/bin/python -m pytest` → 152 passed.
- **Impacto na outra trilha:** nenhum. Nenhuma ação do contrato devolve `encerrada_em`.

### 2026-12-14 · R1 por categoria · Deduplicação de alertas por categoria
- **Quem:** Adriano com Claude Code (decisão aprovada pelo Adriano e pela Julia)
- **Histórias:** H9, H13
- **O que mudou:** a tabela `alertas` passa a ter `(categoria_id, fingerprint)` único, e não mais o fingerprint no banco inteiro. Antes, o mesmo fornecedor de cobertura em duas categorias virava um único alerta R1, sobrescrito a cada análise. O motor e o contrato v1 não mudam.
- **Arquivos principais:** `supabase/migrations/20261214015220_r1_por_categoria.sql`, `tests/integracao/varredura.test.ts`, `docs/contrato-motor.md`, `docs/modelo-dados.md`, `docs/design.md`, `docs/tradeoffs.md` (TD-10), `AGENTS.md`
- **Testes:** `npm run test:integracao` → 96 passed; `npm test` → 71 passed; `.venv/bin/python -m pytest` → 152 passed.
- **Impacto na outra trilha:** nenhum na interface. O painel do compliance pode mostrar dois alertas R1 do mesmo fornecedor, um por categoria.

### 2026-12-14 · Varredura de bugs · Correções no motor, no banco e nas ações
- **Quem:** Adriano com Claude Code (três revisores independentes: banco e RLS, servidor TypeScript, motor e deploy)
- **Histórias:** H2, H6, H9, H13, H14, H17
- **O que mudou:**
  - Sessão: `sair` encerra só a sessão do navegador (antes derrubava todos os visitantes da mesma conta de demonstração); login sem perfil legível não deixa a sessão aberta.
  - Ações: no modo real, toda exceção inesperada vira a falha genérica do contrato, e erros do banco que eram engolidos deixam de aparecer como "Escolha uma categoria" ou "Acesso negado". O stub ficou igual ao real nos filtros de alertas e na ordem das propostas.
  - Encerramento: usa o relógio do banco (`encerrar_vencidas`), processa as categorias em paralelo com limite de 8 s do motor, e o banco descarta resultado calculado sobre histórico mais antigo (leituras concorrentes).
  - Banco (migração `varredura_de_bugs`): item repetido na proposta é `preco_invalido`; só conta como convidado quem tem papel de fornecedor; quantidade até 2^53 − 1; nenhuma sequência acessível pela API.
  - Motor: o corpo só é lido depois do segredo; `HEAD` e `OPTIONS` passam pela mesma checagem; respostas com `no-store`; hora 24 recusada.
  - Demonstração: o histórico provisório nasce encerrado e analisado, sem janela para proposta nem análise pela metade.
  - Documentos: README da dupla com o status por parte, `AGENTS.md` (estado atual), `modelo-dados.md` e os dois contratos.
- **Arquivos principais:** `supabase/migrations/20261214014044_varredura_de_bugs.sql`, `lib/servidor/`, `api/motor/`, `motor/contrato.py`, `tests/integracao/varredura.test.ts`, `tests/servidor/fachadas.test.ts`, `tests/motor/test_varredura.py`
- **Testes:** `.venv/bin/python -m pytest` → 152 passed; `npm test` → 71 passed; `npm run test:integracao` → 95 passed; `npm run lint`, `npx tsc --noEmit`, `npm run build` e `supabase db advisors` sem erros.
- **Ficou em aberto:** alerta R1 por categoria e `encerrada_em` igual ao prazo (decisões que mudam o contrato do motor e o design).
- **Impacto na outra trilha:**
  - Julia: o `contrato-acoes.md` ganhou uma linha, aprovada pela Julia em 14/12/2026: falha inesperada devolve `erros.geral` "Não foi possível concluir. Tente de novo.", nunca uma exceção. Exiba `erros.geral` e deixe tentar de novo.
  - No stub, `listarAlertas` com filtro fora do contrato agora devolve "Entrada inválida", e as propostas de cotação encerrada vêm do menor para o maior total.

### 2026-12-13 · 0.2 e 0.3 · Supabase e Vercel na nuvem
- **Quem:** Adriano com Claude Code
- **Histórias:** H17 (cenário de demonstração publicado)
- **O que mudou:**
  - Supabase: projeto `bid-shield` (plano Free; criado como `me-cotation` e renomeado no painel, com o mesmo ref `hafufdwytctodbvkznpj`) ligado pela CLI, com as 8 migrações aplicadas por `npx supabase db push --remote` e o cenário criado por `npm run demo:restaurar -- --confirmar`. O encerramento real contra a nuvem gerou exatamente um R1, um R2 e um R3, todos Novo.
  - Vercel: projeto `bid-shield` em https://bid-shield-cotacoes.vercel.app (criado como `detector-conluio` e renomeado), publicado pela CLI (`npx vercel deploy --prod`). O repositório do curso não pode ser ligado à Vercel, então push não publica sozinho; só o Adriano publica (AGENTS.md).
  - Variáveis de produção na Vercel: as do `.env.local`, menos `MOTOR_URL`; as secretas marcadas como sensíveis. O `.vercelignore` impede que `.env*`, testes, docs e `supabase/` subam.
- **Arquivos principais:** `.vercelignore`, `AGENTS.md`, `docs/plano.md`
- **Testes:** `/api/motor/saude` responde `{"ok": true}` (200); `/api/motor/detectar` sem segredo responde 401 e, com o segredo, devolve exatamente a resposta de `tests/contrato/exemplo_v1.json`; a página inicial responde 200; `/compliance` sem sessão redireciona para `/login`. TD-01 mantida.
- **Impacto na outra trilha:**
  - Julia: o `.env.local` chega por canal privado. Com ele, rode `npm run motor:local` ao lado do `npm run dev`; o app local usa o mesmo banco do site publicado.
  - Você nunca precisa acessar a Vercel nem o Supabase: faça push e avise o Adriano quando quiser publicar.
  - Confirme que "Confirm email" está desligado antes de testar o cadastro (pendente de conferência no painel).

### 2026-12-13 · S1 a S7 e X1 · Backend real com Supabase, encerramento com o motor e cenário de demonstração
- **Quem:** Adriano com Claude Code
- **Histórias:** H1 a H17
- **O que mudou:**
  - Migrações em `supabase/migrations/` com todas as tabelas de `modelo-dados.md`, RLS em todas e só `SELECT` para usuários logados. As escritas passam por funções `security definer` que conferem o papel em `perfis` (TD-18). O cadastro sempre cria `fornecedor`, por trigger.
  - Ações reais em `lib/servidor/real/`. As fachadas de `lib/servidor/acoes/` escolhem sozinhas: com `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, usam o Supabase; sem elas, os stubs (movidos para `lib/servidor/acoes/stub/acoes/`). Na Vercel, sem as variáveis, dá erro em vez de cair nos stubs.
  - `proxy.ts` protege `/comprador`, `/fornecedor` e `/compliance` pelo papel lido em `perfis`.
  - Encerramento sob leitura (`lib/servidor/encerramento.ts`): encerra as cotações vencidas, chama o motor (`lib/servidor/motor.ts`) por categoria e grava vencedores e alertas numa transação, sem trocar vencedor já decidido nem o status de triagem. Se o motor falhar, a análise fica pendente para a próxima leitura.
  - `npm run demo:restaurar` recria os usuários fictícios (senha de `DEMO_SENHA`) e o cenário: um R1, um R2 e um R3, todos Novo. Na nuvem, pede `-- --confirmar`.
  - `npm run motor:local` serve o motor em 127.0.0.1:8001; `api/motor/saude.py` responde `{"ok": true}` para conferir o deploy (0.2).
  - Chaves novas do Supabase: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY` (no lugar da `anon` e da `service_role`). Docs atualizados: TD-18, AGENTS, plano (0.3 com "Confirm email" desligado e `db push --remote`), design, modelo de dados e contrato.
  - Revisão independente feita; os ajustes estão na migração `ajustes_da_revisao`. Ficaram em aberto duas decisões: o alerta R1 único por fornecedor em várias categorias e o `encerrada_em` igual para cotações encerradas na mesma leitura.
- **Arquivos principais:** `supabase/`, `lib/servidor/real/`, `lib/servidor/encerramento.ts`, `lib/servidor/motor.ts`, `lib/servidor/demo/`, `proxy.ts`, `scripts/`, `tests/integracao/`
- **Testes:** `npm test` → 68 passed; `npm run test:integracao` (Supabase local no Docker) → 88 passed; `.venv/bin/python -m pytest` → 147 passed; `npm run lint`, `npx tsc --noEmit`, `npm run build` e `supabase db advisors` sem erros.
- **Impacto na outra trilha:**
  - Julia: o contrato ganhou a troca automática entre stub e real e os prefixos de rota (aprovado por você em 2026-12-13). Nenhuma assinatura mudou.
  - Crie as telas em `/comprador`, `/fornecedor` e `/compliance`, cada um com página raiz. `/`, `/login` e `/cadastro` são públicas.
  - No modo real, uma cotação encerrada pode aparecer por instantes sem vencedor (`vencedorId` nulo para o comprador, `resultado` nulo para o fornecedor), e as leituras podem demorar mais quando há cotações para encerrar.
  - Até receber o `.env.local`, tudo continua funcionando com os stubs.

### 2026-12-10 · 0.1 e 0.5 · Esqueleto Next.js e stubs das Server Actions
- **Quem:** Adriano com Claude Code
- **Histórias:** H1 a H17 (só os stubs; as ações reais vêm nas S2 a S7)
- **O que mudou:**
  - Projeto Next.js 16.5 (App Router, TypeScript, ESLint, sem Tailwind) com Vitest 5 e Testing Library. `npm install` uma vez; depois `npm run dev`, `npm test`, `npm run lint` e `npm run build`. Nesta versão, `middleware.ts` virou `proxy.ts` (documentos atualizados), e o `next dev` escreve sozinho um aviso no fim do AGENTS.md.
  - As 17 Server Actions do contrato existem como stubs em `lib/servidor/acoes/`, com tipos em `tipos.ts` e um cenário fictício (comprador Rafael Lima, compliance Marina Souza, fornecedores Alfa, Beta, Gama e Delta, alertas R1, R2 e R3).
- **Arquivos principais:** `package.json`, `vitest.config.mts`, `app/layout.tsx`, `app/page.tsx`, `lib/servidor/acoes/`, `tests/servidor/stubs.test.ts`, `docs/contrato-acoes.md`
- **Testes:** `npm test` → 45 passed; `.venv/bin/python -m pytest` → 146 passed; `npm run lint`, `npx tsc --noEmit` e `npm run build` sem erros.
- **Impacto na outra trilha:**
  - Julia: faça `git pull` e `npm install` antes de começar. A partir daqui, `app/` é seu (o layout e a página são placeholders).
  - Importe as ações de `lib/servidor/acoes/<grupo>.ts` e os tipos de `lib/servidor/acoes/tipos.ts`. Quando uma ação real ficar pronta, ela substitui o stub no mesmo arquivo, e a tela não muda.
  - No stub: entre com qualquer e-mail do cenário e qualquer senha (`errada` simula senha incorreta), ou pelos botões de demonstração. O CNPJ `11.111.111/1111-11` dá "CNPJ inválido". Para ver uma cotação encerrada, crie uma com prazo de poucos minutos.
  - O `contrato-acoes.md` ganhou os valores de status, o formato das listas e as mensagens extras de preenchimento. Precisa da sua aprovação.
  - Os stubs são só para uso local: não publique na Vercel.

### 2026-12-10 · Decisões da dupla: Claude Code, nuvem e demonstração
- **Quem:** Adriano com Claude Code
- **Histórias:** H17 (nova)
- **O que mudou:**
  - A Julia passa a usar o Claude Code, como o Adriano. As regras de git não mudam; abram a sessão dentro de `adriano-e-julia/projeto-final/`.
  - Supabase e Vercel em nuvem, no plano gratuito, em vez de banco local (TD-17). O projeto do Supabase fica na conta do Adriano, e só ele o configura; a Julia trabalha pelas Server Actions e recebe as chaves do `.env.local` uma vez, por canal privado.
  - Acesso de demonstração (H17): usuários fictícios criados pelo script `demo:restaurar` e botões de um clique na tela de login, com a senha só no servidor. O app publicado só tem dados fictícios.
- **Arquivos principais:** `AGENTS.md`, `CLAUDE.md`, `docs/prd.md`, `docs/contrato-acoes.md`, `docs/plano.md`, `docs/tradeoffs.md`, `docs/design.md`, `README.md`
- **Testes:** só documentação; nenhum teste afetado.
- **Impacto na outra trilha:** a F2 (tela de login) ganhou a seção "Acesso de demonstração", que usa as ações novas `listarAcessosDemo` e `entrarComoDemo` do contrato das ações. A Julia precisa aprovar essa mudança no contrato.

### 2026-12-10 · M7 · Endpoint do motor
- **Quem:** Adriano com Claude Code
- **Histórias:** nenhuma diretamente (infraestrutura para H9 a H13)
- **O que mudou:** `POST /api/motor/detectar` como Vercel Python Function, só com a biblioteca padrão. Segredo checado antes de tudo, em tempo constante e com falha fechada; limite de 1 MiB conferido antes de ler o corpo; timeout de leitura de 10 s; respostas 500, 401, 405, 411, 400, 413 e 422 conforme o contrato; log JSON por requisição com `correlation_id`, sem preços. `motor/contrato.py` converte o JSON do contrato v1 e recusa o que o contrato não prevê (datas fora de UTC, avaliação ausente ou que não seja string decimal, total acima do `bigint`). Uma revisão independente com entradas hostis encontrou quatro bugs, corrigidos com testes.
- **Arquivos principais:** `api/motor/detectar.py`, `motor/contrato.py`, `tests/motor/test_endpoint.py`, `tests/motor/test_contrato.py`, `tests/contrato/exemplo_v1.json`, `docs/contrato-motor.md`
- **Testes:** `.venv/bin/python -m pytest` → 146 passed in 0.18s. Ainda não testado no deploy real da Vercel nem em Python 3.12 (spike da tarefa 0.2).
- **Impacto na outra trilha:** nenhum nas telas. `tests/contrato/exemplo_v1.json` é zona compartilhada, mas o contrato do motor só é usado pelo backend; a Julia deve aprovar.

### 2026-12-10 · M6 · Fingerprint, análise e validação de entrada
- **Quem:** Adriano com Claude Code
- **Histórias:** H9, H12, H13
- **O que mudou:** `analisar(cotacoes)` define os vencedores, roda R1, R2 e R3 e devolve cada alerta com `fingerprint` (sha256). Depois da revisão independente: a R2 também corta o trecho onde um vencedor se repete; o fingerprint da R1 usa só regra e fornecedor (um alerta por fornecedor, atualizado a cada análise); o motor devolve o fingerprint no contrato; os modelos recusam entrada inválida com `ValueError`; a evidência da R1 virou `diferenca_media_na_faixa`. PRD, contrato do motor, design, trade-offs (TD-10) e AGENTS.md foram atualizados.
- **Arquivos principais:** `motor/analise.py`, `motor/fingerprint.py`, `motor/modelos.py`, `motor/regras/rodizio.py`, `tests/motor/test_analise.py`, `tests/motor/test_modelos.py`
- **Testes:** `.venv/bin/python -m pytest` → 67 passed in 0.08s. Ainda não rodado em Python 3.12 (fica para o spike de deploy).
- **Impacto na outra trilha:** nenhum nas telas. Os documentos compartilhados mudaram (PRD H12 e H13, contrato do motor); a Julia deve aprovar.

### 2026-12-10 · M5 · Regra R2, rodízio de vencedores
- **Quem:** Adriano com Claude Code
- **Histórias:** H12
- **O que mudou:** `detectar_rodizio` ordena as cotações por (encerramento, id), corta em trechos consecutivos com o mesmo grupo de participantes e gera alerta R2 quando o trecho tem 6 ou mais cotações, o grupo tem 3 ou mais fornecedores, nenhum vencedor se repete em sequência e todos venceram. As evidências trazem o tamanho do trecho, a sequência de vencedores e os limites usados.
- **Arquivos principais:** `motor/regras/rodizio.py`, `tests/motor/test_r2_rodizio.py`
- **Testes:** `.venv/bin/python -m pytest` → 38 passed in 0.05s
- **Impacto na outra trilha:** nenhum

### 2026-12-10 · M4 · Regra R1, proposta de cobertura
- **Quem:** Adriano com Claude Code
- **Histórias:** H11
- **O que mudou:** `detectar_cobertura` gera alerta R1 para o fornecedor que participou de 5 ou mais cotações, nunca venceu e ficou entre 5% e 20% acima do vencedor (extremos inclusos) em pelo menos 80% delas. As evidências trazem participações, quantas ficaram na faixa, a diferença média na faixa e os limites usados.
- **Arquivos principais:** `motor/regras/cobertura.py`, `tests/motor/test_r1_cobertura.py`
- **Testes:** `.venv/bin/python -m pytest` → 28 passed in 0.04s
- **Impacto na outra trilha:** nenhum

### 2026-12-10 · M3 · Regra R3, preços próximos demais
- **Quem:** Adriano com Claude Code
- **Histórias:** H10
- **O que mudou:** `detectar_precos_proximos` gera alerta R3 em cotações com 3 ou mais propostas e coeficiente de variação estritamente menor que 1% (desvio padrão populacional, em `Decimal`). As evidências trazem o CV com 6 casas, o número de propostas e os limites usados.
- **Arquivos principais:** `motor/regras/precos_proximos.py`, `tests/motor/test_r3_precos_proximos.py`
- **Testes:** `.venv/bin/python -m pytest` → 19 passed in 0.03s
- **Impacto na outra trilha:** nenhum

### 2026-12-10 · M1 + M2 · Modelos, limites e escolha do vencedor
- **Quem:** Adriano com Claude Code
- **Histórias:** H9
- **O que mudou:** o motor tem os limites fixos do PRD em `config.py`, os modelos (`Proposta`, `Cotacao`, `Alerta`, `Resultado`) e `definir_vencedor`: menor total, depois maior avaliação (sem avaliação fica atrás), depois última alteração mais antiga, depois menor id. Cotação com `vencedor_id` já fixado não é recalculada. Também foram criados o ambiente Python (`pyproject.toml`, `requirements-dev.txt`) e os helpers de teste.
- **Arquivos principais:** `motor/config.py`, `motor/modelos.py`, `motor/vencedor.py`, `tests/motor/`
- **Testes:** `.venv/bin/python -m pytest` → 11 passed in 0.02s
- **Impacto na outra trilha:** nenhum

## Registro: frontend (Julia)

### 2026-12-15 · Estabilização final, protótipo A/B e e-mail demonstrativo
- **Quem:** Julia com Codex
- **Histórias:** H8, H17
- **O que mudou:** o protótipo histórico passou a exibir as alternativas A e B lado a lado, identificando a Versão A como decisão adotada e a Versão B como alternativa explorada. A aplicação funcional continua exibindo apenas vitória ou não vitória ao fornecedor. O login passou a exibir, apenas visualmente, o e-mail fictício `example.com` do perfil demonstrativo, sem enviá-lo ao backend. O estado de carregamento foi alinhado entre protótipo e aplicação.
- **Arquivos principais:** `docs/prototipo/index.html`, `docs/prd.md`, `components/auth/FormLogin.tsx`, `lib/ui/perfisDemo.ts`, `tests/ui/auth.test.tsx`, `tests/ui/perfis-demo.test.ts`
- **Testes:** `npm.cmd test` → baseline desta etapa: 26 arquivos, 190 testes passando; `npm.cmd run lint` e `npm.cmd run build` concluídos sem erros.
- **Impacto na outra trilha:** nenhum contrato, Server Action, backend, banco, permissão ou regra de negócio foi alterado. Permanece pendente a validação do comportamento real do polling, encerramento e motor com Adriano.

### 2026-12-14 · Melhorias de UI/UX nos três perfis
- **Quem:** Julia com Claude Code
- **O que mudou:**
  - Marca: nova logo (escudo com três propostas e o lacre do vencedor), `app/icon.svg` e `app/favicon.ico` trocados.
  - Fornecedor: a proposta enviada abre só para leitura, com "Editar proposta" e "Cancelar edição" enquanto a cotação estiver aberta.
  - Comprador:
    - a linha inteira da cotação é clicável;
    - o resultado mostra a posição de cada proposta;
    - as cotações abertas, e as encerradas com o vencedor ainda em análise, são relidas a cada 30 s. A releitura pula enquanto há campo em foco, menu aberto ou aba escondida, e o estado dos formulários é preservado.
  - Compliance:
    - abas por status com contagem (uma só leitura de `listarAlertas`, com o status aplicado na tela);
    - legenda do significado de cada status;
    - cor e forma distintas por status (procedente em vinho, não no vermelho de erro);
    - aviso "Decisão salva: <status>" com a hora;
    - histórico em linha do tempo.
  - Geral: painel "Como funciona a disputa" nas três áreas (fluxo, critério do vencedor, R1 a R3 e resultado da triagem, em linguagem neutra).
  - Login: explicação de que a senha de demonstração não é exibida; o olho vale para a senha digitada.
- **Testes:** `npm test` → 22 arquivos, 184 passed; lint e build ok; telas conferidas no modo stub.
- **Pendências para o Adriano:**
  - Mostrar o e-mail nos acessos de demonstração exige incluir `email` em `listarAcessosDemo` (mudança de contrato, a combinar).
  - Conferir no modo real o custo da releitura a cada 30 s: cada leitura pode disparar o encerramento e esperar o motor.
  - A lista do fornecedor faz uma leitura de `obterCotacaoFornecedor` por cotação encerrada com proposta (já registrado).
  - Publicar com `npx vercel deploy --prod` depois do push.

### 2026-12-14 · Estado do frontend e próxima etapa
- **Quem:** Julia com Claude Code
- **Estado:** F1 a F8 entregues e enviados (último commit `242e8e0` em `aluno/adriano-e-julia`); 172 testes, lint e build ok. O deploy está pendente: é feito pelo Adriano. As limitações do stub e as pendências do ambiente real estão nas entradas abaixo.
- **Decisões aprovadas pela Julia:**
  - o login com perfil de demonstração preenche os campos só na aparência, e a senha nunca chega ao navegador;
  - o seletor do header mostra um só fornecedor e pede confirmação para sair de uma conta real;
  - a frase da landing page foi definida pela Julia;
  - os filtros usam só dados que as ações já entregam, sem status inventado.
- **Restrições mantidas:** só frontend (`app/`, `components/`, `lib/ui/`, `tests/ui/`); sem `supabase` nem `vercel`; nenhuma mudança de contrato, backend ou regra de negócio; push só com autorização.
- **Melhorias pedidas pela Julia (implementadas em 2026-12-14, ver a entrada acima):**
  - Fornecedor: botão explícito "Editar proposta" enquanto a cotação estiver aberta.
  - Comprador: linha inteira da cotação clicável; resultado e vencedor mais claros; acompanhamento com atualização automática das cotações abertas.
  - Compliance: navegação por status, retorno visível depois de salvar a decisão, legenda do significado de cada status com cores semânticas e histórico mais fácil de consultar.
  - Geral: explicar visualmente o fluxo da disputa, o critério do vencedor, as regras R1, R2 e R3 e o resultado da triagem.
  - Identidade: nova logo e novo favicon.
  - Login: mostrar o e-mail nos acessos de demonstração e permitir mostrar e ocultar a senha.
  - **Limitações:** o contrato (`listarAcessosDemo`) só entrega `id`, `rotulo` e `papel`, e diz que e-mail e senha de demonstração ficam no servidor. Mostrar o e-mail exige mudar o contrato (tarefa do Adriano), e a senha de demonstração nunca pode ser exibida. O olho continua funcionando para a senha digitada. A atualização automática é feita relendo a página de tempos em tempos, porque não há canal em tempo real no contrato.

### 2026-12-14 · F4 e F5 · Filtros por cards, busca e limpar nas listas
- **Quem:** Julia com Claude Code
- **Histórias:** H4, H5, H8
- **O que mudou:** os cards de indicadores do comprador (todas, abertas, encerradas, sem propostas) e do fornecedor (todos, pendentes, lacradas, enviadas, vencedoras, não vencedoras, encerradas) viraram filtros clicáveis, com busca textual, "Limpar filtros", contador e estado vazio. Vencedoras e não vencedoras usam o `resultado` de `obterCotacaoFornecedor`, lido só para as cotações encerradas em que o fornecedor enviou proposta; nenhum dado de concorrente é usado.
- **Arquivos principais:** `lib/ui/filtros.ts`, `components/ui/BarraFiltros.tsx`, `components/comprador/CotacoesFiltradas.tsx`, `components/fornecedor/ConvitesFiltrados.tsx`
- **Testes:** `npm test` → 19 arquivos, 172 passed; lint e build ok; filtros, busca e limpar conferidos no modo stub.
- **Impacto na outra trilha:** a lista do fornecedor faz uma leitura de `obterCotacaoFornecedor` por cotação encerrada com proposta. Com muitos convites, um campo `resultado` em `listarConvites` evitaria essas leituras (mudança de contrato, a combinar).

### 2026-12-14 · F1 a F8 · Telas dos três perfis, landing page e identidade branca e laranja
- **Quem:** Julia com Claude Code
- **Histórias:** H1, H2, H3, H4, H5, H6, H7, H8, H9, H13, H14, H15, H16, H17
- **O que mudou:** as telas do comprador (lista, nova cotação, detalhe aberto e encerrado, estrelas), do fornecedor (convites, proposta com prévia e total devolvido pela ação, resultado) e do compliance (fila com filtros, evidências R1/R2/R3 em linguagem neutra, triagem e histórico) usam as Server Actions do contrato. A página inicial virou landing page. O login tem olho na senha e um botão de perfis de demonstração: os campos são preenchidos só na aparência e a entrada é feita por `entrarComoDemo`, sem a senha chegar ao navegador. O header tem um seletor de usuário que troca de perfil por `entrarComoDemo` (só um fornecedor como atalho) e pede confirmação quando a conta atual não é de demonstração. Toda leitura fica em `<Suspense>`, com `connection()` antes das leituras que dependem do relógio.
- **Arquivos principais:** `app/`, `components/`, `lib/ui/`
- **Testes:** `npm test` → 18 arquivos, 164 passed (93 de tela); `npm run lint` sem avisos; `npm run build` ok. Fluxo completo conferido no modo stub: login (com senha errada e com perfil), cotação com prazo curto, propostas de dois fornecedores, encerramento com vencedor, estrelas e triagem Procedente com histórico.
- **Impacto na outra trilha:** nenhuma mudança em `lib/servidor/`, `proxy.ts`, `supabase/` ou `package.json`. Pronto para o deploy (`npx vercel deploy --prod`) quando a Julia aprovar.
- **Revisão dos commits:** os 13 commits (`32a267b` a `83eab88`) só mudam `app/`, `components/`, `lib/ui/`, `tests/ui/` e esta seção do `progresso.md`. Nenhum import de `lib/servidor/real/`, de `stub/` ou de `@supabase/*`, nenhum `process.env` ou `"use cache"` em tela, nenhum `.env*` e nenhum texto com "cartel", "fraude" ou "culpado".
- **Limitações do modo stub:** o `proxy.ts` não bloqueia rotas; o encerramento gera vencedor, mas nunca alerta novo; os alertas são fixos (`a-1` a `a-3`); qualquer senha diferente de `errada` entra; o estado volta ao início quando o `npm run dev` reinicia; os ids são curtos (`c-20`), e os reais são UUIDs.
- **Pendências para conferir com o Adriano no ambiente real:**
  - Permissões: uma rota de outro papel redireciona para a área do próprio papel, uma rota sem sessão vai para `/login`, o fornecedor não abre a URL de uma cotação para a qual não foi convidado, e o comprador só vê as próprias cotações.
  - Alertas automáticos: uma cotação encerrada pelo relógio ganha vencedor e alertas do motor na mesma leitura ou numa seguinte, com a espera coberta pelo carregamento, sem alerta duplicado e sem mudar o status de uma triagem já feita.
  - Cadastro dos perfis: um fornecedor novo entra com o perfil `fornecedor` e aparece na lista de convidados; comprador e compliance existem só pelo `demo:restaurar`. O PRD fala em "seed ou convite", mas não há fluxo de convite: ver isso em "Perguntas em aberto".
  - Demonstração: os botões só aparecem com `DEMO_HABILITADO=true`; a troca pelo seletor do header abre a área certa; o prazo enviado em UTC encerra no horário certo na Vercel.
  - Agendar com o Adriano o `demo:restaurar` e o horário das capturas do X2.

### 2026-12-11 · Protótipo · Protótipo navegável das telas
- **Quem:** Julia com Claude Code
- **Histórias:** H1, H2, H3, H4, H5 a H8, H9, H14, H15, H16, H17
- **O que mudou:** protótipo funcional em HTML único com os três perfis (comprador, fornecedor e compliance), acesso de demonstração com um clique e sem senha, avaliação de 1 a 5 estrelas na cotação encerrada e texto do desempate atualizado. Mensagens de erro iguais às do `contrato-acoes.md`, e a tabela de propostas só mostra campos que o contrato envia. É referência visual, não código do app.
- **Arquivos principais:** `docs/prototipo/index.html`
- **Testes:** sem suíte automatizada (não é código do app); fluxo conferido no navegador: demonstração, nova cotação, proposta, encerramento, estrelas e triagem com as mensagens do contrato, sem erros no console.
- **Impacto na outra trilha:** nenhum. Os dados fictícios do protótipo (Carla Mendes, Renata Lima, Fixa Brasil etc.) diferem dos stubs (`stub/dados.ts`); as telas reais vão usar os dos stubs.
