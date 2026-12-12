# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Ana e Lívia · **Projeto:** Calculadora de Frete por Faixa de CEP e Peso · **Revisão:** 12/12/2026

## O que foi feito

- O PR #3 foi aprovado e incorporado a este branch.
- O protótipo em HTML, CSS e JS é bem estruturado: estado central, renderização por função e `esc()` contra injeção de HTML.
- Ele cobre as histórias 1, 2, 3, 4, 6 e 7:
  - cadastro de faixas com validação completa (CEP, peso, valor, prazo, data no passado);
  - reajuste em lote com prévia e bloqueio de valores negativos;
  - agendamento de vigência;
  - simulação com peso cubado;
  - histórico com filtro.
- Há estados vazios e um aviso de sobreposição em dois modos (`inline` e `panel`), que é uma boa resposta a uma pergunta em aberto.
- O PRD registra a decisão de retirar a importação por planilha.

## O que falta

1. As duas alternativas de sobreposição existem só por um atributo no `<body>`; **não estão lado a lado** em pranchetas.
2. **Não há estado de carregamento nem de falha da API da transportadora**: a H5 não aparece no protótipo.
3. A pasta `prd-&-design/` duplica os documentos de `projeto-final/docs/`. O `&` no nome também atrapalha no terminal.
4. O PRD não aponta para o protótipo.

## Recomendações didáticas

- **Alternativas visíveis:** quem faz o teste de clique não abre o código para trocar `data-overlap-mode`. Mostrem as duas versões juntas:
  ```
  Crie duas alternativas para o aviso de sobreposição de faixas: (A) aviso
  na própria linha da tabela e (B) painel lateral com a lista de
  sobreposições. Cada uma em uma prancheta separada.
  ```
  Depois, registrem qual foi escolhida e por quê, respondendo à pergunta em aberto correspondente no PRD.
- **Estados da integração:** mesmo sem a tela de integração, a simulação depende das transportadoras. Peçam: `Inclua na simulação o estado "consultando transportadoras" e o estado de falha quando a API de uma transportadora não responde.` Isso também ajuda a responder à pergunta "em quanto tempo sem resposta a API é considerada falha?".
- **Limpeza:** mantenham só `projeto-final/docs/` e apaguem `prd-&-design/`. Evitem `&`, espaços e acentos em nomes de pasta.
- **Realimentar o PRD:** criem a seção "Interação e design" apontando para `docs/prototipo/index.html`.

## Resumo

O protótipo é funcional e fiel ao PRD, com validações e regras de negócio bem simuladas. Faltam as alternativas lado a lado, os estados de carregamento e de falha da API, e a limpeza das pastas duplicadas.
