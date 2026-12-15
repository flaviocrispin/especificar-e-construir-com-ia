# Especificação: Classificador de Chaves Pix

_Baseada no [PRD](prd.md). Todas as chaves dos exemplos são sintéticas._

## Por quê

Pessoas desenvolvedoras, analistas de dados e equipes operacionais recebem planilhas com chaves Pix e precisam conferi-las antes de importá-las em outro sistema. Hoje a conferência é manual ou feita com scripts avulsos, e erros como dígito verificador errado, telefone sem DDI, e-mail com espaços e chaves repetidas só aparecem na importação, quando corrigi-los custa mais caro.

O Classificador recebe um texto, identifica o tipo de chave Pix (CPF, CNPJ numérico, e-mail, telefone ou chave aleatória), valida a entrada e devolve a chave normalizada e formatada, ou o motivo do erro. Funciona com uma chave por vez ou com uma planilha inteira, pela linha de comando (CLI) ou pelo navegador (Web), e as duas formas dão o mesmo resultado para a mesma entrada.

Metas da entrega:

- Conferir uma planilha de 10 mil chaves em menos de 5 segundos.
- Atender a todos os critérios de sucesso desta especificação.
- Dar o mesmo resultado na CLI e na Web para a mesma entrada.

## Escopo da entrega

| Fluxo                         | CLI | Web | Situação atual          |
| ----------------------------- | --- | --- | ----------------------- |
| Validar uma chave avulsa      | Sim | Sim | Disponível na CLI       |
| Conferir uma planilha CSV     | Sim | Sim | Previsto nesta entrega  |
| Mascarar chaves na saída      | Sim | Sim | Previsto nesta entrega  |

Os três fluxos fazem parte da entrega especificada. Hoje a CLI já valida chaves avulsas dos cinco tipos; o lote CSV, o mascaramento e a Web ainda serão construídos.

## Regras de classificação e validação

A entrada tem os espaços das pontas removidos. Uma entrada vazia é inválida com o motivo "chave vazia", e uma entrada com mais de 256 caracteres é inválida com o motivo "a chave excede 256 caracteres".

Os tipos são reconhecidos nesta ordem: e-mail, chave aleatória, telefone, CNPJ e CPF. O primeiro tipo que reconhece a forma da entrada determina o resultado, mesmo que a validação falhe depois. Se nenhum tipo reconhece a entrada, ela é inválida com o motivo "formato de chave PIX não reconhecido".

| Tipo            | Reconhecimento                                                        | Validação                                                                                                       | Normalizada                       | Formatada               |
| --------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------- |
| E-mail          | Contém `@`                                                            | Só caracteres ASCII, até 77 caracteres, um único `@`, estrutura de endereço válida e pelo menos um ponto no domínio | Minúsculas, preservando `.`, `+` e `@` | Igual à normalizada     |
| Chave aleatória | 32 caracteres hexadecimais, com ou sem hífens                         | Hífens obrigatórios no formato `8-4-4-4-12`, qualquer versão de UUID                                             | Minúsculas, com hífens            | Igual à normalizada     |
| Telefone        | Começa com `+` seguido de dígitos                                     | DDI `+55`, DDD existente, celular com 9 dígitos começando por 9 ou fixo com 8 dígitos começando por 2 a 5     | `+55`, DDD e número, sem espaços  | `+55 (DD) NNNNN-NNNN` ou `+55 (DD) NNNN-NNNN` |
| CNPJ            | 14 dígitos, com ou sem a máscara `00.000.000/0000-00`                 | Dígitos verificadores corretos e dígitos não todos iguais                                                       | Só dígitos, com zeros à esquerda  | `00.000.000/0000-00`    |
| CPF             | 11 dígitos, com ou sem a máscara `000.000.000-00`                     | Dígitos verificadores corretos e dígitos não todos iguais                                                       | Só dígitos                        | `000.000.000-00`        |

Regras complementares:

- Telefones são aceitos em três escritas: compacta (`+5561912345678`) e com as máscaras `+55 (61) 91234-5678` e `+55 (11) 3333-4444`. Outras variações de espaços, parênteses ou hífen são inválidas com o motivo "formato de telefone inválido".
- Onze dígitos sem `+55` são sempre tratados como CPF.
- A lista de DDDs válidos segue o plano de numeração da Anatel e tem uma versão identificada.
- CNPJ alfanumérico não é reconhecido.

Motivos de erro apresentados:

