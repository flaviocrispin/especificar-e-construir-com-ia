# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Ana e Lívia · **Projeto:** Calculadora de Frete por Faixa de CEP e Peso · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- Nada da Aula 07 até 16/12. O único commit da dupla depois de 14/12 é o do PR #7, da Aula 04.
- O **PR #7** (fork da Lívia, mergeado em 16/12) fechou a pendência da Aula 04: registra a alternativa de sobreposição escolhida (A, na linha), a prioridade da faixa cadastrada por último e os critérios 1.5 a 1.7 e 4.8 no PRD. Não é a entrega da Aula 07.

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

A pendência da Aula 04 foi resolvida (PR #7, mergeado), mas a entrega da Aula 07 não foi feita. A spec e a constituição são a entrada da Aula 08. As decisões de sobreposição que vocês acabaram de registrar no PRD já são bons critérios para a spec.
