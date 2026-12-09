# PRD: Calculadora de Frete por Faixa de CEP e Peso

## Objetivos

- Substituir o frete fixo único por um frete calculado pela faixa de CEP de
  destino e pelo peso do pedido, com valor e prazo de entrega.
- Eliminar o cálculo manual de frete em planilha: o lojista cadastra as
  tabelas no sistema, e o cálculo passa a ser automático.
- Garantir que toda alteração nas tabelas seja verificável: cada regra pode
  ser testada na simulação antes de valer e fica registrada no histórico.

## Contexto

Hoje a loja cobra um frete fixo único, igual para qualquer destino e
qualquer peso. Quando é preciso um valor diferente, a equipe de operações
calcula à mão numa planilha. O frete cobrado se distancia do custo real, e
a manutenção da tabela depende de trabalho manual sujeito a erro.

A calculadora permite que o lojista e a equipe de operações cadastrem, para
cada modalidade ou transportadora, uma tabela de faixas de CEP × faixas de
peso, com valor e prazo. O cadastro pode ser feito por formulário ou por
importação de planilha, com data de início de vigência e histórico de
alterações. Modalidades de transportadoras integradas por API convivem com
as tabelas cadastradas manualmente.

## Premissas

- Os usuários desta funcionalidade são o lojista e a equipe de operações,
  que cadastram e mantêm as tabelas de frete.
- Cada modalidade ou transportadora (por exemplo, Econômico e Expresso) tem
  a sua própria tabela.
- Cada linha da tabela combina uma faixa de CEP, uma faixa de peso, um
  valor em reais e um prazo em dias úteis.
- As faixas de peso são "acima de X até Y, inclusive": 1 kg cai na faixa
  de 0 a 1 kg, e não na de 1 a 2 kg.
- O peso considerado é o maior entre o peso real somado dos itens e o peso
  cubado do pedido.
- Quando duas faixas vigentes se sobrepõem, vale a cadastrada ou alterada
  por último.
- Na importação por planilha, uma linha com a mesma faixa de CEP, a mesma
  faixa de peso e a mesma modalidade de uma linha existente atualiza essa
  linha; as demais linhas são adicionadas.
- Os produtos já têm peso e dimensões cadastrados.

## Histórias e critérios de aceite

### História 1 — Cadastrar faixas pelo formulário

Como lojista, quero cadastrar faixas de frete por CEP e peso, para cobrar
um frete de acordo com o destino e o tamanho do pedido.

**Critério 1.1**
Dado que estou na tabela de uma modalidade
Quando cadastro CEP inicial, CEP final, peso inicial, peso final, valor e prazo
Então a faixa aparece na tabela da modalidade

**Critério 1.2**
Dado que estou cadastrando uma faixa
Quando informo um CEP final menor que o CEP inicial, ou um peso final menor ou igual ao peso inicial
Então vejo uma mensagem de erro no campo
E a faixa não é salva

**Critério 1.3**
Dado que estou cadastrando uma faixa
Quando informo um CEP com formato inválido, ou um valor ou prazo negativo
Então vejo uma mensagem de erro no campo
E a faixa não é salva

**Critério 1.4**
Dado que já existe uma faixa de CEP 01000-000 a 09999-999 até 1 kg
Quando cadastro uma faixa de CEP 05000-000 a 05999-999 até 1 kg
Então vejo um aviso de que a nova faixa se sobrepõe a outra e passa a valer para o trecho em comum
E a faixa é salva

### História 2 — Importar faixas por planilha

Como equipe de operações, quero importar as faixas por planilha, para
atualizar muitas faixas de uma vez sem digitar uma a uma.

**Critério 2.1**
Dado que tenho uma planilha no modelo da loja
Quando importo a planilha numa modalidade
Então as faixas novas são adicionadas
E as faixas que já existiam são atualizadas
E as faixas que não estão na planilha continuam na tabela

**Critério 2.2**
Dado que importo uma planilha de 500 linhas em que 3 linhas têm erro
Quando a importação termina
Então as 497 linhas válidas são importadas
E vejo um relatório com o número e o motivo do erro de cada linha rejeitada

**Critério 2.3**
Dado que importo uma planilha em que todas as linhas têm erro
Quando a importação termina
Então nenhuma faixa é alterada
E vejo o relatório de erros

**Critério 2.4**
Dado que importo um arquivo que não segue o modelo (colunas faltando ou formato diferente)
Quando tento importar
Então a importação é recusada
E vejo uma mensagem indicando o modelo esperado

### História 3 — Agendar a vigência de uma alteração

Como lojista, quero definir a data a partir da qual um valor novo vale,
para preparar reajustes com antecedência.

**Critério 3.1**
Dado que altero o valor de uma faixa e informo uma data de início futura
Quando salvo
Então o valor atual continua valendo até a data de início
E o valor novo passa a valer a partir dessa data

**Critério 3.2**
Dado que altero uma faixa sem informar data de início
Quando salvo
Então a alteração vale imediatamente

**Critério 3.3**
Dado que informo uma data de início no passado
Quando salvo
Então vejo uma mensagem de erro
E a alteração não é salva

