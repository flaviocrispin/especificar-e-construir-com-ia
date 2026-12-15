# Especificação — Conferência de chaves Pix em lote

- **ID** SPEC-001
- **Status** Em implementação

## 1. Visão geral

A conferência de CSV ajuda equipes operacionais e pessoas desenvolvedoras a identificar chaves inválidas e duplicadas antes de importar uma planilha. A Web atende a conferência manual e a CLI atende automações. A visão do produto está no [PRD](../../prd.md).

## 2. Regras de negócio

O lote usa as regras da [validação avulsa](../002-validacao-avulsa/spec.md) para cada chave e preserva as linhas e as colunas de entrada, acrescentando os resultados e o resumo.

## 3. Histórias de usuário e critérios de aceite

### US-02 — Conferir uma planilha CSV

**Como** pessoa que recebe planilhas de chaves, **quero** conferir um lote e obter o resultado de cada linha, **para** corrigir dados antes da importação.

**2.1** **Dado** que envio um CSV UTF-8 com cabeçalho e uma coluna `chave`, separado por `,` ou `;` **Quando** o processamento termina **Então** recebo as colunas originais, na mesma ordem e com o mesmo separador, acrescidas de `tipo`, `valida`, `chave_normalizada`, `chave_formatada`, `motivo_erro` e `duplicada`

**2.2** **Dado** que uma linha tem a coluna `chave` vazia ou só com espaços **Quando** o processamento termina **Então** a linha continua no arquivo, marcada como inválida, com o motivo "chave vazia"

**2.3** **Dado** que uma célula tem mais de uma chave **Quando** o processamento termina **Então** a linha é marcada como inválida, com o motivo "mais de uma chave na mesma célula"

**2.4** **Dado** que a mesma chave válida aparece em duas linhas com escritas diferentes, como `529.982.247-25` e `52998224725` **Quando** o processamento termina **Então** as duas linhas continuam no arquivo e ambas são marcadas como duplicadas, inclusive a primeira ocorrência

**2.5** **Dado** que o processamento terminou **Quando** vejo o resultado **Então** encontro o total de entradas, de válidas, de inválidas e a contagem por tipo

**2.6** **Dado** que envio um CSV sem a coluna `chave` ou com a estrutura quebrada **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo parcial e a mensagem indica o problema e, quando possível, a linha

**2.7** **Dado** que envio um CSV com mais de 100 mil linhas na CLI, ou mais de 10 mil na Web **Quando** tento processá-lo **Então** o lote é recusado antes de começar, com uma mensagem informando o limite

**2.8** **Dado** que envio um CSV de 10 mil linhas **Quando** o processamento começa **Então** ele termina em menos de 5 segundos

**2.9** **Dado** que envio um CSV vazio ou só com o cabeçalho **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo e a mensagem diz que a planilha não tem linhas de dados

### US-03 — Conferir uma planilha pela CLI

**Como** pessoa desenvolvedora, **quero** conferir um CSV em uma automação, **para** obter resultados e códigos de saída previsíveis.

Um desenvolvedor integra a conferência num pipeline que recebe um CSV exportado do Excel, com uma coluna `chave`.

1. Executa o comando de lote na CLI, apontando para o arquivo.
2. Recebe a mesma planilha, com as colunas originais e o mesmo separador, acrescida do resultado de cada linha.
3. Vê o resumo do lote: total de entradas, válidas, inválidas e contagem por tipo.
4. Usa o código de saída para decidir se o pipeline continua; com `--strict`, chaves inválidas interrompem o pipeline.
5. Quando precisa compartilhar o resultado, usa `--json` para obter um objeto por linha ou `--mascarar` para ocultar parte das chaves.

**3.1** **Dado** que o lote foi processado e há chaves inválidas **Quando** executo a CLI sem `--strict` **Então** recebo o resultado e o código de saída é 0

**3.2** **Dado** que o lote foi processado e há chaves inválidas **Quando** executo a CLI com `--strict` **Então** recebo o resultado e o código de saída é 2

**3.3** **Dado** que informo um arquivo inexistente, um argumento desconhecido ou um CSV com a estrutura quebrada **Quando** executo a CLI **Então** vejo a mensagem de erro e o código de saída é 1

**3.4** **Dado** que peço a saída em JSON **Quando** o processamento termina **Então** recebo um objeto por linha, com as colunas originais e os campos de resultado, e o resumo do lote

**3.5** **Dado** que executo a CLI com `--mascarar` **Quando** o processamento termina **Então** os valores das chaves aparecem mascarados em todas as colunas, inclusive na coluna original `chave`, conforme a tabela de mascaramento, e o tipo, a validade, os motivos e o resumo não mudam

### US-04 — Conferir uma planilha pela Web

