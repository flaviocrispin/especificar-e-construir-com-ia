# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Jéssica e Rebecca · **Projeto:** Classificador de chaves PIX · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- **Constituição** (`docs/constituicao.md`) com **5 princípios**, ratificada pelas duas em 15/12. É a única da turma no tamanho pedido.
- **Uma spec por funcionalidade**, no estilo do Spec Kit:
  - `specs/002-validacao-avulsa/spec.md`: 21 critérios em Dado/Quando/Então, com valores concretos para cada tipo de chave e cada motivo de erro;
  - `specs/001-lote-csv/spec.md`: lote CSV, CLI e Web, com os limites (10 mil e 100 mil linhas) e o tempo (menos de 5 s);
  - cada uma com `plan.md` e `tasks.md` separados.
- **Fora do escopo** claro nas duas (DICT, CNPJ alfanumérico, QR Code, telefones estrangeiros).
- A mesma regra para CLI e Web (paridade) virou critério testável (4.1).

## O que falta

1. **Não há seção "Por quê".** A "Visão geral" diz o que a funcionalidade faz, mas não o problema que resolve (por exemplo, o custo de importar uma planilha com chaves inválidas).
2. **Detalhes técnicos na SPEC-001:**
   - flags `--strict`, `--json`, `--mascarar` e `-o`;
   - códigos de saída 0, 1 e 2 e saída em `stderr`;
   - a seção "Decisões para a entrega" (separadores, entrada e saída, ambiente de medição, manutenção dos DDDs) é plano.
3. **O princípio 1 da constituição é a stack** (JavaScript, Node, `node --test`). Uma stack não é princípio. O princípio é "nenhuma dependência de execução nova sem alteração aprovada".
4. **Jornadas:** só US-01 e US-03 têm um passo a passo. A Web (US-04) e quem recebe a planilha não têm.

## Recomendações didáticas

- **Façam a dinâmica "isso é o quê ou o como?" na SPEC-001.** Reescrevam os critérios da CLI sem as flags:
  ```
  Dado que o lote tem chaves inválidas
  Quando peço que a conferência interrompa a automação nesses casos
  Então a automação é interrompida, e o resultado continua disponível
  ```
  As flags, os códigos de saída e o `stderr` vão para o `plan.md`.
- **Princípio 1:** "Processamento local, sem dependências de execução novas sem aprovação." A lista de tecnologias vai para o plano geral.

## Resumo

A constituição está no tamanho certo e os critérios são excelentes. Falta um "Por quê" e tirar da SPEC-001 o que é de plano (flags, códigos de saída e decisões de entrada e saída).
