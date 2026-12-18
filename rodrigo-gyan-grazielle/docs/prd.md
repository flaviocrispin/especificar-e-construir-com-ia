# PRD: Validador de fornecedores para homologação

> Projeto do DiverseDev 2026 (Ada Tech + Mercado Eletrônico).

## Dados do projeto

| | |
|---|---|
| Participantes | Rodrigo, Gyan e Grazielle, com apoio de IA |
| Situação | Em desenvolvimento |
| Entrega-alvo | Final do DiverseDev 2026 |
| Design técnico | `design.md` |
| Protótipo | `docs/prototipo/` (ME.Valida - Protótipo) |

## Objetivos

- Permitir que a equipe de homologação valide um fornecedor em uma única consulta, com resposta em menos de 5 segundos quando a Receita Federal está disponível.
- Explicar toda reprovação: cada resultado INAPTO lista todos os motivos que o causaram.
- Nunca aprovar nem reprovar um fornecedor por falha técnica: falhas de consulta resultam em NÃO VERIFICADO.
- Cobrir 100% das regras de negócio com testes automatizados que não dependem da consulta real à Receita Federal.

## Contexto e alinhamento estratégico

Antes de comprar de uma empresa, a área de compras precisa confirmar que ela
está regular. Hoje a equipe de cadastro e homologação de fornecedores faz
essa conferência manualmente: consulta o CNPJ, verifica se a empresa está
ativa, se não é recém-aberta e se atua no ramo do que vai ser comprado. O
processo é repetitivo, sujeito a erro e nem sempre deixa registrado o
motivo de uma reprovação.

A ferramenta automatiza essas quatro checagens a partir de um CNPJ e de um
tipo de compra, usando dados públicos da Receita Federal obtidos por uma
API gratuita. Isso reduz o risco de comprar de fornecedores irregulares e
libera a equipe para os casos que exigem análise humana.

## Premissas

- A equipe valida um fornecedor por vez, abrindo a página da ferramenta no navegador, digitando o CNPJ, escolhendo o tipo de compra numa lista e lendo o resultado na tela. Cada consulta recebe um único CNPJ; não há envio de lista ou arquivo com vários fornecedores.
- A ferramenta roda no computador da analista e só é acessada por ela (endereço local), sem publicação na internet.
- A página é responsiva: tem um layout para desktop e outro para telas estreitas, do tamanho de um celular. A ferramenta continua acessível só pelo endereço local.
- A BrasilAPI, pública, gratuita e sem chave, fornece situação cadastral, data de abertura e CNAEs principal e secundários.
- A consulta tem tempo limite de 10 segundos, sem nova tentativa automática.
- "Atuar no ramo da compra" significa ter o CNAE principal ou pelo menos um CNAE secundário na lista de CNAEs aceitos para o tipo de compra.
- A analista informa só o CNPJ e o tipo de compra, nunca os CNAEs. A ferramenta busca na Receita Federal o CNAE principal e todos os secundários do fornecedor e confere todos eles, qualquer que seja a quantidade.
- Os tipos de compra formam uma lista fechada (ex.: `material_escritorio`, `informatica`, `limpeza`), mantida num arquivo de configuração junto com seu nome de exibição (ex.: "Material de escritório", "Informática", "Limpeza") e seus CNAEs. A tela e os textos de resultado usam o nome de exibição.
- Só a situação cadastral ATIVA é aceita. SUSPENSA, INAPTA, BAIXADA e NULA reprovam.
- O tempo de abertura é contado em dias corridos até a data da consulta, no fuso de Brasília. 180 dias ou mais é aceito.
- Um CNPJ que a Receita Federal informa não existir (404 com essa confirmação no corpo da resposta) é uma resposta definitiva e reprova o fornecedor. Qualquer outro erro, indisponibilidade, demora ou limite de consultas não são: resultam em NÃO VERIFICADO.

## Histórias e critérios de aceite

### História 1: Validar um fornecedor