**Como** pessoa da equipe operacional, **quero** conferir um CSV pelo navegador, **para** revisar os resultados e baixar a planilha anotada.

Uma pessoa da equipe operacional precisa conferir uma planilha de mil chaves antes da importação e não usa terminal.

1. Abre a página e vê o aviso recomendando usar só dados sintéticos.
2. Carrega o CSV. O arquivo é processado no próprio navegador, sem ser enviado a nenhum servidor.
3. Acompanha o progresso em linhas e em porcentagem e pode cancelar o lote.
4. Vê o resumo e uma tabela com as primeiras 50 linhas do filtro escolhido.
5. Decide se quer mascarar as chaves (opção desligada por padrão) e baixa a planilha anotada.

**4.2** **Dado** que carrego uma planilha CSV **Quando** o processamento termina **Então** vejo o resumo do lote, as primeiras 50 linhas do filtro escolhido e posso baixar a planilha anotada

**4.3** **Dado** que carrego uma planilha CSV **Quando** ela é processada **Então** o conteúdo do arquivo não é enviado a nenhum servidor nem registrado em logs

**4.4** **Dado** que abro a Web ou processo um lote na CLI **Quando** a interface aparece **Então** vejo um aviso recomendando usar só dados sintéticos, e posso continuar normalmente

**4.5** **Dado** que carreguei uma planilha CSV **Quando** o processamento está em andamento **Então** vejo o progresso em linhas e em porcentagem, o botão de processar fica desabilitado e posso cancelar o lote

**4.6** **Dado** que o lote foi processado na Web **Quando** ativo "Mascarar chaves no CSV" e baixo a planilha **Então** recebo o mesmo resultado que a CLI daria com `--mascarar`; com a opção desligada, que é o padrão, recebo a planilha sem máscara

#### Mascaramento

O mascaramento mantém visível só uma parte de cada chave:

| Tipo            | Original                               | Mascarada                              |
| --------------- | -------------------------------------- | -------------------------------------- |
| CPF             | `529.982.247-25`                       | `***.982.247-**`                       |
| CNPJ            | `11.222.333/0001-81`                   | `**.222.333/****-**`                   |
| E-mail          | `p.ix+tag@exemplo.com`                 | `p***@exemplo.com`                     |
| Telefone        | `+55 (61) 91234-5678`                  | `+55 (61) *****-5678`                  |
| Chave aleatória | `123e4567-e89b-12d3-a456-426655440000` | `123e4567-****-****-****-********0000` |

## 4. Invariantes de domínio

A saída preserva a ordem dos registros e marca todas as ocorrências válidas repetidas. A máscara preserva validade, motivos, duplicidade e totais. Os dados permanecem na máquina de quem usa.

## 5. Pré-condições e tratamento de erros

O CSV deve ter cabeçalho, coluna chave e ao menos uma linha de dados. Falhas estruturais interrompem a geração da saída e informam a linha quando possível. Células com múltiplas chaves recebem o motivo **mais de uma chave na mesma célula**.

## Decisões para a entrega

- **Múltiplas chaves em uma célula.** Depois de ler o CSV, considerar vírgula, ponto e vírgula ou quebra de linha dentro da célula como possíveis separadores. Aplicar o critério 2.3 quando houver pelo menos duas partes não vazias e cada uma tiver um tipo de chave reconhecível, mesmo que a validação de uma delas falhe. Espaços dentro de um telefone formatado fazem parte da chave.
- **Entrada e saída do lote na CLI.** A entrada é um arquivo indicado no comando. O resultado vai para a saída padrão ou para o destino indicado por `-o`. Avisos e diagnósticos vão para stderr. Na saída CSV, o resumo também vai para stderr. Na saída JSON, o resumo integra o resultado.
- **Ambiente de referência.** Medir o mesmo CSV sintético de 10 mil linhas na CLI e na Web, numa mesma máquina de desenvolvimento da dupla. Contar da solicitação de processamento até o resultado ficar pronto para exportar. Registrar equipamento, sistema, versões, entrada e tempos no relatório de revisão.
- **Manutenção dos DDDs.** Conferir a lista local antes da entrega. Se houver mudança, atualizar sua versão e registrar a referência oficial consultada. O processamento usa a lista versionada localmente.

## 6. Fora do escopo

- Consultas ao DICT, à Receita Federal ou a qualquer serviço externo.
- CNPJ alfanumérico.
- Telefones estrangeiros e telefones sem `+55`.
- Escritas de telefone diferentes das três aceitas.
- QR Code e BR Code (Pix Copia e Cola).
- Envio, recebimento ou simulação de transações.
- Geração de chaves sintéticas.
- Autenticação e contas de usuário.
- Histórico de lotes processados.
- Formatos de planilha além de CSV.
- Outros idiomas além do português.
