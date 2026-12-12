# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Adriano e Júlia · **Projeto:** Detector de Conluio em Cotações · **Revisão:** 12/12/2026

## O que foi feito

- A documentação está muito completa: PRD, design, contratos das ações e do motor, trade-offs, plano, progresso e constituição.
- O motor de regras em Python está limpo, com um módulo por regra (R1, R2, R3), modelos e validação do contrato. O TDD aparece no histórico (`test(...)` → `feat(...)`). **146 testes passando.**
- Os stubs das server actions em TypeScript têm testes vitest.
- O protótipo HTML cobre os três perfis (comprador, fornecedor e compliance). Ele tem estados vazios ("Nenhum convite por enquanto", "Nenhum alerta com esses filtros"), erros de campo e "Acesso negado".

## O que falta

1. **Duas alternativas lado a lado** para uma pergunta em aberto.
2. **Estado de carregamento**: envio da proposta, processamento do encerramento.
3. O `README.md` ainda diz "fase de planejamento, ainda sem código".
4. O PRD não aponta para o protótipo.

## Recomendações didáticas

- **Alternativas:** a pergunta em aberto 4 ("o fornecedor vê o ranking ou só venceu/não venceu?") é a candidata natural. Peça ao Claude Design:
  ```
  Crie duas alternativas para o resultado que o fornecedor vê na cotação
  encerrada: (A) só "venceu / não venceu" e (B) a posição no ranking
  ("2º de 4"). Cada uma em uma prancheta separada.
  ```
  Depois, registrem a decisão numa nota na prancheta e na seção de perguntas em aberto do PRD.
- **Carregamento:** perguntem-se "onde o usuário espera?". Ele espera ao enviar a proposta e ao abrir os alertas logo depois do encerramento. Peçam: `Inclua o estado de carregamento ao enviar a proposta e ao abrir a lista de alertas.`
- **Realimentar o PRD:** na seção de interação ou design, apontem para `docs/prototipo/index.html` e listem as decisões que o protótipo tomou.
- **README:** atualizem o status. Quem chega ao repositório lê o README primeiro.

## Resumo

É a entrega mais robusta em engenharia, com especificação, contratos e motor testado. No protótipo, faltam as alternativas lado a lado e o estado de carregamento.
