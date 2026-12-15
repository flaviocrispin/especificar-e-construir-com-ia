# Feedback: Aula 04 (Protótipo com Claude Design)

**Trio:** Rodrigo, Gyan e Grazielle · **Projeto:** ME.Valida (validador de fornecedores) · **Revisão:** 12/12/2026 · **Atualização:** 15/12/2026

## O que foi feito

- O protótipo do Claude Design tem:
  - os estados APTO, INAPTO e NÃO VERIFICADO;
  - **"Consultando a Receita Federal…"** (carregando);
  - CNPJ inválido, configuração com erro e falha da API.
- Há um **roteiro de teste** embutido para o teste de clique.
- Há **alternativas A e B para a pergunta em aberto** (tipos de compra só com o nome ou com os CNAEs aceitos).
- O PRD foi **atualizado depois do protótipo**: a seção "Interação e design" aponta para `docs/prototipo/` e registra as decisões tomadas.
- O fora do escopo é detalhado e foi respeitado no protótipo.

## O que falta

1. Registrar **qual alternativa (A ou B) foi escolhida** e por quê, depois do teste de clique.
2. Um exemplo de "muitos dados": fornecedor com muitos CNAEs (por exemplo, 15 secundários) e o INAPTO com o máximo de motivos. Como combinado com o professor, o projeto foi simplificado para no máximo **3 motivos** (situação cadastral, tempo de abertura e ramo), então o caso extremo é o de 3 motivos.
3. Ainda não há código (esperado para as próximas aulas).

## Recomendações didáticas

- **Fechar o ciclo da pergunta em aberto:** escrevam uma nota na prancheta ("Escolhemos B porque…") e movam a pergunta para as decisões no PRD.
- **Estados extremos:**
  ```
  Mostre o resultado INAPTO com 1 motivo e com 3 motivos (o máximo que as
  regras geram), e um fornecedor com 15 CNAEs secundários. Ajuste o layout
  para não quebrar no celular.
  ```
  O limite de 3 motivos foi decidido com o professor para simplificar o projeto. Registrem essa decisão no PRD, explicando por que não existe um INAPTO com mais motivos.
- **Passagem para o Claude Code:** vocês já estão prontos. Na próxima etapa, usem `Implemente o design deste link: [LINK]. Os critérios de aceite estão em @docs/prd.md; escreva testes para cada um.`

## Resumo

É a entrega mais fiel ao guia da Aula 04: fluxo, estados (incluindo carregamento), alternativas, roteiro de teste e PRD realimentado pelo protótipo. Falta apenas registrar a alternativa escolhida.

## Atualização: 15/12/2026

Revisão do commit feito depois do feedback, `863dfa6` (14/12).

**Atendido**
- **Alternativa registrada:** a nota "Decisão" no protótipo e a nova seção "Decisões" do PRD registram a alternativa A (só o nome do tipo de compra), escolhida no teste de clique, com o motivo: com os CNAEs, as opções ficam longas e são cortadas no celular. A pergunta saiu das perguntas em aberto, e a alternativa B foi para o fora do escopo do MVP.
- **Muitos dados:** o protótipo mostra um fornecedor com 15 CNAEs secundários, e o design diz que só o CNAE que atendeu aparece. O INAPTO aparece com 1 motivo e com 3, o máximo que as regras geram, como combinado com o professor. A decisão está registrada no PRD.
- **Textos longos** (razão social e motivos) quebram linha dentro do cartão, também no celular.
- O PRD e o design deixam claro que o protótipo é só uma referência visual, com dados fictícios.

**Resumo da atualização:** todos os itens do feedback foram atendidos. O trio está pronto para levar o protótipo ao Claude Code.
