# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Amanda e Camilla · **Projeto:** Desapega Aí · **Revisão:** 12/12/2026

## O que foi feito

- O protótipo real do Claude Design tem 5 pranchetas interativas e um `canvas.json`. Cada fluxo tem uma nota explicando como testar (por exemplo, "use ana@email.com para ver o erro de e-mail duplicado"). Isso é ótimo para o teste de clique.
- Há tokens de design system e uma exportação em HTML.
- Há estados vazios (carrinho, favoritos, "Você ainda não anunciou nada", filtros sem resultado) e validação de formulários.
- O PRD é extenso, com 14 histórias e 20 perguntas em aberto.

## O que falta

1. **O protótipo contradiz o fora do escopo do próprio PRD:**
   - "Sugeridos pra você / Com base no que você viu e comprou" contradiz o FS06 (recomendações);
   - "Baixou o preço do que você salvou" contradiz o FS14 (notificações de preço);
   - carrinho com frete e "Enviar pedido" contradizem o FS01 e o FS02 (pagamento e logística);
   - "Pergunte para o vendedor" parece um chat interno, o que contradiz o FS03.
2. **Não há alternativas lado a lado** para nenhuma pergunta em aberto.
3. Não há estado de carregamento nem de erro do servidor.
4. O `docs/spec.md` está vazio, os `tokens.css` estão duplicados e a seção 6 do PRD ainda diz "a ser produzido".

## Recomendações didáticas

- **Escolham quem manda: o PRD ou o protótipo.** Se o carrinho e as recomendações são desejados, movam esses itens do fora do escopo para as histórias, com critérios de aceite. Se não são, removam do protótipo. Nos dois casos, registrem a decisão numa nota.
- Para remover, usem a etapa 5 da aula:
  ```
  Remova as recomendações personalizadas, o alerta de baixa de preço, o
  carrinho com frete e o chat com o vendedor; estão fora do escopo do PRD.
  O contato com o anunciante é por canal externo (WhatsApp ou e-mail).
  ```
- **Alternativas:** usem a Q03 (canal de contato) ou a Q09 (produto vendido: ocultar ou sinalizar). Peçam duas versões em pranchetas separadas e registrem a escolha.
- **Carregamento e erro:** `Inclua o estado de carregamento da listagem de achados e o erro ao publicar um anúncio.`
- **Limpeza:** apaguem o `spec.md` vazio ou preencham, mantenham uma única cópia dos tokens e atualizem a seção 6 do PRD apontando para `prototipo/`.

## Resumo

O protótipo é visualmente caprichado e bem anotado, mas desenha várias funcionalidades que o PRD declara fora do escopo. Alinhem os dois documentos e acrescentem as alternativas e os estados que faltam.
