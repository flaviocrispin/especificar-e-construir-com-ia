# CLAUDE.md

@AGENTS.md

As regras acima valem para todos os agentes. Abaixo estão só as instruções específicas do Claude Code.

## Como trabalhar neste repositório

- Comece cada sessão perguntando, se ainda não estiver claro, **qual tarefa de `docs/plano.md`** será feita e **para qual pessoa** (A ou B). Isso define a zona de propriedade.
- Para tarefas com mais de um arquivo, use o **plan mode** e mostre o plano antes de editar.
- Siga o ciclo TDD visivelmente: mostre o teste falhando (saída do `pytest` ou do Vitest) antes de implementar.
- Ao terminar uma tarefa, use um subagente revisor, sem o contexto da implementação, para conferir: critérios de aceite cobertos, nenhum item fora do escopo, regras de segurança do AGENTS.md respeitadas.
- Não faça commit, push ou merge sem pedido explícito. Ao commitar, use Conventional Commits com o escopo da tarefa.
- Nunca leia nem imprima o conteúdo de `.env*`.

## Registro para `docs/revisao.md`

Quando a pessoa rejeitar ou corrigir uma sugestão sua, ofereça uma linha pronta para `docs/revisao.md` nas seções **Rejeitado**, **Corrigido** ou **Aceito com ressalva**, com o motivo.
