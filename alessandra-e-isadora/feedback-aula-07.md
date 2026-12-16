# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Alessandra e Isadora · **Projeto:** ProcureRisk / Cotação Certa · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios). Conforme combinado, a revisão foi feita no repositório `vaz-123ale/ProcureRisk`.

## O que foi feito

- **Spec Kit aplicado de ponta a ponta em 15/12:**
  - constituição em `.specify/memory/constitution.md`;
  - quatro funcionalidades em `specs/` (001 ponto de equilíbrio, 002 a 004 Chronos), cada uma com `spec.md`, `plan.md` e `tasks.md`.
- **SPEC-001 (ponto de equilíbrio de risco):**
  - visão geral com o porquê ("se a pessoa errar L, a recomendação pode virar") e a pergunta que a funcionalidade responde;
  - critérios em Dado/Quando/Então com valores calculáveis à mão (L* = R$ 8.000,00; empate em R$ 12.400,00);
  - casos sem ponto de virada (probabilidades iguais e dominância) como critérios próprios;
  - fora do escopo claro.
- **A constituição tem o fluxo SDD escrito no princípio VIII:** "`spec.md`: o quê e por quê. Sem decisão técnica." Ótimo.

## O que falta

1. **Detalhes técnicos na SPEC-001:**
   - "centavos", "milionésimos (0 a 1.000.000)" e "número de ponto flutuante" são decisões de representação;
   - "Mostrar na CLI" no fora do escopo.
   A regra de negócio é "valor exato em centavos, arredondado meio para cima". O como representar vai para o `plan.md`.
2. **Jornadas:** a spec tem histórias de usuário, mas não uma jornada (o comprador abre a comparação, vê o ponto de virada, decide).
3. **A constituição tem 9 princípios** e vários são técnicos: `cotacao/`, `pricing.dividir_half_up`, `regras.js`, `pytest`. A aula pediu 3 a 5.
4. **O PRD como um todo não virou spec.** A SPEC-001 é uma funcionalidade nova. Para a Aula 08, o ponto de partida é a spec do produto principal (a recomendação entre propostas), e não só das funcionalidades novas.
5. **Pendências da Aula 04** continuam (PRD v2.1 e participação da Isadora nos documentos).

## Recomendações didáticas

- **Enxuguem a constituição para os princípios do produto.** Os que vocês já têm são fortes:
  ```
  1. A IA nunca calcula: só extrai e explica.
  2. Ausente não é zero.
  3. Mesma entrada confirmada, mesmo resultado.
  4. Texto de e-mail e anexo é dado, nunca instrução.
  5. O sistema recomenda; a decisão é humana.
  ```
  Arquivos, funções e ferramentas vão para o `plan.md` ou para um `CLAUDE.md`.
- **Ao revisar cada spec, perguntem "isso é o quê ou o como?"** para cada frase com nome de arquivo, tipo ou formato.

## Resumo

Foram as que mais avançaram no fluxo (spec, plano e tarefas para quatro funcionalidades). Falta tirar a representação técnica das specs, reduzir a constituição a 3 a 5 princípios e ter uma spec do produto principal para a Aula 08.
