# PRD: Validador de fornecedores para homologação

> Projeto do DiverseDev 2026 (Ada Tech + Mercado Eletrônico).

## Dados do projeto

| | |
|---|---|
| Participantes | Rodrigo, Gyan e Grazielle, com apoio de IA |
| Situação | Em descoberta |
| Entrega-alvo | Final do DiverseDev 2026 |
| Design técnico | `design_validador_fornecedores.md` |

## Objetivos

- Permitir que a equipe de homologação valide um fornecedor em uma única consulta, com resposta em menos de 5 segundos quando a API está disponível.
- Explicar toda reprovação: cada resultado INAPTO lista todos os motivos que o causaram.
- Nunca aprovar nem reprovar um fornecedor por falha técnica: falhas de consulta resultam em NÃO VERIFICADO.
- Cobrir 100% das regras de negócio com testes automatizados que não dependem da API real.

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

- A equipe valida um fornecedor por vez, rodando um comando no terminal e lendo o resultado na tela.
- A BrasilAPI, pública, gratuita e sem chave, fornece situação cadastral, data de abertura e CNAEs principal e secundários.
- A consulta tem tempo limite de 10 segundos, sem nova tentativa automática.
- "Atuar no ramo da compra" significa ter o CNAE principal ou pelo menos um CNAE secundário na lista de CNAEs aceitos para o tipo de compra.
- Os tipos de compra formam uma lista fechada (ex.: `material_escritorio`, `informatica`, `limpeza`), mantida num arquivo de configuração junto com seus CNAEs.
- Só a situação cadastral ATIVA é aceita. SUSPENSA, INAPTA, BAIXADA e NULA reprovam.
- O tempo de abertura é contado em dias corridos até a data da consulta, no fuso de Brasília. 180 dias ou mais é aceito.
- Um CNPJ que a API informa não existir (404 com essa confirmação no corpo da resposta) é uma resposta definitiva e reprova o fornecedor. Qualquer outro erro, indisponibilidade, demora ou limite de consultas não são: resultam em NÃO VERIFICADO.

## Histórias e critérios de aceite

### História 1: Validar um fornecedor

Como analista de homologação, quero informar um CNPJ e um tipo de compra,
para saber se posso homologar o fornecedor.

**Critério 1.1**
Dado um CNPJ válido de uma empresa ATIVA, aberta há mais de 180 dias e com CNAE principal na lista do tipo `material_escritorio`
Quando valido esse CNPJ com o tipo `material_escritorio`
Então vejo o resultado APTO, com a razão social, o CNPJ formatado e o tipo de compra

**Critério 1.2**
Dado uma empresa ATIVA, aberta há mais de 180 dias, cujo CNAE principal não está na lista do tipo, mas um CNAE secundário está
Quando valido o fornecedor para esse tipo
Então vejo APTO e a informação de qual CNAE atendeu ao ramo

**Critério 1.3**
Dado uma empresa ATIVA, com CNAE compatível, aberta há exatamente 180 dias
Quando valido o fornecedor
Então vejo APTO

**Critério 1.4**
Dado o mesmo CNPJ válido escrito como `12.345.678/0001-90` e como `12345678000190`
Quando valido cada formato
Então os dois produzem o mesmo resultado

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
Quando valido o fornecedor com o tipo `informatica`
Então vejo INAPTO com o motivo de que nenhum CNAE da empresa é compatível com o tipo de compra

**Critério 2.4**
Dado uma empresa BAIXADA, aberta há 90 dias e sem CNAE compatível
Quando valido o fornecedor
Então vejo INAPTO com os três motivos listados

**Critério 2.5**
Dado um CNPJ com dígitos verificadores válidos que não existe na Receita
Quando a API responde que o CNPJ não foi encontrado
Então vejo INAPTO com o motivo "CNPJ não encontrado na Receita Federal"

### História 3: Corrigir uma entrada errada

Como analista de homologação, quero ser avisado na hora quando digito algo
errado, para corrigir o comando sem esperar uma consulta.

**Critério 3.1**
Dado um CNPJ com dígitos verificadores incorretos
Quando valido o fornecedor
Então vejo INAPTO com o motivo "CNPJ inválido"
E nenhuma consulta é feita à API

**Critério 3.2**
Dado um CNPJ com sequência repetida, como `00000000000000`, ou com quantidade de dígitos diferente de 14
Quando valido o fornecedor
Então vejo INAPTO com o motivo "CNPJ inválido"
E nenhuma consulta é feita à API

**Critério 3.3**
Dado um tipo de compra que não está no arquivo de configuração, como `moveis`
Quando valido o fornecedor
Então vejo uma mensagem de erro com a lista dos tipos aceitos
E nenhuma consulta é feita à API
E não é exibido APTO, INAPTO nem NÃO VERIFICADO

### História 4: Falha na consulta

