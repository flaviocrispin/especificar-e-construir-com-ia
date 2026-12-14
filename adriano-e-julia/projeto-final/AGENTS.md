# AGENTS.md

Contexto para qualquer agente de código (Claude, Codex, Cursor, Copilot e outros) que trabalhe neste repositório. Leia este arquivo inteiro antes de qualquer tarefa.

## Onde o projeto vive

Este projeto fica dentro do repositório do curso (`flaviocrispin/especificar-e-construir-com-ia`), no branch `aluno/adriano-e-julia`, na pasta `adriano-e-julia/projeto-final/`. **Essa pasta é a raiz do projeto.** Todos os caminhos deste arquivo são relativos a ela. Nunca edite arquivos fora de `adriano-e-julia/` (nem o `README.md`, o `.gitignore` ou o `.github/` da raiz).

## Estado atual

**Backend pronto; frontend em andamento.** O motor Python (M1 a M7), o banco com RLS (S1), as Server Actions reais (S2 a S7), o cenário de demonstração (X1) e o deploy (0.2 e 0.3) estão entregues. As telas (F1 a F8) e a fase final (X2 a X5) estão em andamento. Veja `docs/progresso.md` para o que já foi entregue. Não crie código, dependências ou arquivos de configuração fora de uma tarefa de `docs/plano.md` atribuída explicitamente.

## O que é o projeto

O **Bid Shield** é uma aplicação web de cotações B2B (laboratório ADA e Mercado Eletrônico) em que:
- o **comprador** cria cotações e convida fornecedores;
- o **fornecedor** envia propostas seladas, editáveis até o prazo;
- ao encerrar, um **motor de regras** analisa o histórico da categoria e gera **alertas de possível conluio** (R1 cobertura, R2 rodízio, R3 preços próximos);
- o **compliance**, e somente ele, faz a triagem dos alertas.

## Fontes da verdade (em ordem de precedência)

1. `docs/constituicao.md`: regras do projeto.
2. `docs/prd.md`: o quê e por quê; histórias e critérios de aceite; fora do escopo.
3. `docs/design.md`: arquitetura, RLS e alternativas; detalhes em `docs/modelo-dados.md`, `docs/contrato-motor.md` (motor ↔ backend) e `docs/contrato-acoes.md` (backend ↔ frontend).
4. `docs/tradeoffs.md`: decisões tomadas (TD-xx) e por quê.
5. `docs/plano.md`: tarefas, dono de cada tarefa (Adriano ou Julia) e "pronto quando".
6. `docs/progresso.md`: o que já foi entregue e quando. Leia antes de começar, para não refazer nada.

Se o código e os documentos divergirem, **os documentos vencem**. Se os documentos forem ambíguos ou contraditórios, **pare e pergunte**. Não invente a resposta: registre a dúvida em "Perguntas em aberto" no PRD.

## Stack

- **App:** Next.js (App Router) com TypeScript, na Vercel. Testes com **Vitest** (e Testing Library no frontend).
- **Motor:** Python 3, pacote `motor/`, exposto como Vercel Python Function em `/api/motor/*`. Testes com **pytest**.
- **Dados e auth:** Supabase em nuvem, plano Free, um único projeto compartilhado pela dupla (TD-17). Postgres, Auth com e-mail e senha, RLS. Migrações em `supabase/migrations/`.

## Estrutura planejada

