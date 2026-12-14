# Plano de implementação

A dupla se divide entre **backend**, com o **Adriano**, e **frontend**, com a **Julia**. Cada pessoa revisa os commits da outra. As tarefas são pequenas, cada uma com um "pronto quando" verificável, e seguem **TDD** (teste vermelho, implementação verde, refatoração) e **SDD** (todo teste aponta para uma história do PRD).

| | Adriano (backend) | Julia (frontend) |
|---|---|---|
| Responsável por | Motor Python, Supabase (tabelas, RLS, seed), Server Actions, `proxy.ts` | Telas, componentes, formulários, navegação por perfil, formatação de valores e datas |
| Pastas | `motor/`, `api/motor/`, `tests/motor/`, `supabase/`, `lib/servidor/`, `proxy.ts`, `tests/servidor/` | `app/`, `components/`, `lib/ui/`, `tests/ui/` |
| Testes | `pytest` (motor) e Vitest (Server Actions e domínio) | Vitest com Testing Library (componentes e formatação) |
| Fronteiras que mantém | [`contrato-motor.md`](contrato-motor.md) e [`contrato-acoes.md`](contrato-acoes.md) | Consome [`contrato-acoes.md`](contrato-acoes.md) |

`docs/` e `tests/contrato/` são compartilhados: só mudam com os dois de acordo.

## Fase 0. Juntos, antes de dividir

| # | Tarefa | Pronto quando |
|---|---|---|
| 0.1 | Criar o esqueleto Next.js em `adriano-e-julia/projeto-final/`, com a pasta `motor/`, `pytest` e Vitest configurados | `npm run dev` sobe; `pytest` e `npm test` rodam (0 testes) |
| 0.2 | **Spike de deploy:** uma Python Function `/api/motor/saude` respondendo na Vercel ao lado do Next, publicada pela CLI (`npx vercel deploy --prod`) a partir de `adriano-e-julia/projeto-final`, porque o repositório do curso não pode ser ligado à Vercel | URL pública responde `{"ok": true}`. Se falhar, reabrir a TD-01. |
| 0.3 | Adriano cria o projeto no Supabase (plano Free) na conta dele, desliga "Confirm email" em Authentication (sem isso o cadastro não abre sessão, e e-mail está fora do escopo), faz `supabase link` e envia à Julia, por canal privado, os valores do `.env.local` (TD-17) | `npx supabase db push --remote` roda sem erro e o app local dos dois conecta no projeto da nuvem, sem a Julia acessar a conta |
| 0.4 | Congelar os dois contratos (`contrato-motor.md` e `contrato-acoes.md`) e criar `tests/contrato/exemplo_v1.json` | Os dois leram e aprovaram |
| 0.5 | Adriano cria os **stubs** de todas as Server Actions, com as assinaturas do contrato e dados fixos de exemplo | A Julia consegue montar qualquer tela sem banco |

Commits esperados: `chore: inicializa projeto next e motor python`, `chore(deploy): valida python function na vercel`, `docs(contrato): congela contratos do motor e das acoes`, `chore(acoes): cria stubs das server actions`.

## Trilha backend (Adriano)

### Motor de regras (Python, `pytest`)

| # | Tarefa | História | Pronto quando |
|---|---|---|---|
| M1 | Modelos (`dataclasses`) e `config.py` com os limites | nenhuma (infra) | Os tipos existem e os limites batem com o PRD |
| M2 | Vencedor com desempate (total, avaliação, última alteração, id) | H9 | Testes de menor total, empate e cotação sem propostas passando |
| M3 | R3, preços próximos | H10 | Testes do exemplo do PRD, CV = 0, 2 propostas e CV = 1% exato |
| M4 | R1, cobertura | H11 | Testes de 5 e 4 participações, extremos de 5% e 20% e fornecedor que já venceu |
| M5 | R2, rodízio (`groupby` com `frozenset`) | H12 | Testes de rodízio perfeito, repetição, troca de grupo, grupo de 2 e entrada fora de ordem |
| M6 | Fingerprint e montagem das evidências | H13 | O mesmo histórico gera os mesmos fingerprints e as evidências incluem os limites usados |
| M7 | Endpoint `/api/motor/detectar`: segredo, validação de versão e tamanho, logs | nenhuma (infra) | Teste com `exemplo_v1.json` passando; retorno 401 sem segredo e 422 com versão errada |

