# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Gustavo e Franciele · **Projeto:** FechaTurno · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- **`projeto-final/docs/spec.md`**, uma das melhores specs da turma:
  - **Por quê** com números reais: desgaste de R$ 0,27/km contra R$ 0,15/km de gasolina na moto de um de vocês;
  - **5 jornadas** narradas com uma persona (Ana, entregadora) e valores que dão um "atingiu" e um "abaixo" no mesmo turno;
  - **critérios S1.1 a S7.5** em Dado/Quando/Então, cada um ligado ao critério do PRD ou à decisão do `revisao.md`;
  - **fora do escopo** separado em "fica para depois" e "não faz parte do produto".
- **Separaram o que do como:** a spec diz que "é só de produto" e manda o técnico para `spec-tecnica.md`. É exatamente a dinâmica "especificação ou plano?" da aula.
- O plano (`plano.md`) tem tarefas com dono, verificação e ordem.

## O que falta

1. **Não há constituição.** Falta o `docs/constituicao.md` com 3 a 5 princípios. Ele é entrada da Aula 08.
2. **Pequenos vazamentos:**
   - os critérios citam "spec técnica P4/P5/P6/P7", e a spec de produto não deveria depender da técnica;
   - S5.3 fala em "abrir o endereço de um turno de outra pessoa"; melhor "tentar abrir um turno de outra pessoa".
3. **Ordem das seções:** a seção 7 (melhorias de 15/12) ficou depois do fora do escopo. Movam para antes.

## Recomendações didáticas

- **Escrevam a constituição a partir do que vocês já praticam.** O `revisao.md` e o histórico de commits mostram os princípios:
  ```
  1. Toda regra de negócio nasce de um teste que falha (test → feat).
  2. Dinheiro nunca usa float; o arredondamento é explícito.
  3. Um turno fechado nunca muda quando o perfil muda.
  4. Cada pessoa só vê os próprios turnos.
  5. Toda sugestão do agente é revisada e a decisão vai para o revisao.md.
  ```
- **Para as referências à spec técnica:** troquem "(spec técnica P6, D12)" por "(D12)". O `revisao.md` já explica a decisão.

## Resumo

A spec está pronta para a Aula 08 e é um ótimo exemplo de separar produto de implementação. Falta só a constituição.
