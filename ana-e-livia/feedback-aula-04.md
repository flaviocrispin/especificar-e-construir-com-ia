# Feedback: Aula 04 (Protótipo com Claude Design)

**Dupla:** Ana e Lívia · **Projeto:** Calculadora de Frete por Faixa de CEP e Peso · **Revisão:** 12/12/2026 · **Atualização:** 15/12/2026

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

## Atualização: 15/12/2026

As mudanças chegaram pelo **PR #5** (`liviadfsilva:aluno/ana-e-livia` → `aluno/ana-e-livia`), aberto em 14/12 e **mergeado em 15/12** (commit `ff4b94a`). Elas já estão no branch da disciplina.

**Atendido (PR #5, mergeado)**
- **Alternativas lado a lado:** `prototipo/pranchetas.html` mostra a A (na linha) e a B (painel de revisão) juntas, com o mesmo cenário do critério 1.4 e prós e contras de cada uma. A alternativa agora vem da URL (`?sobreposicao=inline|painel`), e não mais de um atributo no `<body>`.
- **Realimentar o PRD:** nova seção "Protótipo", com links e uma tabela que mostra onde ver cada história.
- **Limpeza:** a pasta `prd-&-design/` foi removida.
- **Integração com transportadoras:** a H5 saiu do escopo. O valor e o prazo vêm das tabelas do lojista, então os estados de falha da API deixam de existir. É uma resposta válida ao feedback.

**Ainda falta**
- Registrar **qual alternativa de sobreposição foi escolhida** e por quê, depois do teste de clique, e responder à pergunta em aberto correspondente no PRD.

**Resumo da atualização:** quase tudo foi atendido, e o PR #5 já foi mergeado. Falta registrar a alternativa escolhida.
