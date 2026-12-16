# Feedback: Aula 07 (Especificação no formato SDD)

**Dupla:** Bruna e Huann · **Projeto:** AuditTrace / Chatbot de consulta às regras (`/agent`) · **Revisão:** 16/12/2026

Entregas pedidas: `docs/spec.md` (por quê, jornadas, critérios em Dado/Quando/Então, fora do escopo e nenhuma decisão técnica) e `docs/constituicao.md` (3 a 5 princípios).

## O que foi feito

- Em 15/12, a Bruna implementou o Assistente de regras (`/agent`) no AuditTrace, em 8 commits:
  - base de conhecimento e contratos;
  - adaptador falso e validação das respostas;
  - controller, cotas e rotas;
  - tela e fluxo;
  - referências ISO 27001 e rastreabilidade (`docs/agent-acceptance-traceability.md`).
- A especificação de interface do `/agent` (`docs/prototipo/especificacao-interface-agent.md`, de 14/12) continua sendo a referência das telas.

## O que falta

1. **Não há `docs/spec.md`** no formato SDD.
2. **Não há `docs/constituicao.md`.**
3. O que foi feito em 15/12 é implementação, que é o conteúdo das Aulas 08 e 09. A ordem do SDD é a inversa: primeiro a spec, depois o plano, as tarefas e o código.

## Recomendações didáticas

- **Escrevam a spec a partir do PRD e do protótipo do `/agent`**, com o prompt da aula:
  ```
  Escreva uma especificação em docs/spec.md para a funcionalidade
  "Assistente de regras (/agent)". Use @docs/prd.md e
  @docs/prototipo/especificacao-interface-agent.md. Inclua: Por quê,
  Jornadas do usuário, Critérios de sucesso (Dado/Quando/Então) e Fora do
  escopo. NÃO inclua decisões técnicas (banco, framework, endpoints,
  bibliotecas, React). Se faltar informação, pergunte antes de escrever.
  ```
  Revisem o resultado frase por frase: "isso é o quê ou o como?".
- **Constituição com 3 a 5 princípios.** Para um assistente de regras, os naturais são:
  ```
  1. O assistente só responde com base nas regras cadastradas e sempre cita a fonte.
  2. Na interface, o assistente só consulta: não altera nenhum dado.
  3. Toda regra de negócio tem teste.
  4. Nenhuma dependência nova sem justificativa no plano.
  ```
- **Usem o código já feito como teste da spec.** Depois de escrita, conferam se cada critério tem teste no `agent-acceptance-traceability.md`. O que estiver no código e não na spec é escopo que entrou sem ser especificado.

## Resumo

O assistente avançou bastante no código, mas a entrega da Aula 07 (spec e constituição) não foi feita. Ela é a entrada da Aula 08.
