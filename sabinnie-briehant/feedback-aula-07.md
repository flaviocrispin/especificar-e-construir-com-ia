# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Sabinnie e Briehant · **Projeto:** Radar de Aderência de Prospects com IA · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- Em 16/12 vieram 5 commits, todos ainda da Aula 03 e da Aula 04:
  - PRD com score de dados públicos e fluxo em 2 telas;
  - design alinhado ao novo modelo de pontuação;
  - protótipo com filtros, ranking e dossiê;
  - **alternativas A e B** (score parcial × proporcional), com a decisão da pergunta em aberto 4;
  - **roteiro do teste de clique**.
- Com isso, as pendências da Aula 04 (alternativas e teste de clique) estão quase fechadas. Falta registrar o resultado do teste de clique, e não só o roteiro.

## O que falta

1. **`docs/spec.md`** no formato SDD. O arquivo que existiu com esse nome em 14/12 virou o `prd.md`.
2. **`docs/constituicao.md`** com 3 a 5 princípios.

## Recomendações didáticas

- **Partam do PRD que vocês acabaram de revisar**, com o prompt da aula:
  ```
  Escreva uma especificação em docs/spec.md para a funcionalidade
  "Radar de Aderência de Prospects". Use @docs/prd.md e as decisões do
  protótipo (alternativa escolhida para o score). Inclua: Por quê,
  Jornadas do usuário, Critérios de sucesso (Dado/Quando/Então) e Fora do
  escopo. NÃO inclua decisões técnicas (banco, framework, endpoints,
  bibliotecas, modelo de IA). Se faltar informação, pergunte antes de
  escrever.
  ```
- **Cuidado com o score:** a fórmula do score é regra de negócio e entra na spec. Qual API pública consultar e como guardar o resultado é plano.
- **Um princípio importante para um produto com IA:**
  ```
  A IA explica e resume; o score é calculado por regra, com dados públicos e fonte citada.
  ```

## Resumo

Vocês fecharam boa parte da Aula 04, mas a entrega da Aula 07 (spec e constituição) não foi feita. Ela é a entrada da Aula 08.