| Situação                                         | Motivo                                                   |
| ------------------------------------------------ | -------------------------------------------------------- |
| Entrada vazia ou só com espaços                  | chave vazia                                              |
| Entrada com mais de 256 caracteres               | a chave excede 256 caracteres                            |
| Nenhum tipo reconhece a entrada                  | formato de chave PIX não reconhecido                     |
| CPF ou CNPJ com dígitos todos iguais             | todos os dígitos são iguais                              |
| CPF ou CNPJ com dígito verificador errado        | dígito verificador inválido                              |
| Chave aleatória sem hífens                       | os hífens são obrigatórios na chave aleatória            |
| E-mail com caractere fora do ASCII               | o e-mail contém caracteres fora do ASCII                 |
| E-mail com mais de 77 caracteres                 | o e-mail excede 77 caracteres                            |
| E-mail com estrutura inválida                    | formato de e-mail inválido                               |
| E-mail sem ponto no domínio                      | o domínio do e-mail precisa ter pelo menos um ponto      |
| Telefone com DDI diferente de `+55`              | apenas telefones com DDI +55 são aceitos                 |
| Telefone com DDD inexistente                     | DDD inexistente                                          |
| Telefone fora das escritas aceitas               | formato de telefone inválido                             |
| Número que não é fixo nem celular                | número de telefone inválido para fixo ou celular         |
| Mais de uma chave na mesma célula (só no lote)   | mais de uma chave na mesma célula                        |

## Jornadas do usuário

### Jornada 1 — Validar uma chave avulsa

Uma analista recebe por mensagem a chave `+55 (61) 91234-5678` e quer saber se pode cadastrá-la.

1. Informa a chave na CLI ou no campo de validação da Web.
2. Vê o tipo (telefone), se é válida (sim), a versão normalizada (`+5561912345678`) e a formatada (`+55 (61) 91234-5678`).
3. Se a chave for inválida, vê o tipo reconhecido, quando houver, e o motivo do erro em português.

### Jornada 2 — Conferir uma planilha pela CLI

Um desenvolvedor integra a conferência num pipeline que recebe um CSV exportado do Excel, com uma coluna `chave`.

1. Executa o comando de lote na CLI, apontando para o arquivo.
2. Recebe a mesma planilha, com as colunas originais e o mesmo separador, acrescida do resultado de cada linha.
3. Vê o resumo do lote: total de entradas, válidas, inválidas e contagem por tipo.
4. Usa o código de saída para decidir se o pipeline continua; com `--strict`, chaves inválidas interrompem o pipeline.
5. Quando precisa compartilhar o resultado, usa `--json` para obter um objeto por linha ou `--mascarar` para ocultar parte das chaves.

### Jornada 3 — Conferir uma planilha pela Web

Uma pessoa da equipe operacional precisa conferir uma planilha de mil chaves antes da importação e não usa terminal.

1. Abre a página e vê o aviso recomendando usar só dados sintéticos.
2. Carrega o CSV. O arquivo é processado no próprio navegador, sem ser enviado a nenhum servidor.
3. Acompanha o progresso em linhas e em porcentagem e pode cancelar o lote.
4. Vê o resumo e uma tabela com as primeiras 50 linhas do filtro escolhido.
5. Decide se quer mascarar as chaves (opção desligada por padrão) e baixa a planilha anotada.

## Critérios de sucesso

### Chave avulsa

**1.1** **Dado** que informo `529.982.247-25`, com ou sem espaços nas pontas **Quando** peço a validação **Então** vejo o tipo CPF, a chave válida, a versão normalizada `52998224725` e a formatada `529.982.247-25`

**1.2** **Dado** que informo `529.982.247-26` **Quando** peço a validação **Então** vejo o tipo CPF, a chave inválida e o motivo "dígito verificador inválido"

**1.3** **Dado** que informo `111.111.111-11` **Quando** peço a validação **Então** vejo o tipo CPF, a chave inválida e o motivo "todos os dígitos são iguais"

**1.4** **Dado** que informo `11.222.333/0001-81` **Quando** peço a validação **Então** vejo o tipo CNPJ, a chave válida, a versão normalizada `11222333000181` e a formatada `11.222.333/0001-81`

**1.5** **Dado** que informo o CNPJ alfanumérico `12.ABC.345/01DE-35` **Quando** peço a validação **Então** a chave é inválida, sem tipo, e o motivo é "formato de chave PIX não reconhecido"

**1.6** **Dado** que informo `P.Ix+Tag@Exemplo.com` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave válida e a versão normalizada `p.ix+tag@exemplo.com`

