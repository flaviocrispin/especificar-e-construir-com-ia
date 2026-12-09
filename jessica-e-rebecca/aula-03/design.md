# Design: Classificador, Validador e Formatador de Chaves PIX

> Mini design doc para projetar ao lado do [PRD](./prd.md).

## Contexto e escopo

Implementar a classificação, a validação e a formatação de chaves PIX, avulsas e em lote (CSV), com uma CLI em Node.js e uma página Web estática (ver PRD). Reaproveita os validadores de CPF e CNPJ do protótipo atual e reorganiza o restante.

## Objetivos

- Um único núcleo de regras, executado sem alterações no Node e no navegador.
- Núcleo puro (sem E/S nem rede), testado contra o `seed.json`.
- Nenhuma dependência de execução.

## Não objetivos

- Servidor, API HTTP ou banco de dados.
- Publicação no npm.
- Telemetria de uso.

## Design

- `src/core`: `classificarChave(texto)` devolve `{ tipo, valida, normalizada, formatada, motivo }`.
- Um módulo por tipo, com `reconhece`, `valida` e `formata`. Os detectores rodam em ordem fixa (e-mail, EVP, telefone, CNPJ, CPF), e o primeiro que reconhece a forma fica com a entrada, mesmo que a validação falhe (caso 9 do seed).
- `motivo` é um código estável (`DV_INVALIDO`, `DDD_INEXISTENTE`…), com as mensagens em pt-BR numa tabela à parte.
- A lista de DDDs da Anatel fica em `src/core/dados/ddds.js`, um módulo JavaScript versionado que exporta os DDDs válidos. O Node e o navegador o carregam por `import`, sem `fetch()`, o que mantém a Web compatível com `connect-src 'none'`.
- `src/lote`: parser CSV próprio (RFC 4180, detecção de `,`/`;`, BOM). Funciona em duas passadas em memória: a primeira classifica e conta as normalizadas, a segunda marca a coluna `duplicada` e serializa. O mascaramento é aplicado só na serialização.
- `src/cli.js`: comandos `validar <chave>` e `lote <arquivo> [-o] [--json] [--strict] [--mascarar]`. A saída é gravada em arquivo temporário e renomeada no final. O resumo e os erros vão para stderr.
- `web/`: página estática que importa os mesmos módulos. O lote roda num Web Worker, e o download sai de um `Blob` local.
- Testes: `data/seed.json` é usado diretamente como base de referência, sem cópia, para haver uma única fonte. A matriz de testes fica para a implementação.

## Alternativas consideradas

- Classificar pela validação que passar: acerta mais em entradas ambíguas, mas contradiz a regra de 11 dígitos = CPF e perde o motivo do erro.
- Biblioteca de CSV (Papa Parse): robusta e pronta, mas seria a primeira dependência e exigiria empacotamento ou CDN na Web.
- Backend para a Web: uma só implementação em execução, mas o arquivo sairia da máquina de quem usa e exigiria hospedagem.

## Preocupações transversais

- Segurança: a normalização mantém o `+55` dos telefones sem alterações. A proteção contra fórmulas (prefixo `'`) é aplicada só na exportação para planilhas, porque altera o conteúdo das células. Ela vale para campos vindos do CSV de entrada que comecem com `=`, `+`, `-` ou `@`. O modo padrão de exportação, com ou sem essa proteção, ainda está em aberto. Cada chave é limitada a 256 caracteres, e as regexes não têm risco de ReDoS.
- Privacidade: a Web usa CSP com `connect-src 'none'`, então o arquivo não sai do navegador. Valores de chave não aparecem em logs nem em mensagens de erro, que indicam só a linha e a coluna.
- Observabilidade: o resumo na CLI mostra contagens por tipo e por motivo e o tempo total, e `--verbose` acrescenta o tempo por fase. Os códigos de saída servem de sinal para pipelines. A Web não tem telemetria.