**Critério 3.4**
Dado que importo uma planilha
Quando informo uma data de início para a importação
Então todas as linhas válidas passam a valer a partir dessa data

### História 4 — Calcular o frete

Como lojista, quero que o frete seja calculado pelas faixas cadastradas,
para que cada pedido pague o valor e o prazo corretos para o destino.

**Critério 4.1**
Dado que um pedido de 0,8 kg vai para um CEP coberto pelas modalidades Econômico e Expresso
Quando o frete é calculado
Então aparecem as duas modalidades, cada uma com o seu valor e prazo

**Critério 4.2**
Dado que um pedido tem peso real de 2 kg e peso cubado de 3,5 kg
Quando o frete é calculado
Então é usada a faixa de peso que contém 3,5 kg

**Critério 4.3**
Dado que um pedido pesa exatamente 1 kg e existem as faixas de 0 a 1 kg e de 1 a 2 kg
Quando o frete é calculado
Então é usada a faixa de 0 a 1 kg

**Critério 4.4**
Dado que duas faixas vigentes cobrem o mesmo CEP e o mesmo peso na mesma modalidade
Quando o frete é calculado
Então é usada a faixa cadastrada ou alterada por último

**Critério 4.5**
Dado que uma modalidade não tem faixa para o CEP ou o peso do pedido
Quando o frete é calculado
Então essa modalidade não aparece
E as outras modalidades que cobrem o pedido continuam aparecendo

**Critério 4.6**
Dado que nenhuma modalidade tem faixa para o CEP ou o peso do pedido
Quando o frete é calculado
Então aparece a mensagem "Não entregamos nessa região"

**Critério 4.7**
Dado que o CEP informado não existe ou tem formato inválido
Quando o frete é calculado
Então aparece uma mensagem pedindo um CEP válido

### História 5 — Integrar transportadoras por API

Como lojista, quero usar o valor e o prazo informados pela transportadora,
para não precisar manter a tabela dessas modalidades à mão.

**Critério 5.1**
Dado que uma modalidade está configurada para consultar a API de uma transportadora
Quando o frete é calculado
Então essa modalidade aparece com o valor e o prazo retornados pela transportadora

**Critério 5.2**
Dado que a API da transportadora não responde ou retorna erro
Quando o frete é calculado
Então essa modalidade não aparece
E as outras modalidades continuam aparecendo
E a falha fica registrada para a equipe de operações

### História 6 — Simular o frete antes de valer

Como lojista, quero simular o frete para um CEP e um peso, para conferir a
tabela antes que o cliente seja afetado.

**Critério 6.1**
Dado que informo um CEP, um peso real e as dimensões na simulação
Quando simulo
Então vejo, para cada modalidade, o valor, o prazo e a faixa usada no cálculo
E vejo o peso considerado (real ou cubado)

**Critério 6.2**
Dado que existe uma alteração agendada para uma data futura
Quando simulo informando essa data
Então vejo o resultado com os valores que vão valer nessa data

**Critério 6.3**
Dado que nenhuma modalidade cobre o CEP e o peso simulados
Quando simulo
Então vejo a mensagem "Não entregamos nessa região"

### História 7 — Consultar o histórico de alterações

Como equipe de operações, quero ver quem alterou cada faixa e quando,
para entender mudanças de valor e corrigir erros.

**Critério 7.1**
Dado que uma faixa foi criada, alterada ou excluída
Quando consulto o histórico
Então vejo quem fez a alteração, quando, a modalidade, os valores anteriores e os novos, e a data de início de vigência

**Critério 7.2**
Dado que uma planilha foi importada
Quando consulto o histórico
Então vejo a importação com quem a fez, quando, o nome do arquivo e o número de linhas importadas e rejeitadas

**Critério 7.3**
Dado que quero investigar uma faixa específica
Quando filtro o histórico por modalidade, faixa de CEP ou período
Então vejo apenas as alterações correspondentes

## Perguntas em aberto

- Qual fator de cubagem usar para o peso cubado? É o mesmo para todas as
  modalidades ou cada transportadora tem o seu?
- O peso cubado é calculado sobre as dimensões de cada item somadas ou
  sobre uma embalagem padrão do pedido?
- Quais transportadoras entram na primeira versão da integração por API?
- Em quanto tempo sem resposta a API de uma transportadora é considerada
  falha?
- A regra "vale a mais recente" na sobreposição é suficiente, ou o lojista
  precisa ver uma lista das sobreposições para revisar?
- Onde e como o cliente final vê o frete calculado (página do produto,
  carrinho, checkout)? O formato dessa tela fica com outro PRD?
- Quem pode cadastrar e alterar tabelas: todo usuário do painel ou só
  perfis específicos? Alguma alteração precisa de aprovação?
- É possível cancelar uma alteração agendada antes da data de início?
- Por quanto tempo o histórico de alterações deve ser guardado?
- Que indicadores medem o sucesso além dos testes e do histórico? Por
  exemplo: divergência entre o frete cobrado e o custo real, ou tempo para
  atualizar a tabela.

## Fora do escopo

- Frete grátis, seja por valor mínimo, região ou promoção.
- Adicional de frete por produto específico (frágil, volumoso etc.).