Como analista de homologação, quero informar um CNPJ e um tipo de compra,
para saber se posso homologar o fornecedor.

**Critério 1.1**
Dado um CNPJ válido de uma empresa ATIVA, aberta há mais de 180 dias e com CNAE principal na lista do tipo `informatica`
Quando informo esse CNPJ, escolho o tipo Informática e clico em Validar
Então vejo o resultado APTO, com a razão social, o CNPJ formatado, o tipo de compra e "Ramo atendido por: CNAE principal <código>"

**Critério 1.2**
Dado uma empresa ATIVA, aberta há mais de 180 dias, cujo CNAE principal não está na lista do tipo, mas um CNAE secundário está
Quando informo esse CNPJ, escolho o tipo e clico em Validar
Então vejo APTO e "Ramo atendido por: CNAE secundário <código>"

**Critério 1.3**
Dado uma empresa ATIVA, com CNAE compatível, aberta há exatamente 180 dias
Quando informo esse CNPJ, escolho o tipo e clico em Validar
Então vejo APTO

**Critério 1.4**
Dado o mesmo CNPJ válido digitado no campo como `12.345.678/0001-95` e como `12345678000195`
Quando valido cada formato
Então os dois produzem o mesmo resultado

**Critério 1.5**
Dado que cliquei em Validar com um CNPJ válido
Quando a consulta à Receita Federal está em andamento
Então vejo a mensagem "Consultando a Receita Federal..."
E o botão Validar fica desativado até o resultado aparecer

### História 2: Entender por que o fornecedor foi reprovado

Como analista de homologação, quero ver todos os motivos de reprovação de
uma vez, para informar ao fornecedor tudo o que ele precisa regularizar.

**Critério 2.1**
Dado uma empresa com situação SUSPENSA, INAPTA, BAIXADA ou NULA
Quando valido o fornecedor
Então vejo INAPTO com o motivo "Situação cadastral: <SITUAÇÃO> (exigido: ATIVA)"

**Critério 2.2**
Dado uma empresa aberta há 179 dias
Quando valido o fornecedor
Então vejo INAPTO com o motivo "Empresa aberta há 179 dias (mínimo: 180 dias)"

**Critério 2.3**
Dado uma empresa em que nem o CNAE principal nem os secundários estão na lista do tipo `informatica`
Quando valido o fornecedor com o tipo Informática
Então vejo INAPTO com o motivo "Nenhum CNAE da empresa atende ao tipo de compra Informática"

**Critério 2.4**
Dado uma empresa BAIXADA, aberta há 90 dias e sem CNAE compatível
Quando valido o fornecedor
Então vejo INAPTO com os três motivos listados e numerados
E o resumo "3 motivos — informe todos ao fornecedor."

**Critério 2.5**
Dado um CNPJ com dígitos verificadores válidos que não existe na Receita
Quando a Receita Federal responde que o CNPJ não foi encontrado
Então vejo INAPTO com o motivo "CNPJ não encontrado na Receita Federal"

### História 3: Corrigir uma entrada errada

Como analista de homologação, quero ser avisado na hora quando digito algo
errado, para corrigir a entrada sem esperar uma consulta.

**Critério 3.1**
Dado um CNPJ com dígitos verificadores incorretos
Quando valido o fornecedor
Então vejo INAPTO com o motivo "CNPJ inválido"
E nenhuma consulta é feita à Receita Federal

**Critério 3.2**
Dado um CNPJ com sequência repetida, como `00000000000000`, ou com quantidade de dígitos diferente de 14
Quando valido o fornecedor
Então vejo INAPTO com o motivo "CNPJ inválido"
E nenhuma consulta é feita à Receita Federal

**Critério 3.3**
Dado o arquivo de configuração com os tipos `material_escritorio`, `informatica` e `limpeza`
Quando abro a página da ferramenta
Então a lista de tipos de compra mostra exatamente esses três tipos, só pelo nome de exibição, sem os CNAEs (Material de escritório, Informática, Limpeza)
E se a página receber um tipo que não está no arquivo, vejo a mensagem "Tipo de compra inválido" abaixo do campo e nenhuma consulta é feita à Receita Federal

