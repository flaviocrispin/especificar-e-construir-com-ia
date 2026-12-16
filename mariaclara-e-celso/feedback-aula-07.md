# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Maria Clara e Celso · **Projeto:** Organizador de Prazos da Faculdade · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- **`docs/spec.md` reescrita em 15/12** (SPEC-001, visão de prazos por urgência), mais `plan.md` e `tasks.md`.
- **Critérios bons** em Dado/Quando/Então, com um "agora" fixo e os limites testados:
  - virada de mês e de ano (CA9);
  - fevereiro sem dia 29 (CA10);
  - desempate por matéria (CA28).
- **Regras dos grupos** (Atrasadas, Hoje, Próximos 7 dias) bem definidas, com tabela do tempo relativo.
- **Perguntas em aberto** registradas em vez de inventadas ("venceu há 0 minutos?").

## O que falta

1. **Não há constituição.** Falta o `docs/constituicao.md` com 3 a 5 princípios.
2. **A spec está cheia de decisões técnicas**, que é o erro que a aula pedia para evitar:
   - nomes de campos e código: `dueAt`, `done == False`;
   - "lógica pura", "a função não altera a lista", "não chama `datetime.now`, `print` nem `open`";
   - "`datetime` com fuso horário", "`ValueError`";
   - no fora do escopo: `prazos.json`, `--agora`, `--arquivo`, `datas.ler_data`, "função `formatar`".
3. **Não há "Por quê" nem jornadas.** A frase "a estudante vê o que precisa entregar agora sem consultar SIGAA, Moodle, Classroom e WhatsApp" é o começo do porquê. Falta desenvolvê-lo e descrever a jornada da estudante.

## Recomendações didáticas

- **Façam a dinâmica "isso é o quê ou o como?" frase por frase.** Exemplo:
  - ❌ "Só entram entregas pendentes (`done == False`)."
  - ✅ "Só entram entregas que a estudante ainda não marcou como concluídas."
  - ❌ "O cálculo é interrompido com `ValueError`."
  - Isso vai para o `plan.md`: para a estudante, o "agora" sempre tem fuso.
- **Constituição a partir do que vocês já seguem:**
  ```
  1. Toda regra de negócio tem pelo menos um teste.
  2. O cálculo dos grupos não depende do relógio nem do arquivo.
  3. Os horários são sempre os da Bahia.
  4. Nenhuma dependência nova sem justificativa no plano.
  ```
- **Uma jornada curta basta:** a estudante abre a visão de manhã, vê "2 atrasadas, 1 para hoje", resolve a atrasada e a marca como concluída.

## Resumo

Os critérios e as regras dos grupos estão muito bem pensados. Mas o documento é um plano disfarçado de spec, sem por quê nem jornadas, e falta a constituição.
