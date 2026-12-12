# Feedback: Aula 04 (Protótipo com Claude Design)

**Trio:** Rodrigo, Gyan e Grazielle · **Projeto:** ME.Valida (validador de fornecedores) · **Revisão:** 12/12/2026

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
2. Um exemplo de "muitos dados": fornecedor com muitos CNAEs ou muitos motivos de reprovação.
3. Ainda não há código (esperado para as próximas aulas).

## Recomendações didáticas

- **Fechar o ciclo da pergunta em aberto:** escrevam uma nota na prancheta ("Escolhemos B porque…") e movam a pergunta para as decisões no PRD.
- **Estados extremos:**
  ```
  Mostre o resultado INAPTO com 1 motivo e com 8 motivos, e um fornecedor
  com 15 CNAEs secundários. Ajuste o layout para não quebrar no celular.
  ```
- **Passagem para o Claude Code:** vocês já estão prontos. Na próxima etapa, usem `Implemente o design deste link: [LINK]. Os critérios de aceite estão em @docs/prd.md; escreva testes para cada um.`

## Resumo

É a entrega mais fiel ao guia da Aula 04: fluxo, estados (incluindo carregamento), alternativas, roteiro de teste e PRD realimentado pelo protótipo. Falta apenas registrar a alternativa escolhida.