**Critério 3.4**
Dado o campo CNPJ vazio ou nenhum tipo de compra escolhido
Quando clico em Validar
Então vejo, abaixo do campo, "Informe o CNPJ" ou "Escolha o tipo de compra"
E o resultado anterior some, dando lugar ao aviso "Nenhuma consulta foi feita. Corrija os campos acima."
E nenhuma consulta é feita à Receita Federal

### História 4: Falha na consulta

Como analista de homologação, quero saber quando a ferramenta não conseguiu
verificar o fornecedor, para não reprovar uma empresa regular nem aprovar
uma irregular por falha técnica.

**Critério 4.1**
Dado que a Receita Federal está fora do ar, retorna erro ou não responde dentro do tempo limite
Quando valido um CNPJ válido
Então vejo NÃO VERIFICADO com a causa e o botão Tentar novamente, que repete a mesma consulta
E a causa é:
- "A Receita Federal não respondeu corretamente (erro <código>). Tente novamente." quando a Receita Federal está fora do ar, responde com erro ou diz "não encontrado" sem confirmar que o CNPJ não existe (ex.: erro 503, erro 404);
- "Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente." quando não há conexão com a Receita Federal;
- "A resposta da Receita Federal não pôde ser lida." quando a resposta não pode ser lida;
- a do Critério 4.5, quando a Receita Federal não responde dentro do tempo limite.

**Critério 4.2**
Dado que a Receita Federal recusa a consulta por excesso de requisições (429)
Quando valido um CNPJ válido
Então vejo NÃO VERIFICADO com a causa "Limite de consultas à Receita Federal atingido. Aguarde alguns minutos."

**Critério 4.3**
Dado que a Receita Federal responde sem a situação cadastral, a data de abertura, os CNAEs ou a razão social
Quando valido o fornecedor
Então vejo NÃO VERIFICADO indicando qual informação faltou, como "A resposta da Receita Federal veio sem a data de abertura."

**Critério 4.4**
Dado que a Receita Federal retorna uma data de abertura posterior à data da consulta
Quando valido o fornecedor
Então vejo NÃO VERIFICADO com a causa "Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta."
E nenhum motivo de reprovação é listado

**Critério 4.5**
Dado que a Receita Federal não responde em até 10 segundos
Quando valido um CNPJ válido
Então vejo NÃO VERIFICADO com a causa "Tempo limite atingido: a Receita Federal não respondeu em 10 segundos."
E a ferramenta não tenta consultar de novo sozinha

### História 5: Manter os tipos de compra

Como responsável pela ferramenta, quero cadastrar tipos de compra e seus
CNAEs num arquivo, para ajustar as regras sem mexer no código.

**Critério 5.1**
Dado que adicionei ao arquivo de configuração o tipo `limpeza` com seu nome de exibição e seus CNAEs
Quando valido um fornecedor com o tipo Limpeza
Então a ferramenta aceita o tipo e usa esses CNAEs na regra de ramo

**Critério 5.2**
Dado CNAEs escritos no arquivo com ou sem pontuação (`4761-0/03` ou `4761003`)
Quando a ferramenta compara com os CNAEs da Receita Federal
Então a comparação considera só os dígitos

**Critério 5.3**
Dado que o arquivo de configuração está ausente ou mal formatado
Quando abro a página da ferramenta
Então vejo o aviso "Não foi possível ler o arquivo de configuração" com o detalhe do problema no arquivo
E o formulário aparece desativado
E nenhuma consulta é feita à Receita Federal

## Interação e design

