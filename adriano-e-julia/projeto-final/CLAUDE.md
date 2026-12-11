# CLAUDE.md

@AGENTS.md

As regras acima valem para todos os agentes. Abaixo estão só as instruções específicas do Claude Code.

## Como trabalhar neste repositório

- Comece cada sessão perguntando, se ainda não estiver claro, **qual tarefa de `docs/plano.md`** será feita e **para quem**: Adriano (backend) ou Julia (frontend). Isso define as pastas que podem ser editadas.
- Para tarefas com mais de um arquivo, use o **plan mode** e mostre o plano antes de editar.
- Siga o ciclo TDD visivelmente: mostre o teste falhando (saída do `pytest` ou do Vitest) antes de implementar.
- Ao terminar uma tarefa, use um subagente revisor, sem o contexto da implementação, para conferir: critérios de aceite cobertos, nenhum item fora do escopo, regras de segurança do AGENTS.md respeitadas.
- Não faça commit nem push sem confirmação explícita. Depois da confirmação, siga à risca a seção "Git e GitHub" do AGENTS.md: `git pull --rebase --autostash`, atualização de `docs/progresso.md`, `git add`, `git commit`, `git push`. O Adriano e a Julia usam o Claude Code no mesmo branch, então ele muda entre uma sessão e outra.
- Nunca leia nem imprima o conteúdo de `.env*`.
- Numa sessão para a Julia, não rode comandos `supabase` nem scripts que escrevem no banco, e não peça acesso à conta do Supabase: isso é do Adriano (ver "Supabase é da conta do Adriano" no AGENTS.md).

## Registro para `docs/revisao.md`

Quando a pessoa rejeitar ou corrigir uma sugestão sua, ofereça uma linha pronta para `docs/revisao.md` nas seções **Rejeitado**, **Corrigido** ou **Aceito com ressalva**, com o motivo.
