# PRD: Calculadora de Frete por Faixa de CEP e Peso

## Objetivos

- Substituir o frete fixo único por um frete calculado pela faixa de CEP de
  destino e pelo peso do pedido, com valor e prazo de entrega.
- Eliminar o cálculo manual de frete em planilha: o lojista cadastra as
  tabelas no sistema por formulário, e o cálculo passa a ser automático.
- Garantir que toda alteração nas tabelas seja verificável: cada regra pode
  ser testada na simulação antes de valer e fica registrada no histórico.

## Contexto

Hoje a loja cobra um frete fixo único, igual para qualquer destino e
qualquer peso. Quando é preciso um valor diferente, a equipe de operações
calcula à mão numa planilha. O frete cobrado se distancia do custo real, e
a manutenção da tabela depende de trabalho manual sujeito a erro.

A calculadora permite que o lojista e a equipe de operações cadastrem, para
cada modalidade, uma tabela de faixas de CEP × faixas de peso, com valor e
prazo. O cadastro é feito por formulário, faixa a faixa, com data de início
de vigência e histórico de alterações.

## Protótipo

- Protótipo navegável: [prototipo/index.html](prototipo/index.html).
- Pranchetas com os estados lado a lado:
  [prototipo/pranchetas.html](prototipo/pranchetas.html).
- Design técnico: [design.md](design.md).

| História | Onde ver no protótipo |
| --- | --- |
| 1. Cadastrar faixas | Tabelas → Nova faixa. Sobreposição (critério 1.4): pranchetas A (na linha) e B (painel de revisão), lado a lado |
| 2. Reajuste em lote | Tabelas → selecionar faixas → Reajustar selecionadas |
| 3. Agendar vigência | Campo "Início da vigência" no cadastro e no reajuste |
| 4. Calcular o frete | Simulação (o mesmo cálculo do checkout) |
| 6. Simular | Simulação |
| 7. Histórico | Histórico |

## Premissas

- Os usuários desta funcionalidade são o lojista e a equipe de operações,
  que cadastram e mantêm as tabelas de frete.
- Cada modalidade (por exemplo, Econômico e Expresso) tem a sua própria
  tabela, cadastrada pelo lojista. Nesta versão, nenhum valor vem de
  consulta à transportadora.
- Cada linha da tabela combina uma faixa de CEP, uma faixa de peso, um
  valor em reais e um prazo em dias úteis.
- As faixas de peso são "acima de X até Y, inclusive": 1 kg cai na faixa
  de 0 a 1 kg, e não na de 1 a 2 kg.
- O peso considerado é o maior entre o peso real somado dos itens e o peso
  cubado do pedido.
- Um reajuste em lote vale para uma modalidade por vez e atua sobre faixas
  já cadastradas: não cria faixas novas.
- Quando duas faixas vigentes se sobrepõem, vale a cadastrada ou alterada
  por último.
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

### História 2 — Reajustar várias faixas de uma vez

Como lojista, quero aplicar um mesmo reajuste a várias faixas de uma
modalidade de uma vez, para atualizar a tabela sem editar faixa por faixa.

**Critério 2.1**
Dado que seleciono todas as faixas da modalidade Econômico
Quando aplico um reajuste de 10% no valor e confirmo
Então o valor de cada faixa selecionada aumenta 10%, arredondado para o centavo
E as faixas das outras modalidades não mudam

**Critério 2.2**
Dado que filtro as faixas de uma modalidade por faixa de CEP ou faixa de peso
Quando seleciono as faixas filtradas e aplico um reajuste
Então só as faixas selecionadas são alteradas

**Critério 2.3**
Dado que seleciono várias faixas
Quando aplico um reajuste em reais (por exemplo, + R$ 2,00 ou − R$ 1,50) e confirmo
Então esse valor é somado ao valor de cada faixa selecionada

**Critério 2.4**
Dado que seleciono várias faixas
Quando aplico um acréscimo ou uma redução de dias úteis no prazo e confirmo
Então o prazo de cada faixa selecionada muda nesse número de dias

**Critério 2.5**
Dado que preenchi um reajuste para várias faixas
Quando peço para aplicar
Então vejo, antes de confirmar, a lista das faixas afetadas com o valor e o prazo atuais e os novos
E, se eu cancelar, nenhuma faixa é alterada

**Critério 2.6**
Dado que o reajuste deixaria o valor ou o prazo de alguma faixa negativo
Quando peço para aplicar
Então vejo uma mensagem de erro indicando as faixas afetadas
E nenhuma faixa é alterada

**Critério 2.7**
Dado que aplico um reajuste em várias faixas e informo uma data de início futura
Quando confirmo
Então os valores atuais continuam valendo até a data de início
E os valores novos de todas as faixas reajustadas passam a valer a partir dessa data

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
Dado que um reajuste foi aplicado a várias faixas de uma vez
Quando consulto o histórico
Então vejo o reajuste como uma única operação, com quem o fez, quando, a modalidade, a regra aplicada e o número de faixas alteradas
E consigo ver os valores anteriores e os novos de cada faixa alterada

**Critério 7.3**
Dado que quero investigar uma faixa específica
Quando filtro o histórico por modalidade, faixa de CEP ou período
Então vejo apenas as alterações correspondentes

## Perguntas em aberto

- Qual fator de cubagem usar para o peso cubado? É o mesmo para todas as
  modalidades ou cada modalidade tem o seu?
- O peso cubado é calculado sobre as dimensões de cada item somadas ou
  sobre uma embalagem padrão do pedido?
- A regra "vale a mais recente" na sobreposição é suficiente, ou o lojista
  precisa ver uma lista das sobreposições para revisar?
- Onde e como o cliente final vê o frete calculado (página do produto,
  carrinho, checkout)? O formato dessa tela fica com outro PRD?
- Quem pode cadastrar e alterar tabelas: todo usuário do painel ou só
  perfis específicos? Alguma alteração precisa de aprovação?
- É possível cancelar uma alteração agendada antes da data de início?
- O reajuste em lote deve poder abranger várias modalidades numa mesma
  operação, ou basta uma modalidade por vez?
- Um reajuste em lote já aplicado pode ser desfeito de uma vez, ou cada
  faixa precisa ser corrigida individualmente?
- Por quanto tempo o histórico de alterações deve ser guardado?
- Que indicadores medem o sucesso além dos testes e do histórico? Por
  exemplo: divergência entre o frete cobrado e o custo real, ou tempo para
  atualizar a tabela.

## Fora do escopo

- Frete grátis, seja por valor mínimo, região ou promoção.
- Adicional de frete por produto específico (frágil, volumoso etc.).
- Integração com transportadoras por API (antiga História 5): nesta versão,
  o valor e o prazo de todas as modalidades vêm das tabelas cadastradas. A
  numeração das histórias foi mantida para não quebrar referências.
- Importação de faixas por planilha (CSV, XLSX ou outro formato): o cadastro
  e a alteração das faixas são feitos apenas pelo formulário.
