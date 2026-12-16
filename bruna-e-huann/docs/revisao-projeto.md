# Revisão — AuditTrace: Assistente de regras (`/agent`)

## Rejeitado
- O agente propôs que o assistente respondesse perguntas fora da base usando
  conhecimento geral. Viola o CA3.1 (recusar fora da base); removido.

## Corrigido
- A cota era debitada mesmo quando o provedor dava timeout. Corrigido para não
  debitar (CA6.5), com teste.
- A citação mostrava o nome do arquivo da base, e não o rótulo da regra (CA1.2).

## Aceito com ressalva
- O agente usou `sessionStorage` para as conversas. Mantido, porque o PRD pede
  que elas sumam ao fechar a aba (CA5.2).

## Evidência
Executado em `bruna-e-huann/auditTrace/src/backend`, em 16/12/2026. Trecho real da
saída, com os testes relacionados à revisão e o resumo do runner:

```text
$ npm test
> test
> node --test "src/**/*.test.js"

✔ returns the standard refusal without calling the LLM when retrieval has no match (31.8507ms)
✔ returns 504 on timeout, aborts the provider, and releases session and IP reservations (73.0178ms)
✔ provider errors do not debit the session question quota (165.0296ms)
✔ maps cited source IDs to trusted frontmatter labels and retrieved text (1.9584ms)
ℹ tests 132
ℹ suites 0
ℹ pass 132
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 9559.6785
```