```
app/                  # rotas e telas: (auth)/, comprador/, fornecedor/, compliance/   [Julia, frontend]
components/           # componentes de interface                                      [Julia, frontend]
lib/ui/               # formatação de dinheiro e datas, utilitários de tela           [Julia, frontend]
tests/ui/             # Vitest + Testing Library                                      [Julia, frontend]
lib/servidor/         # Server Actions, domínio (dinheiro, cnpj), processarPendentes  [Adriano, backend]
proxy.ts              # proteção de rotas por papel (o antigo middleware.ts)          [Adriano, backend]
supabase/             # migrations/ e config.jsonc (sem seed: ver demo:restaurar)       [Adriano, backend]
tests/servidor/       # Vitest das Server Actions e do domínio                        [Adriano, backend]
motor/                # Python puro: modelos, config, vencedor, regras/r1|r2|r3       [Adriano, backend]
api/motor/            # adaptador HTTP fino do motor                                  [Adriano, backend]
tests/motor/          # pytest                                                        [Adriano, backend]
pyproject.toml        # configuração do pytest (Python ≥ 3.12)                       [Adriano, backend]
requirements-dev.txt  # pytest; o motor não tem dependências de runtime               [Adriano, backend]
tests/contrato/       # exemplo_v1.json: contrato do motor                            [compartilhado]
docs/                 # PRD, design, contratos, trade-offs, plano, progresso          [compartilhado]
```

**Zonas de propriedade:** o **Adriano** cuida do **backend** e a **Julia** do **frontend**. Um agente trabalhando para um não edita as pastas do outro. `docs/` e `tests/contrato/` só mudam com a aprovação dos dois. Isso evita conflitos entre funcionalidades desenvolvidas em paralelo.

**Supabase é da conta do Adriano, e só ele mexe nele.** Toda configuração e mudança no projeto do Supabase é tarefa do backend: painel, migrações, RLS, configurações de Auth, chaves, usuários, `supabase link`, `supabase db push` e `npm run demo:restaurar`. O trabalho da Julia nunca depende de acesso à conta:
- O frontend só fala com o backend pelas Server Actions de `docs/contrato-acoes.md`. Se uma tela precisa de um dado que nenhuma ação entrega, isso vira uma mudança no contrato e uma tarefa do backend, nunca uma configuração feita pela Julia no Supabase.
- O Adriano entrega uma única vez, por canal privado e fora do Git, os valores do `.env.local` que a Julia precisa para rodar o app localmente, e reenvia se alguma chave mudar.
- Um agente trabalhando para a Julia **nunca** roda comandos `supabase`, `npm run demo:restaurar` nem scripts que escrevem no banco, e nunca pede acesso à conta. Se a tarefa parecer exigir isso, pare e explique por que é uma tarefa do backend.

