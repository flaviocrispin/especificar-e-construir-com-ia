# PRD: Classificador, Validador e Formatador de Chaves PIX

_Ferramenta de utilitários financeiros. Todas as chaves usadas em exemplos e testes são sintéticas._

## Dados do projeto

|                    |                                                       |
| ------------------ | ----------------------------------------------------- |
| **Participantes**  | Dupla de Desenvolvimento / Produto: Jéssica e Rebecca |
| **Situação**       | Em descoberta                                         |
| **Entrega-alvo**   | 18/12/2026                                            |
| **Design técnico** | design_classificador_pix.md (a criar)                 |

## Objetivos

- Conferir uma planilha de 10 mil chaves PIX em menos de 5 segundos, antes da importação em outro sistema.
- Acertar 100% dos casos do conjunto de testes de referência.
- Dar o mesmo resultado na CLI e na Web para a mesma entrada.

## Contexto e alinhamento estratégico

Pessoas desenvolvedoras, analistas de dados e equipes operacionais recebem planilhas com chaves PIX e precisam conferi-las antes de importá-las em outro sistema. Hoje essa conferência é manual ou depende de scripts avulsos. Erros como dígito verificador errado, telefone sem DDI, e-mail com espaços e chaves repetidas só aparecem na importação, quando corrigi-los custa mais caro.

O Classificador e Formatador de Chaves PIX recebe um texto qualquer e identifica o tipo de chave PIX: CPF, CNPJ, e-mail, telefone ou chave aleatória (EVP). Em seguida, valida o formato e os dígitos verificadores e devolve a chave em duas versões: a normalizada, que remove os separadores de máscara e preserva os caracteres que fazem parte da chave, e a formatada para exibição. Quando a chave é inválida, informa o motivo. A ferramenta funciona com uma chave por vez ou com uma planilha inteira. A CLI atende automações e pipelines; a Web atende conferências manuais. As duas usam o mesmo núcleo de regras.

Já existe um protótipo da CLI que valida uma chave por vez. Ele aceita formatos que esta versão rejeita: CNPJ alfanumérico, telefone estrangeiro, telefone sem `+55` e EVP sem hífens. Esse comportamento precisa ser ajustado.

## Premissas

- A validação de formato e de dígitos verificadores, sem consulta externa, basta para pegar os erros que hoje só aparecem na importação.
- As planilhas chegam como CSV UTF-8 exportado do Excel ou do Google Sheets, separado por `,` ou `;` e com uma coluna `chave`.
- Um lote típico tem cerca de 1 mil linhas. Limites de 100 mil linhas na CLI e 10 mil na Web cobrem os maiores lotes.
- Quem informa 11 dígitos sem `+55` quer dizer CPF. Telefones nas planilhas já vêm com `+55`.
- Para os volumes da Web, processar o arquivo no próprio navegador é rápido o bastante, e assim nenhum dado sai da máquina de quem usa.
- Um aviso para usar dados sintéticos é suficiente; bloquear dados reais não é viável nem necessário.

## Histórias e critérios de aceite

### História 1 — Validar uma chave avulsa

Como pessoa que confere chaves PIX, quero informar uma única chave e saber o tipo, se é válida e como formatá-la, para resolver rapidamente um caso específico.

**Critério 1.1** Dado que informo `529.982.247-25`, com ou sem espaços nas pontas, **Quando** peço a validação **Então** vejo o tipo CPF, a chave válida, a versão normalizada `52998224725` e a formatada `529.982.247-25`

**Critério 1.2** Dado que informo um CPF ou CNPJ com dígito verificador errado ou com todos os dígitos iguais **Quando** peço a validação **Então** vejo o tipo correspondente, a chave inválida e o motivo do erro

**Critério 1.3** Dado que informo um CNPJ alfanumérico, como `12.ABC.345/01DE-35` **Quando** peço a validação **Então** a chave é inválida e o motivo é "formato de chave PIX não reconhecido"

**Critério 1.4** Dado que informo `P.Ix+Tag@Exemplo.com` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave válida e a versão normalizada `p.ix+tag@exemplo.com`