Aplicação web local chamada ME.Valida, aberta no navegador em
`http://127.0.0.1:5000`. A página tem o título "Validar fornecedor", o campo
CNPJ, a lista de tipos de compra e o botão Validar. O resultado aparece na
mesma página, abaixo do formulário, num cartão com o status em destaque (APTO,
INAPTO ou NÃO VERIFICADO), um resumo curto, os dados do fornecedor (razão
social quando conhecida, CNPJ e tipo de compra) e o ramo atendido, os motivos
ou a causa. Antes da primeira validação, esse espaço mostra "O resultado
aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos."

A página é responsiva: em telas estreitas, do tamanho de um celular, os
campos e os dados do resultado ficam em uma coluna. O layout de cada estado,
nos dois formatos, está no protótipo em `docs/prototipo/`, e os detalhes
estão no design técnico. O protótipo é só uma referência visual e interativa,
com dados fictícios: não faz consultas reais e seu código não é reaproveitado
na aplicação.

## Perguntas em aberto

- Quais tipos de compra entram no MVP e quais CNAEs cada um aceita? Sugestão a validar com a área de compras: `material_escritorio` (4761-0/03, 4647-8/01), `informatica` (4751-2/01, 4651-6/01), `limpeza` (4649-4/08, 8121-4/00).
- A BrasilAPI é estável o bastante e devolve sempre os campos necessários? Confirmar com consultas reais antes da entrega, inclusive o formato exato da resposta 404 para um CNPJ inexistente. Se não for, a substituta é a ReceitaWS (limite de 3 consultas por minuto).

Decididas no design técnico: API (BrasilAPI), tempo limite (10 s, sem nova
tentativa), tecnologia da interface (Flask), data de abertura no futuro
(Critério 4.4), formato da configuração (TOML), local do arquivo de configuração
e layout do resultado.

## Decisões

- **Lista de tipos de compra: alternativa A (só o nome do tipo), escolhida depois do teste de clique no protótipo.** A analista escolhe o tipo pelo que vai comprar, e não pelo código CNAE; com os CNAEs (alternativa B), as opções ficam longas e são cortadas na lista do celular quando um tipo aceita muitos CNAEs. Os CNAEs continuam visíveis onde importam: no resultado APTO ("Ramo atendido por: CNAE principal/secundário <código>") e, para quem mantém a ferramenta, no arquivo de configuração. A alternativa B fica descartada no MVP.
- **Quantidade de motivos de um INAPTO: de 1 a 3.** As regras só geram três motivos possíveis ao mesmo tempo: situação cadastral, tempo de abertura e ramo (Critério 2.4). CNPJ inválido e CNPJ não encontrado geram um único motivo e encerram a validação antes das outras regras. Por isso, o estado extremo de "8 motivos" sugerido no feedback da Aula 04 não pode acontecer na aplicação e foi desconsiderado, em acordo com o professor. O protótipo mostra o mínimo (1 motivo) e o máximo real (3 motivos).

## Fora do escopo

- Validação em lote (lista ou arquivo com vários CNPJs): a ferramenta valida um fornecedor por consulta.
- Informar ou editar CNAEs do fornecedor: eles vêm sempre da Receita Federal, pela API.
- Aplicativo de celular nativo ou API pública para outros sistemas (a versão para celular é a mesma página, responsiva).
- Login, cadastro de usuários ou controle de acesso.
- Publicação na internet ou em servidor compartilhado.
- Linha de comando (substituída pela interface web).
- Saída em formato para outros programas, como JSON.
- Histórico ou banco de dados das consultas.
- Outras certidões e checagens: CND federal, FGTS, débitos trabalhistas, Simples Nacional, sanções (CEIS/CNEP) e protestos.
- Cache das respostas da Receita Federal.
- Integração com sistemas de compras, como ERP ou a plataforma do Mercado Eletrônico.
- Fornecedores pessoa física (CPF) ou estrangeiros.
- Cadastro de tipos de compra pela própria ferramenta.
- Busca de tipo de compra por texto livre.
- Mostrar os CNAEs aceitos na lista de tipos de compra (alternativa B, descartada no MVP).