**1.7** **Dado** que informo `josé@exemplo.com` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave inválida e o motivo "o e-mail contém caracteres fora do ASCII"

**1.8** **Dado** que informo um e-mail com mais de 77 caracteres **Quando** peço a validação **Então** vejo o tipo e-mail, a chave inválida e o motivo "o e-mail excede 77 caracteres"

**1.9** **Dado** que informo `fulano@localhost` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave inválida e o motivo "o domínio do e-mail precisa ter pelo menos um ponto"

**1.10** **Dado** que informo `+55 (61) 91234-5678` **Quando** peço a validação **Então** vejo o tipo telefone, a chave válida, a versão normalizada `+5561912345678` e a formatada `+55 (61) 91234-5678`

**1.11** **Dado** que informo o telefone fixo `+551133334444` **Quando** peço a validação **Então** vejo o tipo telefone, a chave válida e a versão formatada `+55 (11) 3333-4444`

**1.12** **Dado** que informo `+55 (20) 91234-5678` **Quando** peço a validação **Então** vejo o tipo telefone, a chave inválida e o motivo "DDD inexistente"

**1.13** **Dado** que informo `+1 2025550123` **Quando** peço a validação **Então** vejo o tipo telefone, a chave inválida e o motivo "apenas telefones com DDI +55 são aceitos"

**1.14** **Dado** que informo `+55 61 91234-5678` **Quando** peço a validação **Então** vejo o tipo telefone, a chave inválida e o motivo "formato de telefone inválido"

**1.15** **Dado** que informo `61912345678`, 11 dígitos sem `+55` **Quando** peço a validação **Então** vejo o tipo CPF, a chave inválida e o motivo "dígito verificador inválido"

**1.16** **Dado** que informo `1133334444`, 10 dígitos sem `+55` **Quando** peço a validação **Então** a chave é inválida, sem tipo, e o motivo é "formato de chave PIX não reconhecido"

**1.17** **Dado** que informo `123E4567-E89B-12D3-A456-426655440000` **Quando** peço a validação **Então** vejo o tipo chave aleatória, a chave válida e a versão normalizada `123e4567-e89b-12d3-a456-426655440000`

**1.18** **Dado** que informo `123e4567e89b12d3a456426655440000` **Quando** peço a validação **Então** vejo o tipo chave aleatória, a chave inválida e o motivo "os hífens são obrigatórios na chave aleatória"

**1.19** **Dado** que informo `texto qualquer` **Quando** peço a validação **Então** a chave é inválida, sem tipo, e o motivo é "formato de chave PIX não reconhecido"

**1.20** **Dado** que informo uma entrada só com espaços **Quando** peço a validação **Então** a chave é inválida, sem tipo, e o motivo é "chave vazia"

### Planilha CSV

**2.1** **Dado** que envio um CSV UTF-8 com cabeçalho e uma coluna `chave`, separado por `,` ou `;` **Quando** o processamento termina **Então** recebo as colunas originais, na mesma ordem e com o mesmo separador, acrescidas de `tipo`, `valida`, `chave_normalizada`, `chave_formatada`, `motivo_erro` e `duplicada`

**2.2** **Dado** que uma linha tem a coluna `chave` vazia ou só com espaços **Quando** o processamento termina **Então** a linha continua no arquivo, marcada como inválida, com o motivo "chave vazia"

**2.3** **Dado** que uma célula tem mais de uma chave **Quando** o processamento termina **Então** a linha é marcada como inválida, com o motivo "mais de uma chave na mesma célula"

**2.4** **Dado** que a mesma chave válida aparece em duas linhas com escritas diferentes, como `529.982.247-25` e `52998224725` **Quando** o processamento termina **Então** as duas linhas continuam no arquivo e ambas são marcadas como duplicadas, inclusive a primeira ocorrência

**2.5** **Dado** que o processamento terminou **Quando** vejo o resultado **Então** encontro o total de entradas, de válidas, de inválidas e a contagem por tipo

**2.6** **Dado** que envio um CSV sem a coluna `chave` ou com a estrutura quebrada **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo parcial e a mensagem indica o problema e, quando possível, a linha

**2.7** **Dado** que envio um CSV com mais de 100 mil linhas na CLI, ou mais de 10 mil na Web **Quando** tento processá-lo **Então** o lote é recusado antes de começar, com uma mensagem informando o limite

