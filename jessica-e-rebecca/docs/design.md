# Design: Classificador, Validador e Formatador de Chaves PIX

> Mini design doc para projetar ao lado do [PRD](./prd.md).

## Contexto e escopo

Implementar a classificação, a validação e a formatação de chaves PIX, avulsas e em lote (CSV), com uma CLI em Node.js e uma página Web estática (ver PRD). O núcleo e o comando `validar` já atendem CPF, CNPJ numérico, e-mail, telefone e EVP. O leitor compartilhado de CSV também está implementado.

## Objetivos

- Um único núcleo de regras, executado sem alterações no Node e no navegador.
- Núcleo puro (sem E/S nem rede), com regras baseadas nos critérios de aceite do [PRD](./prd.md).
- Nenhuma dependência de execução.

## Não objetivos

- Servidor, API HTTP ou banco de dados.
- Publicação no npm.
- Telemetria de uso.

## Design

- `src/core`: `classificarChave(texto)` devolve `{ tipo, valida, normalizada, formatada, motivo }`.
- O núcleo tem um classificador por tipo. CPF e CNPJ compartilham o módulo `documentos.js`; EVP, e-mail e telefone ficam em `evp.js`, `email.js` e `telefone.js`. A ordem com os cinco tipos é e-mail, EVP, telefone, CNPJ e CPF. O primeiro que reconhece a forma determina o resultado, mesmo quando a validação falha (critério 1.9 do PRD).
- `motivo` é um código estável, como `DV_INVALIDO`. A CLI usa a tabela em `src/core/mensagens.js` para mostrar a descrição em português. A Web usará a mesma tabela.
- Para a validação de telefone, a lista de DDDs da Anatel fica em `src/core/dados/ddds.js`, um módulo JavaScript versionado que exporta os DDDs válidos. O Node e o navegador o carregam por `import`, sem `fetch()`, o que mantém a Web compatível com `connect-src 'none'`.
- O leitor em `src/lote/leitura.js` detecta vírgula e ponto e vírgula e trata BOM e campos entre aspas. O processamento em lote será feito em duas passadas para classificar as entradas e marcar todas as ocorrências duplicadas. O mascaramento será aplicado na serialização. [Plano do lote](specs/001-lote-csv/plan.md)
- CLI: `src/cli.js` oferece `validar <chave>`. O comando de lote previsto é `lote <arquivo> [-o] [--json] [--strict] [--mascarar]`. Com `-o`, a saída será gravada em arquivo temporário e renomeada no final. Os diagnósticos do lote vão para stderr.
- Web prevista em `web/`: página estática que importa os mesmos módulos. O lote rodará num Web Worker e o download sairá de um `Blob` local. A versão disponível para navegação é o protótipo em `docs/prototipo/`.
- Verificação com `node --test`. A suíte atual cobre o núcleo, a CLI avulsa e a leitura do CSV. Os critérios de aceite estão nas specs de [validação avulsa](specs/002-validacao-avulsa/spec.md) e de [lote](specs/001-lote-csv/spec.md).

## Alternativas consideradas

- Classificar pela validação que passar: acerta mais em entradas ambíguas, mas contradiz a regra de 11 dígitos = CPF e perde o motivo do erro.
- Biblioteca de CSV (Papa Parse): robusta e pronta, mas seria a primeira dependência e exigiria empacotamento ou CDN na Web.
- Backend para a Web: uma só implementação em execução, mas o arquivo sairia da máquina de quem usa e exigiria hospedagem.

## Preocupações transversais

- Segurança: a normalização mantém o `+55` dos telefones sem alterações. A proteção contra fórmulas (prefixo `'`) é aplicada só na exportação para planilhas, porque altera o conteúdo das células. Ela vale para toda célula do CSV exportado que comece com `=`, `+`, `-`, `@`, tabulação ou retorno de carro, inclusive `chave_normalizada` e `chave_formatada`, porque derivam da entrada (`=1+1@exemplo.com` é um e-mail válido) e é aplicada depois da máscara. A saída JSON preservará os valores normalizados. O núcleo limita cada chave a 256 caracteres.
- Privacidade planejada: a Web usará CSP com `connect-src 'none'`, e processará o arquivo no navegador. Os erros do lote indicarão a linha e a coluna quando possível. Os valores das chaves ficarão fora dos logs.
- Observabilidade planejada: o resumo do lote na CLI mostra contagens por tipo e os códigos de saída indicam o resultado do processamento. A Web não terá telemetria.