**A Vercel também é da conta do Adriano, e só ele publica.** O projeto `bid-shield` (https://bid-shield-cotacoes.vercel.app) não está ligado ao GitHub, porque o repositório é do curso: um push **não** publica nada sozinho, e o plano gratuito não permite dar acesso ao projeto a outra pessoa.
- Para publicar, o Adriano traz o branch e roda `npx vercel deploy --prod` na pasta do projeto. Sem `--prod`, gera uma URL de prévia que não mexe no site principal.
- As variáveis de ambiente da Vercel são as do `.env.local`, menos `MOTOR_URL`: lá o app chama o motor pelo próprio domínio. O `.vercelignore` impede que `.env*`, testes e documentos subam.
- Um agente trabalhando para a Julia **nunca** roda comandos `vercel` nem pede acesso à conta. Quando uma tela estiver pronta para ir ao ar, ela faz push e avisa o Adriano.

**Fronteira entre frontend e backend:** as Server Actions descritas em `docs/contrato-acoes.md`, implementadas em `lib/servidor/acoes/` (reais com as chaves do Supabase, stubs sem elas). O frontend importa as funções de lá e os tipos de `lib/servidor/acoes/tipos.ts`. O frontend não importa nada de `lib/servidor/` além dessas ações, não acessa o Supabase diretamente e não chama o motor. Em especial, o frontend nunca calcula o total oficial da proposta, nunca decide o papel do usuário e nunca esconde um dado como forma de controle de acesso.

## Comandos

Next.js 16.5, React 19 e Vitest 5, com versões exatas no `package.json`. Antes de escrever código Next.js, leia o guia correspondente em `node_modules/next/dist/docs/`: esta versão é mais nova do que a maioria dos agentes conhece (por exemplo, `middleware.ts` virou `proxy.ts`, e `cookies()` é assíncrono).

```bash
npm install            # uma vez, e sempre que o package.json mudar
npm run dev            # app local em localhost:3000
npm test               # Vitest: tests/servidor (node) e tests/ui (jsdom), sem Docker
npm run lint           # ESLint
npm run build          # build de produção, que também confere os tipos
.venv/bin/python -m pytest   # motor (crie antes: python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt)
npx supabase start -x imgproxy,mailpit,studio,edge-runtime,logflare,vector,realtime,storage-api,supavisor
                       # só o Adriano: Supabase local no Docker, só para os testes (TD-18)
npx supabase migration up           # só o Adriano: aplica no banco local as migrações novas
npm run test:integracao             # só o Adriano: RLS, ações reais e encerramento contra o Supabase local
npm run motor:local                 # motor em 127.0.0.1:8001 (MOTOR_URL=http://127.0.0.1:8001/api/motor/detectar)
npx supabase link --project-ref <ref>   # só o Adriano, uma vez
npx supabase db push --remote           # só o Adriano: aplica no projeto da nuvem as migrações novas (CLI v3)
npm run demo:restaurar                  # só o Adriano: recria usuários e cenário fictícios (na nuvem, com -- --confirmar)
npx vercel deploy --prod                # só o Adriano: publica em bid-shield-cotacoes.vercel.app (sem --prod: prévia)
```

## Fluxo obrigatório por tarefa (TDD + SDD)

1. Identifique a tarefa em `docs/plano.md` e as histórias (H#) do PRD que ela cobre.
2. Escreva o teste a partir do critério de aceite **Dado/Quando/Então**, com o valor esperado calculado à mão. Rode e confirme que **falha**.
3. Implemente o mínimo para passar.
4. Refatore com os testes verdes.
5. Rode a suíte inteira da sua zona.
6. Peça confirmação para commitar e siga a seção "Git e GitHub" (pull, registro de progresso, add, commit, push).

## Regras de domínio que não podem ser quebradas

Cópia resumida de `docs/prd.md` (Premissas) e `docs/tradeoffs.md`, mantida aqui para o agente não precisar adivinhar. Em caso de divergência, o PRD vence. Quem mudar um limite atualiza os dois arquivos no mesmo commit.

- Dinheiro em **centavos inteiros** (`int` ou `bigint`). **Nunca `float`**. Percentual e CV usam `Decimal` no motor.
- O total da proposta é **recalculado no servidor**: Σ(quantidade × preço unitário) + frete.
- **Vencedor:** menor total → maior avaliação na categoria (sem avaliação fica atrás) → última alteração mais antiga → menor `fornecedor_id`. Calculado **só no motor**, e nunca recalculado para cotação que já tem `vencedor_id`.
- **Limites fixos** em `motor/config.py`, idênticos aos do PRD. Não os torne configuráveis.
- **CV** com `statistics.pstdev` (populacional). A R3 exige ≥ 3 propostas e CV **< 1%**, estritamente.
- **R1:** a faixa de 5% a 20% **inclui os extremos**, com ≥ 5 participações, ≥ 80% delas na faixa e nunca ter vencido.
- **R2:** ordenar por `encerrada_em` (desempate por `id`); trechos consecutivos com o mesmo `frozenset` de participantes, cortados também onde um vencedor se repete em sequência; ≥ 6 cotações; grupo com ≥ 3 fornecedores; todos venceram no trecho.
- "Participar" é **ter enviado proposta**. Cotações sem vencedor ficam fora da detecção.
- O acesso de demonstração (`listarAcessosDemo`, `entrarComoDemo`) só funciona com `DEMO_HABILITADO=true` e usa o mesmo login do Supabase de um usuário normal: as permissões vêm de `perfis` e da RLS, nunca do botão clicado.
- Alertas são deduplicados pelo `fingerprint` calculado no motor, dentro da mesma categoria (na R1, só regra + fornecedor: um alerta R1 por fornecedor em cada categoria) e o reprocessamento **nunca** altera o status de triagem.
- O motor recusa entrada inválida (data sem fuso, total não positivo, fornecedor repetido, `vencedor_id` fora das propostas, avaliação fora de 1 a 5, id repetido) com `ValueError` que diz o campo.
- Textos de alerta são **neutros** ("indício", "padrão compatível com"). Nunca "cartel", "fraude" ou "culpado".

## Segurança (checagem obrigatória antes de todo commit)

- O papel vem da tabela `perfis`, **nunca** de `user_metadata` nem do cliente. O cadastro público só cria `fornecedor`.
- Toda tabela nova nasce com RLS habilitada e política explícita.
- A chave secreta (`SUPABASE_SECRET_KEY`, a antiga `service_role`) só é usada em `processarPendentes()`, no servidor, e no script `npm run demo:restaurar`. O navegador só recebe `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- O banco é **compartilhado e está na internet**. Nunca rode `supabase db reset` nem apague dados no projeto da nuvem; só aplique migrações novas com `npx supabase db push --remote`. Não crie migração que apague tabela com dados sem combinar com a outra pessoa.
- Nenhuma senha vai para o repositório, que é público. Os usuários fictícios de demonstração (H17) são criados pelo script `npm run demo:restaurar` com a senha da variável `DEMO_SENHA`; o botão de demonstração entra pelo servidor, e a senha nunca chega ao navegador.
- O app publicado só tem dados fictícios. O acesso de demonstração fica aberto a quem tiver a URL enquanto `DEMO_HABILITADO=true`.
- Chaves ficam no `.env.local` de cada pessoa (nunca commitado) e nas variáveis de ambiente da Vercel. Quem gera e distribui as chaves é o Adriano.
- O motor exige o header `X-Motor-Secret`. Nenhum segredo em `NEXT_PUBLIC_*`, em logs ou no repositório.
- Os logs não contêm preços, CNPJ nem e-mail, apenas IDs e o `correlation_id`.

## Contratos

- **Motor ↔ backend:** `docs/contrato-motor.md`, versão 1. Os dois lados são do Adriano. Mudança exige subir `versao` e atualizar o documento, o `tests/contrato/exemplo_v1.json` (ou criar o `_v2`) e os dois lados no mesmo commit.
- **Backend ↔ frontend:** `docs/contrato-acoes.md`, versão 1. Mudança de assinatura, campo ou mensagem de erro exige atualizar o documento no mesmo commit, com aprovação do Adriano e da Julia combinada antes do push.

## Git e GitHub (obrigatório para todo agente)

O Adriano e a Julia usam o **Claude Code**, cada um na própria máquina e no mesmo branch. As duas sessões seguem exatamente estas regras.

### Branch único da dupla

- Todo o trabalho acontece direto no branch `aluno/adriano-e-julia`. Não crie branches de tarefa nem abra PR.
- **Nunca** faça commit ou push na `main` do repositório do curso.
- Antes de começar uma tarefa, confira o branch (`git branch --show-current`) e traga o que a outra pessoa enviou:

```bash
git pull --rebase --autostash origin aluno/adriano-e-julia
```

### Quando commitar

O agente **nunca** commita por conta própria. A sequência é:

1. Terminar a implementação e rodar a suíte inteira da zona da pessoa (`pytest -q` e/ou `npm test`).
2. Mostrar à pessoa o resultado dos testes e o que mudou, e perguntar se pode commitar.
3. Esperar uma confirmação explícita ("pode commitar", "sim, commita"). Sem ela, parar aqui. Silêncio ou "ok, legal" não contam.

Uma implementação só é considerada **validada** quando os três passos acima foram cumpridos.

### Sequência obrigatória depois da confirmação

Sempre nesta ordem, sem pular etapas:

```bash
# 1. Trazer as alterações da outra pessoa ANTES de qualquer commit
git pull --rebase --autostash origin aluno/adriano-e-julia

# 2. Registrar a evolução em docs/progresso.md (ver "Registro de progresso" abaixo)

# 3. Adicionar só os arquivos da tarefa (nunca "git add ." na raiz do repositório)
git add <arquivos da tarefa> docs/progresso.md

# 4. Commitar em Conventional Commits
git commit -m "tipo(escopo): descrição"

# 5. Enviar
git push origin aluno/adriano-e-julia
```

`--rebase` mantém o histórico linear, sem commits de merge. `--autostash` guarda as alterações locais durante o pull e as devolve no final.

### Se algo der errado

- **Conflito no pull:** pare e mostre os arquivos em conflito para a pessoa. Nunca resolva um conflito descartando a alteração da outra pessoa. Conflito em arquivo da zona da outra pessoa só é resolvido com ela.
- **Push recusado** (alguém enviou algo entre o pull e o push): repita o passo 1 e tente o push de novo.
- **Proibido:** `git push --force`, `git reset --hard`, `git rebase -i`, apagar ou reescrever commits já enviados, e `git add` de `.env*`.

### Mensagens de commit

- Conventional Commits: `tipo(escopo): descrição no imperativo, em português`.
- Tipos: `feat`, `fix`, `test`, `refactor`, `docs`, `chore`.
- Escopos do backend: `motor`, `db`, `auth`, `acoes`, `cotacao`, `proposta`, `encerramento`, `compliance`.
- Escopos do frontend: `ui-auth`, `ui-comprador`, `ui-fornecedor`, `ui-compliance`.
- Escopos compartilhados: `contrato`, `deploy`, `progresso`.
- No TDD, o commit `test(...)` vem antes do `feat(...)`. Se a pessoa confirmar os dois de uma vez, faça os dois commits em sequência, depois de um único pull, e um único push no final.

### Registro de progresso

O arquivo `docs/progresso.md` mostra em que pé está o projeto e o que mudou em cada entrega. Ele é atualizado **em toda implementação validada**, no passo 2 da sequência acima, e vai no mesmo push.

- Atualize a linha da tarefa na tabela de status da sua trilha (backend ou frontend).
- Adicione uma entrada no **topo** da seção de registro da sua trilha, seguindo o modelo do próprio arquivo.
- Edite só a tabela e a seção da sua trilha. Isso evita conflito com a outra pessoa.
- Não registre nada que ainda não foi validado. O registro descreve o que foi entregue, não o que se pretende fazer.

## Fora do escopo: rejeite se surgir

R4 (supressão), ML ou score de risco, limites configuráveis, multi-tenant, importação de JSON/CSV, integração com Mercado Eletrônico ou Sefaz, e-mail e notificações, leilão ou lances, compra dividida por item, prazo de entrega, múltiplas moedas, pedido, NF e pagamento, dashboards e gráficos, app móvel, bloqueio automático de fornecedor.

O motor começa só com a biblioteca padrão. Uma dependência nova (numpy, pandas, etc.) só entra com uma medição que mostre ganho real de desempenho, registrada em `docs/tradeoffs.md`, porque cada pacote aumenta o tamanho da função na Vercel e o tempo de *cold start*.

Quando você (agente) propuser algo dessa lista e a pessoa recusar, isso vira uma entrada de `docs/revisao.md`. Não insista.

## Quando parar e perguntar

- O critério de aceite não cobre o caso que você está implementando.
- Um teste precisaria ser afrouxado ou apagado para passar.
- A tarefa exige editar fora da sua zona de propriedade.
- A mudança altera o contrato, o modelo de dados ou uma política de RLS.
- Três tentativas seguidas falharam no mesmo teste.

## Glossário

| Termo | Significado |
|---|---|
| Cotação | Pedido de preço do comprador para itens de uma categoria, com prazo |
| Convite | Autorização de um fornecedor para ver uma cotação e enviar proposta |
| Proposta | Preços unitários de todos os itens mais o frete; selada até o prazo |
| Encerramento | Passagem do prazo; define o vencedor e dispara a detecção |
| Grupo | Conjunto de fornecedores que enviaram proposta numa cotação |
| Alerta | Indício gerado por uma regra, com evidências numéricas |
| Triagem | Status do alerta: Novo, Em análise, Descartado ou Procedente |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
