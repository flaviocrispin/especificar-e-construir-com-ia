# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Ana e Lívia · **Projeto:** Calculadora de Frete por Faixa de CEP e Peso · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- Nada da Aula 07 até 16/12. O branch não tem commits da dupla desde 14/12.
- No fork da Lívia, o **PR #7** (aberto em 15/12) registra a alternativa de sobreposição escolhida. É a pendência da Aula 04, não a entrega da Aula 07.

## O que falta

1. **`projeto-final/docs/spec.md`** no formato SDD.
2. **`projeto-final/docs/constituicao.md`** com 3 a 5 princípios.

## Recomendações didáticas

- **O PRD de vocês já é um bom ponto de partida**, porque é enxuto. Usem o prompt da aula:
  ```
  Escreva uma especificação em docs/spec.md para a funcionalidade
  "Calculadora de frete por faixa de CEP e peso". Use @docs/prd.md e as
  decisões do protótipo (sobreposição de faixas). Inclua: Por quê,
  Jornadas do usuário, Critérios de sucesso (Dado/Quando/Então) e Fora do
  escopo. NÃO inclua decisões técnicas (banco, framework, endpoints,
  bibliotecas). Se faltar informação, pergunte antes de escrever.
  ```
- **Critérios com números.** Uma calculadora de frete pede limites exatos: CEP no início e no fim da faixa, peso igual ao limite, faixas que se sobrepõem.
- **Constituição curta**, por exemplo:
  ```
  1. Toda regra de cálculo do frete tem teste com o valor calculado à mão.
  2. Faixas de CEP nunca se sobrepõem sem uma regra de desempate escrita.
  3. Nenhuma dependência nova sem justificativa no plano.
  ```

## Resumo

A entrega da Aula 07 não foi feita. A spec e a constituição são a entrada da Aula 08. Aproveitem para concluir o PR #7 da Aula 04.
