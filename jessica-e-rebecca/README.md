# Classificador de chaves Pix

Ferramenta para classificar, validar e formatar chaves Pix (CPF, CNPJ, e-mail, telefone e chave aleatória), uma por vez ou numa planilha CSV inteira, antes de importá-las em outro sistema. Tem uma CLI em Node.js e uma página Web estática, e as duas usam o mesmo núcleo de regras. Tudo roda na máquina de quem usa. Dupla: Jéssica e Rebecca.

> Use apenas dados sintéticos. Todos os exemplos deste README são sintéticos.

## Estado da implementação

| Parte | Situação |
| --- | --- |
| Validação avulsa na CLI (`validar`) e na Web | Pronta para os cinco tipos: CPF, CNPJ numérico, e-mail, telefone com `+55` e chave aleatória (EVP). |
| Lote CSV na CLI (`lote`) | Pronto: até 100 mil linhas, saída em CSV ou JSON, `-o`, `--strict` e `--mascarar`. |
| Lote CSV na Web | Pronto: até 10 mil linhas processadas no navegador, com progresso, cancelamento, resumo, prévia de 50 linhas e download com máscara opcional. |
| Testes automatizados | `npm test` cobre o núcleo, a CLI avulsa e de lote, o lote compartilhado e a lógica da Web. O comportamento da página no navegador é conferido manualmente. |
| Fora do escopo | CNPJ alfanumérico, telefones estrangeiros e consultas a serviços externos ([PRD](docs/prd.md#fora-do-escopo)). |

A tela segue o [protótipo Web](<docs/prototipo/Classificador de chaves PIX · Protótipo Web.html>). A medição do lote de 10 mil linhas e as decisões de revisão estão em [docs/revisao.md](docs/revisao.md).

## Tutorial: conferir sua primeira planilha

Você precisa do Node.js 20 ou mais recente. Na raiz do repositório:

1. Entre na pasta do projeto e valide uma chave avulsa:

   ```sh
   cd jessica-e-rebecca
   node src/cli.js validar "529.982.247-25"
   ```

   A CLI mostra o tipo CPF, a chave válida, a versão normalizada `52998224725` e a formatada `529.982.247-25`.

2. Crie um arquivo `exemplo.csv` com este conteúdo:

   ```csv
   nome,chave
   Pessoa A,529.982.247-25
   Pessoa B,52998224725
   Pessoa C,529.982.247-26
   ```

3. Confira a planilha:

   ```sh
   node src/cli.js lote exemplo.csv
   ```

   A planilha volta com as colunas originais e mais seis colunas de resultado:

   ```csv
   nome,chave,tipo,valida,chave_normalizada,chave_formatada,motivo_erro,duplicada
   Pessoa A,529.982.247-25,CPF,sim,52998224725,529.982.247-25,,sim
   Pessoa B,52998224725,CPF,sim,52998224725,529.982.247-25,,sim
   Pessoa C,529.982.247-26,CPF,não,,,dígito verificador inválido,não
   ```

   As duas primeiras linhas são o mesmo CPF escrito de formas diferentes, por isso as duas aparecem como duplicadas. No terminal também aparecem o aviso de dados sintéticos e o resumo: 3 entradas, 2 válidas, 1 inválida e 2 duplicadas.

## Guias

### Conferir uma planilha na Web

O navegador só carrega módulos JavaScript por HTTP, então é preciso servir a pasta `jessica-e-rebecca` inteira, e não apenas `web/`. Abrir o `index.html` com duplo clique não funciona.

1. Na pasta `jessica-e-rebecca`, sirva os arquivos com qualquer servidor estático, por exemplo:

   ```sh
   npx serve .
   ```

   ou, com Python, `python -m http.server 8000`.

2. Abra o endereço que o servidor mostrar, seguido de `/web/` (por exemplo, <http://localhost:3000/web/> com `npx serve` ou <http://localhost:8000/web/> com Python).
3. Leia o aviso **Use apenas dados sintéticos** e clique em **Entendi**.
4. No cartão **Planilha CSV**, clique em **Selecionar arquivo CSV** ou escolha um dos exemplos sintéticos, como `lote_dezembro.csv`.
5. Clique em **Processar CSV**. Enquanto o lote roda, a barra mostra o progresso em linhas e porcentagem. **Cancelar** interrompe a conferência sem gerar resultado.
6. Em **Resultado do lote**, confira os totais e a contagem por tipo. A tabela mostra as primeiras 50 linhas do filtro escolhido (**Todas**, **Inválidas** ou **Duplicadas**); as demais ficam no CSV anotado.
7. Se for compartilhar o arquivo, ligue **Mascarar chaves no CSV**. Clique em **Baixar CSV anotado**. O arquivo se chama `<nome>_anotado.csv`, ou `<nome>_anotado_mascarado.csv` com a máscara.

O arquivo é processado no próprio navegador, num Web Worker, e não é enviado a nenhum servidor. A página bloqueia conexões de rede pela política de segurança (`connect-src 'none'`).

### Validar uma chave na Web

Na mesma página, use o cartão **Chave avulsa**: digite a chave e clique em **Validar chave** ou pressione Enter. Os botões de exemplos sintéticos preenchem o campo. O resultado é o mesmo que a CLI daria para a mesma chave.

### Conferir uma planilha na CLI e guardar o resultado

Com `-o`, o resultado vai para um arquivo em vez da tela. O terminal mostra só o aviso, o resumo e a confirmação:

```sh
node src/cli.js lote exemplo.csv -o conferida.csv
```

```text
Use apenas dados sintéticos. A ferramenta não bloqueia dados reais, mas recomenda não usá-los nas conferências.
Resumo: 3 entradas, 2 válidas, 1 inválida, 2 duplicadas
Por tipo: CPF 3, CNPJ 0, EMAIL 0, TELEFONE 0, EVP 0, NAO_RECONHECIDO 0
Resultado gravado em conferida.csv
Aviso: 1 chave inválida no lote.
```

O arquivo só aparece quando a conferência termina: ela grava num temporário ao lado do destino e o renomeia no final. Se o CSV estiver quebrado, nenhum arquivo é criado.

Para ler o resultado em outro programa, use `--json`. Cada linha vira um objeto com as colunas originais e os campos de resultado, e o resumo vem no mesmo documento:

```sh
node src/cli.js lote exemplo.csv --json -o conferida.json
```

```json
{
  "resumo": { "total": 3, "validas": 2, "invalidas": 1, "duplicadas": 2, "porTipo": { "CPF": 3, "...": 0 } },
  "resultados": [
    {
      "linha": 1,
      "colunas": { "nome": "Pessoa A", "chave": "529.982.247-25" },
      "tipo": "CPF",
      "valida": true,
      "chave_normalizada": "52998224725",
      "chave_formatada": "529.982.247-25",
      "motivo_erro": null,
      "duplicada": true
    }
  ]
}
```

O trecho acima está resumido. No JSON, `valida` e `duplicada` são booleanos e campos sem valor são `null`.

### Usar a conferência numa automação

Para que chaves inválidas interrompam um pipeline, use `--strict`:

```sh
node src/cli.js lote entrada.csv --strict -o conferida.csv
```

O resultado completo é gravado em `conferida.csv` mesmo quando há inválidas. O código de saída diz o que aconteceu: `0` lote sem problemas (ou com inválidas, sem `--strict`), `2` lote com inválidas em `--strict` e `1` falha de arquivo, opção ou estrutura do CSV, sem gerar arquivo.

### Exportar com parte das chaves ocultada

Use `--mascarar` na CLI ou o interruptor **Mascarar chaves no CSV** na Web. As duas aplicam a mesma máscara, na coluna `chave` e nas colunas normalizada e formatada:

| Tipo            | Original                               | Mascarada                              |
| --------------- | -------------------------------------- | -------------------------------------- |
| CPF             | `529.982.247-25`                       | `***.982.247-**`                       |
| CNPJ            | `11.222.333/0001-81`                   | `**.222.333/****-**`                   |
| E-mail          | `p.ix+tag@exemplo.com`                 | `p***@exemplo.com`                     |
| Telefone        | `+55 (61) 91234-5678`                  | `+55 (61) *****-5678`                  |
| Chave aleatória | `123e4567-e89b-12d3-a456-426655440000` | `123e4567-****-****-****-********0000` |

### Rodar os testes

Na pasta `jessica-e-rebecca`, execute `npm test` (ou `node --test`). A suíte usa o executor nativo do Node.js e cobre o núcleo, a CLI avulsa e de lote, a leitura, o processamento, a exportação e o mascaramento do CSV e a lógica da Web.

## Referência

### Comandos

| Comando                                     | Comportamento                                                                       |
| ------------------------------------------- | ----------------------------------------------------------------------------------- |
| `node src/cli.js validar "<chave>"`         | Mostra tipo, validade e formatos, ou o motivo do erro.                              |
| `node src/cli.js lote <arquivo> [opções]`   | Confere um CSV com até 100 mil linhas de dados e escreve a planilha anotada.        |
| `node src/cli.js --help`                    | Mostra a instrução de uso.                                                          |
| `npm test`                                  | Executa a suíte automatizada.                                                       |

### Opções do comando `lote`

| Opção           | Efeito                                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| `-o <destino>`  | Grava o resultado no arquivo indicado em vez da saída padrão. Uma falha não deixa arquivo pela metade.     |
| `--json`        | Escreve um documento JSON com `resumo` e `resultados`, um objeto por linha.                                |
| `--strict`      | Termina com código `2` quando há chaves inválidas.                                                         |
| `--mascarar`    | Mascara as chaves em todas as colunas que as exibem.                                                       |

O resultado vai para a saída padrão. O aviso de dados sintéticos, o resumo e os diagnósticos vão para a saída de erro e nunca mostram valores de chave.

### Entrada e saída do CSV

- **Entrada:** CSV UTF-8, com ou sem BOM, com cabeçalho e uma coluna `chave`, separado por `,` ou `;`. Limite de 100 mil linhas na CLI e 10 mil na Web.
- **Saída:** as colunas originais, na mesma ordem e com o mesmo separador, seguidas de:

| Coluna              | Conteúdo                                                                     |
| ------------------- | ---------------------------------------------------------------------------- |
| `tipo`              | `CPF`, `CNPJ`, `EMAIL`, `TELEFONE` ou `EVP`; vazio quando não reconhecido.   |
| `valida`            | `sim` ou `não`.                                                              |
| `chave_normalizada` | A chave sem máscara; vazio quando inválida.                                  |
| `chave_formatada`   | A chave formatada para exibição; vazio quando inválida.                      |
| `motivo_erro`       | O motivo em português; vazio quando válida.                                  |
| `duplicada`         | `sim` em todas as linhas com a mesma chave válida, inclusive a primeira.     |

Células que começam com `=`, `+`, `-`, `@`, tabulação ou retorno de carro recebem um `'` na frente, depois da máscara, para a planilha não executá-las como fórmula. Por isso telefones aparecem como `'+5561912345678` no CSV. O JSON mantém os valores sem esse prefixo.

### Documentos

| Documento                                                         | Conteúdo                                                                                                                                                         |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [PRD](docs/prd.md)                                                | Objetivos, escopo e histórias do produto.                                                                                                                        |
| [Constituição](docs/constituicao.md)                              | Princípios compartilhados por todas as funcionalidades.                                                                                                          |
| [Design técnico](docs/design.md)                                  | Arquitetura, alternativas e preocupações transversais.                                                                                                           |
| [Especificação da entrega](docs/spec.md) | Jornadas e critérios de aceite por funcionalidade. |
| [Plano de tarefas](docs/plano.md) | Ordem de execução e checklists da entrega. |
| [Plano geral de implementação](docs/plano-implementacao-geral.md) | Etapas e responsabilidades da dupla.                                                                                                                             |
| Validação avulsa                                                  | [Spec](docs/specs/002-validacao-avulsa/spec.md), [plano técnico](docs/specs/002-validacao-avulsa/plan.md) e [tarefas](docs/specs/002-validacao-avulsa/tasks.md). |
| Lote CSV                                                          | [Spec](docs/specs/001-lote-csv/spec.md), [plano técnico](docs/specs/001-lote-csv/plan.md) e [tarefas](docs/specs/001-lote-csv/tasks.md).                         |
| [Revisão](docs/revisao.md)                                        | Decisões de revisão, medição de desempenho e saída dos testes.                                                                                                   |
| [Protótipo Web](<docs/prototipo/Classificador de chaves PIX · Protótipo Web.html>) | Pranchetas interativas da tela, abertas direto no navegador.                                                                    |

## Explicação

As regras de validação e as mensagens ficam em `src/core/`, e o lote em `src/lote/` (leitura, processamento, exportação e máscara). A CLI e a Web importam esses mesmos módulos, então a mesma entrada dá o mesmo resultado nas duas interfaces. O processamento usa só APIs nativas: nenhuma dependência de execução foi adicionada (constituição, princípio 1).

O lote é feito em duas passadas: a primeira classifica cada linha e a segunda marca todas as ocorrências repetidas de uma chave válida. Por isso a primeira ocorrência também aparece como duplicada, e quem corrige a planilha vê todas as linhas envolvidas.

Na Web, o arquivo é lido e processado num Web Worker, para a tela continuar respondendo e para o cancelamento descartar tudo de uma vez. O download sai de um `Blob` gerado na própria página. Mais detalhes no [design técnico](docs/design.md).
