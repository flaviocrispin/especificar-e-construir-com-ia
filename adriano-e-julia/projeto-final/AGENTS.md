# AGENTS.md

Contexto para qualquer agente de código (Claude, Codex, Cursor, Copilot e outros) que trabalhe neste repositório. Leia este arquivo inteiro antes de qualquer tarefa.

## Onde o projeto vive

Este projeto fica dentro do repositório do curso (`flaviocrispin/especificar-e-construir-com-ia`), no branch `aluno/adriano-e-julia`, na pasta `adriano-e-julia/projeto-final/`. **Essa pasta é a raiz do projeto.** Todos os caminhos deste arquivo são relativos a ela. Nunca edite arquivos fora de `adriano-e-julia/` (nem o `README.md`, o `.gitignore` ou o `.github/` da raiz).

## Estado atual

**Fase de planejamento. Ainda não existe código.** Não crie código, dependências ou arquivos de configuração até que uma tarefa de `docs/plano.md` seja atribuída explicitamente.

## O que é o projeto

Uma aplicação web de cotações B2B (laboratório ADA e Mercado Eletrônico) em que:
- o **comprador** cria cotações e convida fornecedores;
- o **fornecedor** envia propostas seladas, editáveis até o prazo;
- ao encerrar, um **motor de regras** analisa o histórico da categoria e gera **alertas de possível conluio** (R1 cobertura, R2 rodízio, R3 preços próximos);
- o **compliance**, e somente ele, faz a triagem dos alertas.

## Fontes da verdade (em ordem de precedência)

1. `docs/constituicao.md`: regras do projeto.
2. `docs/prd.md`: o quê e por quê; histórias e critérios de aceite; fora do escopo.
3. `docs/design.md`: arquitetura, RLS e alternativas; detalhes em `docs/modelo-dados.md` e `docs/contrato-motor.md` (contrato do motor v1).
4. `docs/tradeoffs.md`: decisões tomadas (TD-xx) e por quê.
5. `docs/plano.md`: tarefas, dono de cada tarefa e "pronto quando".

Se o código e os documentos divergirem, **os documentos vencem**. Se os documentos forem ambíguos ou contraditórios, **pare e pergunte**. Não invente a resposta: registre a dúvida em "Perguntas em aberto" no PRD.

## Stack

- **App:** Next.js (App Router) com TypeScript, na Vercel. Testes com **Vitest**.
- **Motor:** Python 3, pacote `motor/`, exposto como Vercel Python Function em `/api/motor/*`. Testes com **pytest**.
- **Dados e auth:** Supabase (Postgres, Auth com e-mail e senha, RLS). Migrações em `supabase/migrations/`.

## Estrutura planejada

```
app/                  # rotas Next: (auth)/, comprador/, fornecedor/, compliance/      [Pessoa B]
lib/                  # domínio TS: dinheiro, cnpj, supabase, processarPendentes        [Pessoa B]
supabase/             # migrations/ e seed.sql                                         [Pessoa B]
tests/app/            # Vitest                                                         [Pessoa B]
motor/                # Python puro: modelos, config, vencedor, regras/r1|r2|r3        [Pessoa A]
api/motor/            # adaptador HTTP fino do motor                                   [Pessoa A]
tests/motor/          # pytest                                                         [Pessoa A]
tests/contrato/       # exemplo_v1.json: contrato compartilhado                        [A + B]
docs/                 # PRD, design, trade-offs, plano, constituição, revisão          [A + B]
```

**Zonas de propriedade:** um agente trabalhando para a Pessoa A não edita arquivos da Pessoa B, e vice-versa. `docs/` e `tests/contrato/` só mudam com a aprovação das duas. Isso evita conflitos entre funcionalidades desenvolvidas em paralelo.

## Comandos (a criar na Fase 0)

```bash
npm run dev            # app local
npm test               # Vitest
pytest -q              # motor
supabase start         # banco local
supabase db reset      # aplica migrações e seed
```

## Fluxo obrigatório por tarefa (TDD + SDD)

