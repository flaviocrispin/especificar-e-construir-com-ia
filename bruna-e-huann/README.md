# TraceBot — Laboratório final de Bruna e Huann

**Disciplina Especificar e Construir com IA** · dezembro de 2026

No laboratório, especificamos e construímos o **TraceBot**, o Assistente de regras do AuditTrace: um chatbot **somente leitura** que explica as regras de auditoria (R01–R04 e as referências da ISO/IEC 27001:2022) **sempre citando a fonte**. Ele abre num painel flutuante em todas as telas e responde com RAG (busca híbrida e Gemini). Sem chave de API, continua funcionando em modo básico.

O AuditTrace já existia (Projeto Integrador). O trabalho do laboratório é só o TraceBot, do PRD ao código e aos testes.

> **Comece por aqui:** [README do laboratório](./auditTrace/README.md), organizado nas 4 formas de documentação (tutorial, guias práticos, referência e explicação).

## Os 8 entregáveis

| # | Entregável | Onde está |
| :- | :--- | :--- |
| 1 | Spec | [`docs/spec.md`](./docs/spec.md) |
| 2 | Design | [`docs/design.md`](./docs/design.md), a partir do [PRD](./docs/prd.md) |
| 3 | Protótipo | [HTML exportado do Claude Design](<./docs/prototipo/Protótipo agent flutuante — Assistente de regras.html>) e o [prompt usado](./docs/prototipo/prompt-claude-design-assistente-flutuante.md) |
| 4 | Plano | [`docs/plano.md`](./docs/plano.md) e [`docs/tarefas.md`](./docs/tarefas.md), sob a [constituição](./docs/constituicao.md) |
| 5 | Código e testes | [`auditTrace/src/backend/src/features/agent/`](./auditTrace/src/backend/src/features/agent/) e [`auditTrace/src/frontend/src/features/agent/`](./auditTrace/src/frontend/src/features/agent/), com os testes escritos antes do código |
| 6 | README | [`auditTrace/README.md`](./auditTrace/README.md) |
| 7 | Commits | Esta branch (`aluno/bruna-e-huann`). Todos os commits a partir de `919892e` (16/12, 15h50) seguem o padrão Conventional Commits. Os 15 anteriores fora dele (12 commits do início, de 09/12 a 16/12, e 3 merges) ficaram no histórico, porque corrigi-los exigiria reescrever uma branch compartilhada |
| 8 | Revisão | [`docs/revisao.md`](./docs/revisao.md) (rejeitado, corrigido e aceito com ressalva, com a saída dos testes) e a [matriz de rastreabilidade](./docs/agent-acceptance-traceability.md) |

## Rodar em 2 minutos

Requer Node.js 24.19.0 e npm 11. Na pasta `auditTrace/`:

```bash
npm install
npm run dev:backend:demo   # terminal 1: API em modo demonstrativo
npm run dev:frontend       # terminal 2: interface
```

Abra [http://localhost:5173/dashboard](http://localhost:5173/dashboard) e clique na Trace, no canto inferior direito. Para ligar a IA (Gemini) e para rodar os testes (`npm test`), siga o [tutorial do README](./auditTrace/README.md#1-tutorial-a-primeira-conversa-com-o-tracebot).

## O que há nesta pasta

| Pasta ou arquivo | Conteúdo |
| :--- | :--- |
| [`auditTrace/`](./auditTrace/) | A aplicação: o AuditTrace com o TraceBot |
| [`docs/`](./docs/) | Os documentos do ciclo SDD do TraceBot |
| [`aula-03/`](./aula-03/) | PRD, design e protótipo do exercício da Aula 03 (carrinho), anterior ao laboratório |
| [`feedback-laboratorio.md`](./feedback-laboratorio.md), [`feedback-aula-04.md`](./feedback-aula-04.md), [`feedback-aula-07.md`](./feedback-aula-07.md) | Feedbacks do professor |