### Banco e Server Actions (Supabase, Vitest)

| # | Tarefa | História | Pronto quando |
|---|---|---|---|
| S1 | Migrações: tabelas, constraints e **RLS**; o papel de comprador e compliance é definido pelo `npm run demo:restaurar` (X1), sem senhas no repositório, em vez de um `seed.sql` | H2, H5, H8, H15 | `supabase db push` aplica tudo no projeto da nuvem e o roteiro manual de RLS (abaixo) passa, automatizado em `tests/integracao/rls.test.ts` contra o Supabase local (TD-18) |
| S2 | `cadastrarFornecedor`, `entrar`, `sair`, `obterSessao`, `listarAcessosDemo`, `entrarComoDemo`, validador de CNPJ e `proxy.ts` por papel | H1, H2, H17 | Testes do CNPJ e das ações passando; rota de outro papel é bloqueada; com `DEMO_HABILITADO` desligado, `listarAcessosDemo` devolve `[]` e `entrarComoDemo` é recusada |
| S3 | `criarCotacao`, `listarCategorias`, `listarFornecedores` e as consultas do comprador | H3, H4 | Testes de validação (prazo, quantidade, mínimo de convidados) passando |
| S4 | `salvarProposta` com `calcularTotal`, `listarConvites`, `obterCotacaoFornecedor` | H5 a H8 | Teste do exemplo do PRD (R$ 128,80) passando; edição após o prazo recusada pelo banco |
| S5 | `processarPendentes()` integrado ao motor (depende de M7) | H9, H13 | Prazo vencido gera vencedor e alertas; rodar duas vezes não duplica nada |
| S6 | `listarAlertas`, `obterAlerta`, `mudarStatusAlerta` com histórico | H14, H15 | Mudar o status sem justificativa é recusado e o histórico é gravado |
| S7 | Tabela `avaliacoes` com RLS, `avaliarFornecedor` e média por categoria enviada ao motor | H9, H16 | Testes de nota fora de 1 a 5, cotação já avaliada e média 5, 4, 3 → 4,00 passando |

Enquanto M7 não fica pronta, a S5 usa um stub que devolve `tests/contrato/exemplo_v1.json`.

Escopos de commit: `motor`, `db`, `auth`, `cotacao`, `proposta`, `encerramento`, `compliance`.

#### Roteiro manual de RLS (S1)
Com um usuário de cada papel, conferir:
- [ ] Um fornecedor não convidado não lê a cotação.
- [ ] Um fornecedor não lê a proposta de outro.
- [ ] Um fornecedor não escreve na proposta depois do prazo.
- [ ] O comprador não lê propostas de cotação aberta.
- [ ] O comprador e o fornecedor não leem `alertas`.
- [ ] Ninguém altera o próprio `papel`.

## Trilha frontend (Julia)

Todas as telas chamam apenas as Server Actions do contrato. Até a ação real ficar pronta, a tela usa o stub da tarefa 0.5.