Como analista de homologação, quero saber quando a ferramenta não conseguiu
verificar o fornecedor, para não reprovar uma empresa regular nem aprovar
uma irregular por falha técnica.

**Critério 4.1**
Dado que a API está fora do ar, retorna erro ou não responde dentro do tempo limite
Quando valido um CNPJ válido
Então vejo NÃO VERIFICADO com uma descrição curta do erro e a sugestão de tentar mais tarde

**Critério 4.2**
Dado que a API recusa a consulta por excesso de requisições (429)
Quando valido um CNPJ válido
Então vejo NÃO VERIFICADO com o motivo "Limite de consultas da API atingido"

**Critério 4.3**
Dado que a API responde sem a situação cadastral, a data de abertura, os CNAEs ou a razão social
Quando valido o fornecedor
Então vejo NÃO VERIFICADO indicando qual informação faltou

**Critério 4.4**
Dado que a API retorna uma data de abertura posterior à data da consulta
Quando valido o fornecedor
Então vejo NÃO VERIFICADO informando que a data de abertura é inconsistente

**Critério 4.5**
Dado que a API não responde em até 10 segundos
Quando valido um CNPJ válido
Então vejo NÃO VERIFICADO informando que o tempo limite foi atingido
E a ferramenta não tenta consultar de novo

### História 5: Manter os tipos de compra

Como responsável pela ferramenta, quero cadastrar tipos de compra e seus
CNAEs num arquivo, para ajustar as regras sem mexer no código.

**Critério 5.1**
Dado que adicionei ao arquivo de configuração o tipo `limpeza` com seus CNAEs
Quando valido um fornecedor com o tipo `limpeza`
Então a ferramenta aceita o tipo e usa esses CNAEs na regra de ramo

**Critério 5.2**
Dado CNAEs escritos no arquivo com ou sem pontuação (`4761-0/03` ou `4761003`)
Quando a ferramenta compara com os CNAEs da API
Então a comparação considera só os dígitos

**Critério 5.3**
Dado que o arquivo de configuração está ausente ou mal formatado
Quando executo a ferramenta
Então vejo uma mensagem de erro indicando o problema no arquivo
E nenhuma consulta é feita à API

### História 6: Usar o resultado em scripts

Como responsável pela ferramenta, quero que cada resultado tenha um código
de saída próprio, para que um script saiba o resultado sem ler o texto.

**Critério 6.1**
Dado qualquer validação concluída
Quando a ferramenta termina
Então o código de saída é 0 para APTO, 1 para INAPTO e 3 para NÃO VERIFICADO

**Critério 6.2**
Dado um tipo de compra desconhecido, argumentos faltando ou um arquivo de configuração inválido
Quando a ferramenta termina
Então o código de saída é 2

## Interação e design

Ferramenta de linha de comando. Exemplo de uso e saída esperados:

```
$ validar-fornecedor 12.345.678/0001-90 material_escritorio

Fornecedor: EMPRESA EXEMPLO LTDA (12.345.678/0001-90)
Tipo de compra: material_escritorio
Resultado: INAPTO
Motivos:
  - Situação cadastral: BAIXADA (exigido: ATIVA)
  - Empresa aberta há 92 dias (mínimo: 180 dias)
```

O formato da saída nos demais casos (resultado APTO, sem razão social, NÃO VERIFICADO e erros de uso) está detalhado no design técnico.

## Perguntas em aberto

- Quais tipos de compra entram no MVP e quais CNAEs cada um aceita? Sugestão a validar com a área de compras: `material_escritorio` (4761-0/03, 4647-8/01), `informatica` (4751-2/01, 4651-6/01), `limpeza` (4649-4/08, 8121-4/00).
- A BrasilAPI é estável o bastante e devolve sempre os campos necessários? Confirmar com consultas reais antes da entrega, inclusive o formato exato da resposta 404 para um CNPJ inexistente. Se não for, a substituta é a ReceitaWS (limite de 3 consultas por minuto).

Decididas no design técnico: API (BrasilAPI), tempo limite (10 s, sem nova
tentativa), códigos de saída (História 6), data de abertura no futuro
(Critério 4.4), formato da configuração (TOML), local do arquivo de configuração
e formato da saída.

## Fora do escopo

- Validação em lote (arquivo com vários CNPJs).
- Interface web, API própria ou interface gráfica.
- Saída em formato para outros programas, como JSON.
- Histórico ou banco de dados das consultas.
- Outras certidões e checagens: CND federal, FGTS, débitos trabalhistas, Simples Nacional, sanções (CEIS/CNEP) e protestos.
- Cache das respostas da API.
- Integração com sistemas de compras, como ERP ou a plataforma do Mercado Eletrônico.
- Fornecedores pessoa física (CPF) ou estrangeiros.
- Cadastro de tipos de compra pela própria ferramenta.
- Busca de tipo de compra por texto livre.
