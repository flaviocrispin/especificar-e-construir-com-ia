# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Jéssica e Rebecca · **Projeto:** Classificador de chaves PIX · **Revisão:** 12/12/2026

## O que foi feito

- O protótipo do Claude Design exportado é autocontido e tem pranchetas bem nomeadas:
  - **fluxo:** 1 · Tela inicial, 2 · Chave avulsa validada, 3 · CSV selecionado, 4 · Lote concluído;
  - **estados:** CPF com dígito inválido, CSV sem a coluna chave, lote com repetidas;
  - **alternativas A e B lado a lado** para a pergunta em aberto do mascaramento.
- É exatamente o mapeamento pedido na aula.
- O PRD tem critérios Dado/Quando/Então bem escritos.

## O que falta

1. O `README.md` descreve uma CLI (`node src/cli.js`, `npm test`) que **não existe neste branch**.
2. Não há estado de carregamento (processamento do lote) nem tela para um CSV vazio.
3. A seção "Interação e design" do PRD continua "a definir".
4. Não há nota registrando qual alternativa (A ou B) foi escolhida.

## Recomendações didáticas

- **README:** se o código está em outro repositório, tragam para `jessica-e-rebecca/` ou coloquem um link. Se ainda não existe, ajustem o README para o estado atual. Um README que promete o que não existe confunde quem avalia.
- **Estados extremos:** o guia da aula sugere testar com 0, 1 e muitos itens:
  ```
  Mostre o lote com um CSV vazio, com 1 chave e com 10.000 chaves.
  Inclua o estado de carregamento durante o processamento.
  ```
  O caso de 10.000 chaves também ajuda a responder à pergunta da meta de 5 segundos.
- **Fechar o ciclo:** depois do teste de clique, escolham A ou B, registrem numa nota na prancheta e respondam à pergunta em aberto no PRD. Atualizem a seção "Interação e design" apontando para `docs/prototipo/`.

## Resumo

É o protótipo mais alinhado ao roteiro da aula (fluxo, estados e alternativas A/B nomeados). Falta corrigir o README, que promete código ausente, e registrar a alternativa escolhida.
