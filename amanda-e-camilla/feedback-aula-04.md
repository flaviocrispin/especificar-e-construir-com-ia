# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Amanda e Camilla · **Projeto:** Desapega Aí · **Revisão:** 12/12/2026 · **Atualização:** 15/12/2026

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

## Atualização: 15/12/2026

Revisão dos commits feitos depois do feedback, até `87723de` (15/12).

**Atendido**
- **Conflito entre PRD e protótipo:** vocês escolheram trazer o protótipo para o PRD. A v2.1 revisa FS02, FS03, FS06 e FS08 e registra cada decisão. O caminho é válido.
- **Alternativas:** três funcionalidades com três opções cada (`comparacoes/AnuncioA/B/C`, `RegiaoA/B/C` e `BuscaA/B/C`), cada prancheta marcada como escolhida ou não e a escolha registrada no PRD (seção 12.2).
- **Carregamento e erro:** carregamento na listagem de achados e erro ao publicar um anúncio.
- **Limpeza:**
  - o `spec.md` foi preenchido;
  - os `tokens.css` têm uma única cópia;
  - o PRD aponta para o protótipo (seção 12) e ganhou a rastreabilidade entre protótipo, histórias e requisitos (seção 13).

**Ponto de atenção: o escopo cresceu demais**

Para alinhar o PRD ao protótipo, o PRD passou de 14 para 34 histórias: carrinho, pagamento simulado, frete pela distância, chat depois do pedido, notificações, acompanhamento do pedido, sugestões e alerta de baixa de preço. O documento ficou coerente, mas é grande demais para implementar e testar nas próximas aulas, a começar pelos testes da Aula 05.

**Alternativa sugerida: separar o MVP da visão do produto, sem jogar fora o protótipo**

1. **PRD v2.2 em duas camadas:**
   - **MVP (será construído e testado no módulo):** as histórias da v1.0 (US01 a US14). Elas cobrem cadastro e login, publicação de anúncio (venda ou doação, preço), meus anúncios, listagem, busca, filtros, detalhe, favoritos e perguntas públicas. O contato com quem anunciou continua por canal externo (WhatsApp ou e-mail).
   - **Visão (fase 2, só no protótipo):** US15 a US34. Os critérios de aceite continuam escritos, mas não entram na meta de testes.
   - No fora do escopo, troquem "no escopo" por "fora do MVP, desenhado no protótipo como visão".
2. **No protótipo, marquem em vez de remover:**
   ```
   Marque com o selo "Fase 2" todas as telas e componentes que não fazem
   parte do MVP: carrinho, pagamento, frete, mensagens, notificações,
   acompanhamento do pedido, "Sugeridos pra você" e "Imperdíveis".
   Crie uma prancheta "Fluxo MVP" que vai do login até o contato com quem
   anunciou por WhatsApp, sem passar por nenhuma tela da Fase 2.
   Adicione uma nota com a decisão: o MVP segue o PRD v1.0; a Fase 2 é visão.
   ```
3. **Rastreabilidade:** acrescentem à seção 13 a coluna "MVP / Fase 2", para deixar claro o que vai para o código e para os testes.

Assim, o trabalho de design e as variantes testadas continuam valendo, e o PRD diz com clareza o que é compromisso. O protótipo pode explorar mais do que será construído. Se quiserem um MVP um pouco maior, incluam no máximo **uma** história da fase 2. Lembrem que cada história a mais significa mais testes na Aula 05.

**Detalhe:** usem mensagens de commit que digam o que mudou. Por exemplo, "docs: publica o PRD v2.0 e o TechDesign" no lugar de "TechDeisgn and PRD v2.0", e "docs: preenche a spec" no lugar de "Add spec.md file".

**Resumo da atualização:** todos os itens do feedback foram atendidos. O próximo passo é cortar o MVP, para que o escopo caiba no que resta do módulo.