**Critério 1.5** Dado que informo um e-mail com mais de 77 caracteres ou com caractere fora do ASCII, como `josé@exemplo.com` **Quando** peço a validação **Então** vejo o tipo e-mail, a chave inválida e o motivo do erro

**Critério 1.6** Dado que informo `+55 (61) 91234-5678` **Quando** peço a validação **Então** vejo o tipo telefone, a chave válida, a versão normalizada `+5561912345678` e a formatada `+55 (61) 91234-5678`

**Critério 1.7** Dado que informo o telefone fixo `+551133334444` **Quando** peço a validação **Então** vejo o tipo telefone, a chave válida e a versão formatada `+55 (11) 3333-4444`

**Critério 1.8** Dado que informo um telefone com DDD inexistente, como `+55 (20) 91234-5678`, ou com DDI diferente de `+55` **Quando** peço a validação **Então** vejo o tipo telefone, a chave inválida e o motivo do erro

**Critério 1.9** Dado que informo 11 dígitos sem `+55` que não formam um CPF válido, como `61912345678` **Quando** peço a validação **Então** vejo o tipo CPF, a chave inválida e o motivo "dígito verificador inválido"

**Critério 1.10** Dado que informo 10 dígitos sem `+55`, como `1133334444` **Quando** peço a validação **Então** a chave é inválida e o motivo é "formato de chave PIX não reconhecido"

**Critério 1.11** Dado que informo a chave aleatória `123E4567-E89B-12D3-A456-426655440000` **Quando** peço a validação **Então** vejo o tipo EVP, a chave válida e a versão normalizada em minúsculas, com hífens

**Critério 1.12** Dado que informo uma chave aleatória sem hífens **Quando** peço a validação **Então** a chave é inválida e o motivo diz que os hífens são obrigatórios

**Critério 1.13** Dado que informo um texto sem tipo reconhecível, como `texto qualquer` **Quando** peço a validação **Então** a chave é inválida e o motivo é "formato de chave PIX não reconhecido"

### História 2 — Conferir uma planilha

Como analista ou pessoa da equipe operacional, quero enviar uma planilha CSV e receber a mesma planilha anotada com o resultado de cada linha, para corrigir os problemas antes da importação.

**Critério 2.1** Dado que envio um CSV com cabeçalho e uma coluna `chave`, separado por `,` ou `;` **Quando** o processamento termina **Então** recebo as colunas originais, na mesma ordem e com o mesmo separador, acrescidas de `tipo`, `valida`, `chave_normalizada`, `chave_formatada`, `motivo_erro` e `duplicada`

**Critério 2.2** Dado que uma linha tem a coluna `chave` vazia ou só com espaços **Quando** o processamento termina **Então** a linha continua no arquivo, marcada como inválida, com o motivo "chave vazia"

**Critério 2.3** Dado que uma célula tem mais de uma chave **Quando** o processamento termina **Então** a linha é marcada como inválida, com o motivo "mais de uma chave na mesma célula"

**Critério 2.4** Dado que a mesma chave válida aparece em duas linhas com escritas diferentes, como `529.982.247-25` e `52998224725` **Quando** o processamento termina **Então** as duas linhas continuam no arquivo, marcadas como duplicadas

**Critério 2.5** Dado que o processamento terminou **Quando** vejo o resultado **Então** encontro o total de entradas, de válidas, de inválidas e a contagem por tipo

**Critério 2.6** Dado que envio um CSV sem a coluna `chave` ou com a estrutura quebrada **Quando** tento processá-lo **Então** o lote é interrompido sem gerar arquivo parcial e a mensagem indica o problema e, quando possível, a linha

**Critério 2.7** Dado que envio um CSV com mais de 100 mil linhas na CLI, ou mais de 10 mil na Web **Quando** tento processá-lo **Então** o lote é recusado antes de começar, com uma mensagem informando o limite

**Critério 2.8** Dado que envio um CSV de 10 mil linhas no ambiente de referência **Quando** o processamento começa **Então** ele termina em menos de 5 segundos

### História 3 — Validar chaves em automações