| # | Tarefa | História | Pronto quando |
|---|---|---|---|
| F1 | Layout base, navegação por papel e `lib/ui/formatar.ts` (centavos ↔ `R$`, datas em `America/Sao_Paulo`) | H2 | Testes de formatação passando (incluindo `12880` → `R$ 128,80` e `"128,80"` → `12880`) |
| F2 | Telas de login e de cadastro do fornecedor, com erro exibido junto ao campo, e a seção "Acesso de demonstração" no login | H1, H2, H17 | Teste de componente: "CNPJ inválido" aparece sob o campo quando a ação devolve esse erro; a seção de demonstração some quando `listarAcessosDemo` devolve `[]` |
| F3 | Comprador: formulário de nova cotação (itens dinâmicos, seleção de convidados) | H3 | Teste de componente: adicionar e remover itens; erros do contrato exibidos por campo |
| F4 | Comprador: lista de cotações e detalhe (aberta mostra só a contagem; encerrada mostra propostas e vencedor) | H4, H9 | Os dois estados renderizados a partir dos dados do stub |
| F5 | Fornecedor: lista de convites e formulário de proposta (editável até o prazo, bloqueado depois) | H5, H6, H7 | Teste de componente: formulário desabilitado com cotação encerrada; total exibido é o devolvido pela ação |
| F6 | Fornecedor: resultado da cotação ("venceu" ou "não venceu"), sem dados de concorrentes | H8 | Tela verificada com o stub nos dois resultados |
| F7 | Compliance: fila com filtros, detalhe do alerta com evidências e triagem com justificativa | H13, H14, H15 | Teste de componente: justificativa exigida para Descartado e Procedente; textos neutros |
| F8 | Comprador: avaliação de 1 a 5 estrelas na cotação encerrada | H16 | Teste de componente: estrelas só aparecem em cotação encerrada, com vencedor e sem avaliação |

Escopos de commit: `ui-auth`, `ui-comprador`, `ui-fornecedor`, `ui-compliance`.

O frontend nunca calcula o total oficial, nunca decide o papel do usuário e nunca esconde um dado como forma de controle de acesso. Essas três coisas são do backend.

## Fase final. Juntos

| # | Tarefa | Responsável | Pronto quando |
|---|---|---|---|
| X1 | Cenário de demonstração: script `npm run demo:restaurar` que cria os usuários fictícios (comprador, compliance e fornecedores, com a senha de `DEMO_SENHA`) pela API de administração do Supabase e recria o histórico fictício que dispara exatamente R1, R2 e R3 | Adriano | Rodar o script duas vezes deixa o mesmo estado; ao processar, surgem os 3 alertas esperados; nenhum dado real nem senha no repositório |
| X2 | Teste ponta a ponta manual do fluxo completo com o seed, nos três perfis | Julia | Roteiro executado sem erro, com capturas de tela |
| X3 | Revisão cruzada final e `docs/revisao.md` (pelo menos 3 decisões contra o agente) | Os dois | Relatório com a saída do `pytest` e do Vitest colada |
| X4 | README no formato Diátaxis | Julia | Uma pessoa de fora roda o projeto em menos de 5 minutos |
| X5 | Conferência do checklist de entrega do laboratório | Os dois | Todos os itens marcados |

## Fluxo de trabalho da dupla

- O branch base da dupla é `aluno/adriano-e-julia` (padrão do repositório do curso). A `main` do curso nunca recebe commits.
- Os dois trabalham direto nesse branch, sem branches de tarefa nem PR. Os dois usam o Claude Code e seguem a seção "Git e GitHub" do `AGENTS.md`.
- Nenhum commit sem confirmação da pessoa. Depois da confirmação, a ordem é sempre: `git pull --rebase --autostash origin aluno/adriano-e-julia`, atualizar `docs/progresso.md`, `git add`, `git commit`, `git push`.
- Revisão cruzada: no início de cada sessão, cada pessoa lê no GitHub os commits que a outra enviou desde a última vez e registra o que discordar em `docs/revisao.md`.
- Cada pessoa edita só as pastas da sua coluna na tabela do início. Se uma tarefa exigir mudar a pasta da outra pessoa ou um contrato, combine com ela antes de commitar.
- Antes de cada execução autônoma do agente, respondam as cinco perguntas do laboratório. O padrão: "pronto" é o critério de aceite da tarefa, a verificação é a suíte de testes, o alcance são as pastas da pessoa, a parada é a tarefa concluída ou um teste que não passa após 3 tentativas, e o resultado é um commit confirmado pela pessoa e registrado em `docs/progresso.md`.
- A trilha backend tem mais tarefas. Se o backend atrasar, a Julia pode assumir a X1 (seed) depois de terminar a F7, com revisão do Adriano.
