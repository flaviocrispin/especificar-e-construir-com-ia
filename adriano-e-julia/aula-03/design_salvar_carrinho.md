# Design: Salvar carrinho

> Mini design doc do material do aluno (Aula 03, Caso 2), para projetar ao lado do PRD.

## Contexto e escopo
Implementar persistência de carrinho para usuários logados (ver PRD).

## Objetivos
- Recuperar o carrinho em até 7 dias, em qualquer dispositivo.

## Não objetivos
- Carrinho para usuários não logados.

## Design
- Tabela carrinho_salvo (usuario_id, itens JSON, atualizado_em).
- Endpoint GET/PUT /carrinho; expiração por job diário.

## Alternativas consideradas
- localStorage: simples, mas não funciona entre dispositivos.
- Redis com TTL: rápido, mas exige nova infraestrutura no projeto.

## Preocupações transversais
- Privacidade: itens do carrinho não devem aparecer em logs.
