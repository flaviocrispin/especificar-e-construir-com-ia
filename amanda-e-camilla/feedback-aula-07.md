# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Amanda e Camilla · **Projeto:** Desapega Aí · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- **Spec da listagem de produtos** (`MVP 1.0/docs/specs/listagem-produtos/spec-listagem-de-produtos.md`). É a melhor spec da turma:
  - **Por quê** curto e ligado ao problema: "sem ela, um anúncio publicado não é visto por ninguém";
  - **4 jornadas** (J1 a J4), incluindo a de falha ("Algo não sai como esperado");
  - **mais de 20 critérios** em Dado/Quando/Então, com números concretos (10 produtos → vejo 8; 3 produtos → vejo 3);
  - **fora do escopo** separado em "outra spec do MVP", "Fase 2" e "não incluído";
  - a spec diz de forma explícita que rotas, dados e testes ficam no plano. Nenhuma decisão técnica escapou.
- Decisões que o PRD não tinha (vitrine com os 8 mais recentes, "Achados" sem paginação) ficaram registradas com data.
- Plano (`plano.md`) e tarefas (`task.md`) separados da spec, como pede o fluxo.
- O PRD foi dividido em MVP e Fase 2, como sugerido no feedback da Aula 04.

## O que falta

1. **A constituição é grande demais.** O `constitution.md` tem 487 linhas e 6 artigos. A aula pediu **3 a 5 princípios**. Hoje ele mistura princípios, a stack (React, Express, PostgreSQL), organização de pastas, nomenclatura e regras de log.
2. **A constituição contradiz o SDD.** O Art. 6.2 exige que toda spec traga "telas e rotas" e "dados: tabelas, migrações". Isso é plano, não especificação. Vocês contornaram bem, mandando esses itens para o plano na seção 10 da spec, mas a regra continua errada na constituição.
3. **Nomes e lugar dos arquivos.** A aula pedia `docs/spec.md` e `docs/constituicao.md`. Não é grave, mas a Aula 08 parte desses caminhos. Basta um `docs/spec.md` curto que aponte para as specs por funcionalidade.

## Recomendações didáticas

- **Separe princípio de padrão.** Um princípio vale para qualquer tarefa e cabe numa linha. Exemplos que já estão no documento de vocês:
  ```
  1. Toda regra de negócio tem pelo menos um teste.
  2. Nenhuma dependência nova sem justificativa no plano.
  3. Anúncio indisponível ou excluído nunca aparece para outras pessoas.
  4. Dado pessoal de quem anuncia (e-mail, WhatsApp, CEP) nunca aparece no card.
  5. O que está fora do escopo da spec não é implementado.
  ```
  A stack, as pastas e a nomenclatura podem ir para o `TechDesign` ou para um `CLAUDE.md`.
- **Corrijam o Art. 6.2.** Troquem "telas e rotas" e "tabelas e migrações" por "telas e quem pode acessar cada uma" e "dados pessoais envolvidos". O resto vai para o plano.

## Resumo

A spec é o exemplo que eu levaria para a turma: só o quê e o porquê, com critérios verificáveis. Falta enxugar a constituição para 3 a 5 princípios e tirar dela a exigência de detalhes técnicos na spec.
