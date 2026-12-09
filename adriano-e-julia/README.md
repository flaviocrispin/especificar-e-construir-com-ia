# Adriano e Julia

Artefatos da dupla no módulo **Especificar e Construir com IA**.

| Pasta | Conteúdo |
|---|---|
| [`aula-03/`](aula-03/) | Mini design doc de exemplo: salvar carrinho |
| [`projeto-final/`](projeto-final/) | Laboratório da Aula 10: **Detector de Conluio em Cotações** |

## Projeto final

Uma aplicação web de cotações B2B em que compradores convidam fornecedores, os fornecedores enviam propostas seladas e um motor de regras aponta indícios de conluio (proposta de cobertura, rodízio de vencedores e preços próximos demais) para a área de compliance analisar.

**Status:** fase de planejamento, ainda sem código.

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

**Stack prevista:** Next.js e TypeScript na Vercel, motor de regras em Python, Supabase (Postgres, Auth e RLS).

## Como trabalhar com os agentes

O Adriano usa o Claude Code e a Julia usa o Codex. Abram o agente **dentro de `adriano-e-julia/projeto-final/`**, para que ele carregue o `AGENTS.md` (o Codex lê esse arquivo e o Claude Code lê o `CLAUDE.md`, que importa o `AGENTS.md`). As regras de git estão na seção "Git e GitHub" do `AGENTS.md`.