Como pessoa desenvolvedora, quero que a CLI tenha códigos de saída e formatos previsíveis, para usar a validação em scripts e pipelines.

**Critério 3.1** Dado que o lote foi processado e há chaves inválidas **Quando** executo a CLI sem `--strict` **Então** recebo o resultado e o código de saída é 0

**Critério 3.2** Dado que o lote foi processado e há chaves inválidas **Quando** executo a CLI com `--strict` **Então** recebo o resultado e o código de saída é 2

**Critério 3.3** Dado que informo um arquivo inexistente, um argumento desconhecido ou um CSV com a estrutura quebrada **Quando** executo a CLI **Então** vejo a mensagem de erro e o código de saída é 1

**Critério 3.4** Dado que peço a saída em JSON **Quando** o processamento termina **Então** recebo um objeto por linha, com as colunas originais e os campos de resultado, e o resumo do lote

**Critério 3.5** Dado que executo a CLI com `--mascarar` **Quando** o processamento termina **Então** os valores das chaves aparecem mascarados em todas as colunas, inclusive na coluna original `chave`, e o tipo, a validade, os motivos e o resumo não mudam

### História 4 — Conferir pela Web

Como pessoa da equipe operacional, quero validar uma chave ou uma planilha no navegador, para conferir os dados sem usar o terminal.

**Critério 4.1** Dado que digito uma chave no campo de validação **Quando** peço a validação **Então** vejo o mesmo resultado que a CLI daria para essa chave

**Critério 4.2** Dado que carrego uma planilha CSV **Quando** o processamento termina **Então** vejo o resumo do lote e posso baixar a planilha anotada

**Critério 4.3** Dado que carrego uma planilha CSV **Quando** ela é processada **Então** o conteúdo do arquivo não é enviado a nenhum servidor nem registrado em logs

**Critério 4.4** Dado que abro a Web ou processo um lote na CLI **Quando** a interface aparece **Então** vejo um aviso recomendando usar só dados sintéticos, e posso continuar normalmente

## Interação e design

Protótipo da tela Web (campo de chave avulsa, carregamento de planilha, resumo e download): a definir.

## Normalização e base de referência

- CPF e CNPJ numérico são normalizados para somente dígitos. O telefone preserva o `+` e o código do país, como em `+5561912345678`.
- O e-mail é normalizado para minúsculas e preserva os caracteres do endereço, como `.`, `+` e `@`. A EVP é normalizada para minúsculas com os hífens do UUID.
- O [`data/seed.json` do repositório `validador-documentos`](https://github.com/jessisaway/validador-documentos/blob/main/data/seed.json) contém os 15 casos iniciais de referência. O caso 6 cobre o telefone fixo com `+55` e o caso 9 cobre os 11 dígitos sem `+55`, tratados como CPF inválido.

## Perguntas em aberto

- Qual é o ambiente de referência da meta de 5 segundos?
- A chave aleatória deve ser só UUID versão 4, ou qualquer UUID no formato canônico serve?
- Qual é o padrão de mascaramento de cada tipo de chave? A Web também deve oferecer mascaramento?
- Nas duplicadas, todas as ocorrências são marcadas, ou a primeira fica sem marca?
- O e-mail precisa ter ponto no domínio, rejeitando algo como `fulano@localhost`?
- Quais variações de espaços, parênteses e hífen são aceitas em telefones com `+55`?
- Como a lista oficial de DDDs da Anatel é mantida atualizada?
- A CLI lê o lote de um arquivo, da entrada padrão ou dos dois? E grava a saída onde?
- Quais separadores indicam várias chaves na mesma célula?

## Fora do escopo

- Consultas ao DICT, à Receita Federal ou a qualquer serviço externo.
- CNPJ alfanumérico.
- Telefones estrangeiros.
- QR Code e BR Code (PIX Copia e Cola).
- Envio, recebimento ou simulação de transações.
- Geração de chaves sintéticas.
- Autenticação e contas de usuário.
- Histórico de lotes processados.
- Formatos de planilha além de CSV.
- Outros idiomas além do português.
