# Plano de implementação

A dupla se divide **por camada**: a **Pessoa A** cuida do motor Python e a **Pessoa B** da aplicação Next.js com Supabase. Cada pessoa revisa os PRs da outra. As tarefas são pequenas, cada uma com um "pronto quando" verificável, e seguem **TDD** (teste vermelho, implementação verde, refatoração) e **SDD** (todo teste aponta para uma história do PRD).


## Fase 0. Juntos, antes de dividir

| # | Tarefa | Pronto quando |
|---|---|---|
| 0.1 | Criar o esqueleto Next.js em `adriano-e-julia/projeto-final/`, com a pasta `motor/` e `pytest` configurados | `npm run dev` sobe e `pytest` roda (0 testes) |
| 0.2 | **Spike de deploy:** uma Python Function `/api/motor/saude` respondendo na Vercel ao lado do Next, com o *Root Directory* da Vercel apontando para `adriano-e-julia/projeto-final` | URL pública responde `{"ok": true}`. Se falhar, reabrir a TD-01. |
| 0.3 | Criar o projeto no Supabase e configurar a CLI local | `supabase start` sobe localmente |
| 0.4 | Congelar o contrato do motor v1 (`docs/contrato-motor.md`) e criar `tests/contrato/exemplo_v1.json` | Os dois leram e aprovaram o arquivo de exemplo |

Commits esperados: `chore: inicializa projeto next e motor python`, `chore(deploy): valida python function na vercel`, `docs(contrato): congela contrato do motor v1`.

## Trilha A. Motor de regras (Python, `pytest`)

| # | Tarefa | História | Pronto quando |
|---|---|---|---|
| A1 | Modelos (`dataclasses`) e `config.py` com os limites | nenhuma (infra) | Os tipos existem e os limites batem com o PRD |
| A2 | Vencedor com desempate | H9 | Testes de menor total, empate e cotação sem propostas passando |
| A3 | R3, preços próximos | H10 | Testes do exemplo do PRD, CV = 0, 2 propostas e CV = 1% exato |
| A4 | R1, cobertura | H11 | Testes de 5 e 4 participações, extremos de 5% e 20% e fornecedor que já venceu |
| A5 | R2, rodízio (`groupby` com `frozenset`) | H12 | Testes de rodízio perfeito, repetição, troca de grupo, grupo de 2 e entrada fora de ordem |
| A6 | Fingerprint e montagem das evidências | H13 | O mesmo histórico gera os mesmos fingerprints e as evidências incluem os limites usados |
| A7 | Endpoint `/api/motor/detectar`: segredo, validação de versão e tamanho, logs | nenhuma (infra) | Teste com `exemplo_v1.json` passando; retorno 401 sem segredo e 422 com versão errada |

Ordem dos commits em cada tarefa:
```
test(motor): <comportamento esperado>
feat(motor): <implementação>
refactor(motor): <se houver>
```

## Trilha B. Aplicação (Next.js, Supabase, Vitest)

| # | Tarefa | História | Pronto quando |
|---|---|---|---|
| B1 | Migrações: tabelas, constraints e **RLS**, com seed de comprador e compliance | H2, H5, H8, H15 | `supabase db reset` aplica tudo e o roteiro manual de RLS (abaixo) passa |
| B2 | Cadastro do fornecedor com validação de CNPJ (Vitest), login e redirecionamento por papel | H1, H2 | Testes do validador de CNPJ passando e os três papéis caem nos painéis certos |
| B3 | Comprador cria cotação, itens e convites | H3 | Testes de validação (prazo, quantidade, mínimo de convidados) passando |
| B4 | Fornecedor vê convites e envia ou edita proposta; total calculado no servidor | H5, H6, H7 | Testes de `calcularTotal` (exemplo do PRD) passando; edição após o prazo recusada pelo banco |
| B5 | `processarPendentes()` integrado ao motor (depende de A7) | H9, H13 | Prazo vencido gera vencedor e alertas; rodar duas vezes não duplica nada |
| B6 | Telas pós-encerramento: comprador vê propostas, fornecedor vê só o resultado | H4, H8 | Os dois cenários verificados manualmente com o seed |
| B7 | Painel de compliance: filtros, detalhe e triagem com justificativa e histórico | H14, H15 | Mudar o status sem justificativa é recusado e o histórico é gravado |

Enquanto A7 não fica pronta, a B5 usa um *stub* que devolve `tests/contrato/exemplo_v1.json`.

Escopos de commit da Trilha B: `db`, `auth`, `cotacao`, `proposta`, `encerramento`, `compliance`.

### Roteiro manual de RLS (B1)
Com um usuário de cada papel, conferir:
- [ ] Um fornecedor não convidado não lê a cotação.
- [ ] Um fornecedor não lê a proposta de outro.
- [ ] Um fornecedor não escreve na proposta depois do prazo.
- [ ] O comprador não lê propostas de cotação aberta.
- [ ] O comprador e o fornecedor não leem `alertas`.
- [ ] Ninguém altera o próprio `papel`.

## Fase final. Juntos

| # | Tarefa | Pronto quando |
|---|---|---|
| F1 | Seed de demonstração que dispara exatamente R1, R2 e R3 | Ao rodar o processamento, surgem os 3 alertas esperados |
| F2 | Revisão cruzada final e `docs/revisao.md` (pelo menos 3 decisões contra o agente) | Relatório com a saída do `pytest` e do Vitest colada |
| F3 | README no formato Diátaxis | Uma pessoa de fora roda o projeto em menos de 5 minutos |
| F4 | Conferência do checklist de entrega do laboratório | Todos os itens marcados |

## Fluxo de trabalho da dupla

- O branch base da dupla é `aluno/adriano-e-julia` (padrão do repositório do curso). A `main` do curso nunca recebe commits.
- Branches curtas saem da base: `feat/motor-r3`, `feat/app-proposta`, etc.
- Um PR por tarefa para `aluno/adriano-e-julia`, revisado pela outra pessoa. O merge é decisão humana.
- **Zonas de propriedade:** a Pessoa A edita só `motor/`, `api/motor/` e `tests/motor/`. A Pessoa B edita só `app/`, `lib/`, `supabase/` e `tests/app/`. `docs/` e `tests/contrato/` só mudam com as duas de acordo.
- Antes de cada execução autônoma do agente, respondam as cinco perguntas do laboratório. O padrão: "pronto" é o critério de aceite da tarefa, a verificação é a suíte de testes, o alcance é a zona da pessoa, a parada é a tarefa concluída ou um teste que não passa após 3 tentativas, e o resultado é um PR revisado pela outra pessoa.
