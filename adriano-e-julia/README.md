# Adriano e Julia

Artefatos da dupla no módulo **Especificar e Construir com IA**.

| Pasta | Conteúdo |
|---|---|
| [`aula-03/`](aula-03/) | Mini design doc de exemplo: salvar carrinho |
| [`projeto-final/`](projeto-final/) | Laboratório da Aula 10: **Bid Shield**, detector de conluio em cotações |

## Projeto final

Uma aplicação web de cotações B2B em que compradores convidam fornecedores, os fornecedores enviam propostas seladas e um motor de regras aponta indícios de conluio (proposta de cobertura, rodízio de vencedores e preços próximos demais) para a área de compliance analisar.

**Publicado em:** https://bid-shield-cotacoes.vercel.app (por enquanto só a página inicial; as telas entram com a trilha do frontend).

### Status (atualizado em 14/12/2026)

| Parte | Responsável | Situação |
|---|---|---|
| Motor de regras em Python (M1 a M7): vencedor, R1 cobertura, R2 rodízio, R3 preços próximos e endpoint `/api/motor/detectar` | Adriano | Pronto |
| Banco no Supabase (S1): tabelas, RLS em todas, escrita só por funções que conferem o papel | Adriano | Pronto, aplicado na nuvem |
| Server Actions reais (S2 a S7): sessão, cadastro, cotação, proposta, encerramento com o motor, compliance e avaliação, com troca automática para os stubs sem as chaves | Adriano | Pronto |
| Cenário de demonstração (X1): `npm run demo:restaurar` gera exatamente um R1, um R2 e um R3 | Adriano | Pronto, criado na nuvem |
| Deploy (0.2 e 0.3): Supabase `bid-shield` e Vercel `bid-shield` | Adriano | Pronto |
| Telas (F1 a F8): login, cotações, propostas, painel do compliance e avaliação | Julia | Em andamento ([protótipo](projeto-final/docs/prototipo/index.html)) |
| Fase final (X2 a X5): teste ponta a ponta, revisão, README Diátaxis e checklist | Os dois | A fazer |

Testes do backend: 152 no `pytest` (motor), 71 no `npm test` (servidor, sem Docker) e 95 no `npm run test:integracao` (RLS e ações reais contra um Supabase local no Docker). O detalhe de cada entrega está no [registro de progresso](projeto-final/docs/progresso.md).

| Documento | Descrição |
|---|---|
| [PRD](projeto-final/docs/prd.md) | Objetivos, contexto, premissas, histórias com critérios de aceite e fora do escopo |
| [Design](projeto-final/docs/design.md) | Arquitetura, RLS, encerramento e alternativas |
| [Modelo de dados](projeto-final/docs/modelo-dados.md) | Tabelas e campos do Supabase |
| [Contrato das ações](projeto-final/docs/contrato-acoes.md) | Server Actions: fronteira entre frontend e backend |
| [Contrato do motor](projeto-final/docs/contrato-motor.md) | Formato da chamada entre a aplicação e o motor de regras |
| [Trade-offs](projeto-final/docs/tradeoffs.md) | Registro das decisões técnicas, com ganhos e perdas |
| [Plano](projeto-final/docs/plano.md) | Tarefas divididas entre backend (Adriano) e frontend (Julia) |
| [Constituição](projeto-final/docs/constituicao.md) | Regras do projeto |
| [Progresso](projeto-final/docs/progresso.md) | Status de cada tarefa e registro do que mudou em cada entrega |
| [AGENTS.md](projeto-final/AGENTS.md) | Contexto para agentes de IA |
| [Enunciado](projeto-final/docs/referencia/10_Laboratorio_miniaplicacao.md) | Enunciado do laboratório (material do curso) |

**Stack:** Next.js 16 e TypeScript na Vercel, motor de regras em Python (Vercel Python Function), Supabase (Postgres, Auth e RLS).

## Como trabalhar com os agentes

Os dois usam o Claude Code. Abram a sessão **dentro de `adriano-e-julia/projeto-final/`**, para que ele carregue o `CLAUDE.md`, que importa o `AGENTS.md`. As regras de git estão na seção "Git e GitHub" do `AGENTS.md`.