1. Identifique a tarefa em `docs/plano.md` e as histórias (H#) do PRD que ela cobre.
2. Escreva o teste a partir do critério de aceite **Dado/Quando/Então**, com o valor esperado calculado à mão. Rode e confirme que **falha**.
3. Implemente o mínimo para passar.
4. Refatore com os testes verdes.
5. Rode a suíte inteira da sua zona.
6. Faça os commits em Conventional Commits (veja abaixo) e abra um PR para revisão humana.

## Regras de domínio que não podem ser quebradas

Cópia resumida de `docs/prd.md` (Premissas) e `docs/tradeoffs.md`, mantida aqui para o agente não precisar adivinhar. Em caso de divergência, o PRD vence. Quem mudar um limite atualiza os dois arquivos no mesmo commit.

- Dinheiro em **centavos inteiros** (`int` ou `bigint`). **Nunca `float`**. Percentual e CV usam `Decimal` no motor.
- O total da proposta é **recalculado no servidor**: Σ(quantidade × preço unitário) + frete.
- **Vencedor:** menor total; empate vai para a última alteração mais antiga. Calculado **só no motor**.
- **Limites fixos** em `motor/config.py`, idênticos aos do PRD. Não os torne configuráveis.
- **CV** com `statistics.pstdev` (populacional). A R3 exige ≥ 3 propostas e CV **< 1%**, estritamente.
- **R1:** a faixa de 5% a 20% **inclui os extremos**, com ≥ 5 participações, ≥ 80% delas na faixa e nunca ter vencido.
- **R2:** ordenar por `encerrada_em` (desempate por `id`); trechos consecutivos com o mesmo `frozenset` de participantes; ≥ 6 cotações; grupo com ≥ 3 fornecedores; nenhum vencedor repetido em sequência; todos venceram.
- "Participar" é **ter enviado proposta**. Cotações sem vencedor ficam fora da detecção.
- Alertas são deduplicados por `fingerprint` e o reprocessamento **nunca** altera o status de triagem.
- Textos de alerta são **neutros** ("indício", "padrão compatível com"). Nunca "cartel", "fraude" ou "culpado".

## Segurança (checagem obrigatória em todo PR)

- O papel vem da tabela `perfis`, **nunca** de `user_metadata` nem do cliente. O cadastro público só cria `fornecedor`.
- Toda tabela nova nasce com RLS habilitada e política explícita.
- A `SUPABASE_SERVICE_ROLE_KEY` só é usada em `processarPendentes()`, no servidor.
- O motor exige o header `X-Motor-Secret`. Nenhum segredo em `NEXT_PUBLIC_*`, em logs ou no repositório.
- Os logs não contêm preços, CNPJ nem e-mail, apenas IDs e o `correlation_id`.

## Contrato entre motor e app

Definido em `docs/contrato-motor.md`, versão 1. Qualquer mudança exige: subir `versao`, atualizar o `docs/contrato-motor.md`, o `tests/contrato/exemplo_v1.json` (ou criar o `_v2`) e os dois lados, no **mesmo PR**, aprovado pelas duas pessoas.

## Commits e branches

- Conventional Commits: `tipo(escopo): descrição no imperativo, em português`.
- Tipos: `feat`, `fix`, `test`, `refactor`, `docs`, `chore`.
- Escopos: `motor`, `db`, `auth`, `cotacao`, `proposta`, `encerramento`, `compliance`, `contrato`, `deploy`.
- No TDD, o commit `test(...)` vem antes do `feat(...)`.
- Branch base da dupla: `aluno/adriano-e-julia`. **Nunca** commitar na `main` do repositório do curso.
- Branches de tarefa saem da base: `feat/motor-<tarefa>` ou `feat/app-<tarefa>`, e voltam para `aluno/adriano-e-julia` por PR. O merge é humano.

## Fora do escopo: rejeite se surgir

R4 (supressão), ML ou score de risco, limites configuráveis, multi-tenant, importação de JSON/CSV, integração com Mercado Eletrônico ou Sefaz, e-mail e notificações, leilão ou lances, compra dividida por item, prazo de entrega, múltiplas moedas, pedido, NF e pagamento, dashboards e gráficos, app móvel, bloqueio automático de fornecedor.

Dependências pesadas sem necessidade (pandas, numpy, scikit-learn, ORMs) também ficam fora: o motor usa só a biblioteca padrão.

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