**2.8** **Dado** que envio um CSV de 10 mil linhas **Quando** o processamento começa **Então** ele termina em menos de 5 segundos

**2.9** **Dado** que envio um CSV vazio ou só com o cabeçalho **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo e a mensagem diz que a planilha não tem linhas de dados

### Automação pela CLI

**3.1** **Dado** que o lote foi processado e há chaves inválidas **Quando** executo a CLI sem `--strict` **Então** recebo o resultado e o código de saída é 0

**3.2** **Dado** que o lote foi processado e há chaves inválidas **Quando** executo a CLI com `--strict` **Então** recebo o resultado e o código de saída é 2

**3.3** **Dado** que informo um arquivo inexistente, um argumento desconhecido ou um CSV com a estrutura quebrada **Quando** executo a CLI **Então** vejo a mensagem de erro e o código de saída é 1

**3.4** **Dado** que peço a saída em JSON **Quando** o processamento termina **Então** recebo um objeto por linha, com as colunas originais e os campos de resultado, e o resumo do lote

**3.5** **Dado** que executo a CLI com `--mascarar` **Quando** o processamento termina **Então** os valores das chaves aparecem mascarados em todas as colunas, inclusive na coluna original `chave`, conforme a tabela de mascaramento, e o tipo, a validade, os motivos e o resumo não mudam

### Web

**4.1** **Dado** que digito uma chave no campo de validação **Quando** peço a validação **Então** vejo o mesmo resultado que a CLI daria para essa chave

**4.2** **Dado** que carrego uma planilha CSV **Quando** o processamento termina **Então** vejo o resumo do lote, as primeiras 50 linhas do filtro escolhido e posso baixar a planilha anotada

**4.3** **Dado** que carrego uma planilha CSV **Quando** ela é processada **Então** o conteúdo do arquivo não é enviado a nenhum servidor nem registrado em logs

**4.4** **Dado** que abro a Web ou processo um lote na CLI **Quando** a interface aparece **Então** vejo um aviso recomendando usar só dados sintéticos, e posso continuar normalmente

**4.5** **Dado** que carreguei uma planilha CSV **Quando** o processamento está em andamento **Então** vejo o progresso em linhas e em porcentagem, o botão de processar fica desabilitado e posso cancelar o lote

**4.6** **Dado** que o lote foi processado na Web **Quando** ativo "Mascarar chaves no CSV" e baixo a planilha **Então** recebo o mesmo resultado que a CLI daria com `--mascarar`; com a opção desligada, que é o padrão, recebo a planilha sem máscara

### Mascaramento

O mascaramento mantém visível só uma parte de cada chave:

| Tipo            | Original                               | Mascarada                              |
| --------------- | -------------------------------------- | -------------------------------------- |
| CPF             | `529.982.247-25`                       | `***.982.247-**`                       |
| CNPJ            | `11.222.333/0001-81`                   | `**.222.333/****-**`                   |
| E-mail          | `p.ix+tag@exemplo.com`                 | `p***@exemplo.com`                     |
| Telefone        | `+55 (61) 91234-5678`                  | `+55 (61) *****-5678`                  |
| Chave aleatória | `123e4567-e89b-12d3-a456-426655440000` | `123e4567-****-****-****-********0000` |

## Decisões para a entrega

- **Múltiplas chaves em uma célula.** Depois de ler o CSV, considerar vírgula, ponto e vírgula ou quebra de linha dentro da célula como possíveis separadores. Aplicar o critério 2.3 quando houver pelo menos duas partes não vazias e cada uma tiver um tipo de chave reconhecível, mesmo que a validação de uma delas falhe. Espaços dentro de um telefone formatado fazem parte da chave.
- **Entrada e saída do lote na CLI.** A entrada é um arquivo indicado no comando. O resultado vai para a saída padrão ou para o destino indicado por `-o`. Avisos e diagnósticos vão para stderr. Na saída CSV, o resumo também vai para stderr. Na saída JSON, o resumo integra o resultado.
- **Ambiente de referência.** Medir o mesmo CSV sintético de 10 mil linhas na CLI e na Web, numa mesma máquina de desenvolvimento da dupla. Contar da solicitação de processamento até o resultado ficar pronto para exportar. Registrar equipamento, sistema, versões, entrada e tempos no relatório de revisão.
- **Manutenção dos DDDs.** Conferir a lista local antes da entrega. Se houver mudança, atualizar sua versão e registrar a referência oficial consultada. O processamento usa a lista versionada localmente.

## Fora do escopo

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
