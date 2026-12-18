# Spec: Calculadora de frete por faixa de CEP e peso

Fonte dos requisitos: [prd.md](prd.md). Protótipo:
[prototipo/index.html](prototipo/index.html). Cada critério indica entre
parênteses o critério do PRD de onde vem. Esta spec descreve o comportamento
esperado, não a forma de implementá-lo.

## Por quê

Hoje a loja cobra um frete fixo único, igual para qualquer destino e qualquer
peso. Quando é preciso um valor diferente, a equipe de operações calcula à mão
numa planilha. Com isso:

- o frete cobrado se afasta do custo real de entrega, para mais ou para menos;
- manter os valores depende de trabalho manual, sujeito a erro;
- não há como conferir uma mudança antes de ela chegar ao cliente, nem saber
  depois quem mudou o quê.

A funcionalidade substitui o frete fixo por um frete calculado pela **faixa de
CEP de destino** e pela **faixa de peso** do pedido, com valor e prazo por
modalidade (por exemplo, Econômico e Expresso). O lojista e a equipe de
operações cadastram as faixas pelo painel, agendam mudanças, reajustam várias
faixas de uma vez, simulam o resultado e consultam o histórico.

### Regras que orientam toda a spec

- Cada faixa de uma modalidade combina uma faixa de CEP, uma faixa de peso, um
  valor em reais e um prazo em dias úteis.
- Faixas de peso são "acima de X até Y, inclusive": 1 kg cai na faixa de 0 a
  1 kg, e não na de 1 a 2 kg.
- O peso considerado é o maior entre o peso real somado dos itens e o peso
  cubado do pedido.
- **Sobreposição:** quando duas faixas vigentes da mesma modalidade se
  sobrepõem, vale no trecho em comum a **cadastrada por último**. Editar valor,
  prazo ou vigência, sozinha ou por reajuste em lote, não muda qual faixa vale.
  Assim, só um ato explícito, cadastrar uma faixa, decide a sobreposição, e
  esse ato sempre vem com um aviso.
- **Faixa igual** (mesma faixa de CEP e mesma faixa de peso, na mesma
  modalidade) não convive com outra: a nova substitui a antiga, depois de um
  aviso com confirmação. A substituição conta como cadastro novo.
- A sobreposição é mostrada **na própria linha da tabela**, com etiquetas. O
  lojista não precisa resolver a sobreposição, só entender qual faixa vale.

## Jornadas do usuário

### J1. Montar a tabela de uma modalidade

**Quem:** lojista ou equipe de operações.

1. Abre a tabela da modalidade (por exemplo, Econômico) e escolhe "Nova faixa".
2. Informa CEP inicial e final, peso inicial e final, valor, prazo e, se
   quiser, a data de início da vigência.
3. Se algum campo estiver errado, vê o erro no próprio campo e corrige.
4. Se já existir uma faixa igual, vê um aviso com o valor e o prazo dela antes
   de salvar. Escolhe entre "Substituir faixa" e editar a faixa existente.
5. Se a nova faixa se sobrepuser a outras, salva e vê um aviso que nomeia as
   faixas sobrepostas e diz quais ficam substituídas em parte ou sem efeito.
6. Na tabela, as linhas envolvidas mostram etiquetas que dizem qual faixa vale
   no trecho em comum.

### J2. Reajustar várias faixas de uma vez

**Quem:** lojista.

1. Na tabela de uma modalidade, filtra por faixa de CEP ou de peso, se quiser,
   e seleciona as faixas.
2. Escolhe "Reajustar selecionadas" e um tipo de reajuste: percentual, valor em
   reais ou dias úteis no prazo. Opcionalmente, informa a data de início.
3. Vê a prévia: cada faixa afetada com o valor e o prazo atuais e os novos.
4. Confirma, ou cancela sem alterar nada.

### J3. Preparar uma mudança com antecedência

**Quem:** lojista.

1. Edita uma faixa pela própria linha da tabela, ou cadastra ou reajusta
   faixas, e informa uma data de início futura.
2. Até a data, continua valendo o que vale hoje. A partir dela, vale o novo.
3. Antes da data, confere o resultado na simulação (J4).

### J4. Conferir o frete antes de valer

**Quem:** lojista ou equipe de operações.

1. Abre a simulação e informa CEP, peso real, dimensões e, se quiser, uma data.
2. Vê, para cada modalidade, o valor, o prazo, a faixa usada e o peso
   considerado (real ou cubado).
3. Se o resultado não for o esperado, volta à tabela (J1) e corrige.

A simulação mostra exatamente o que o cliente pagaria naquele CEP, peso e data.

### J5. O pedido recebe o frete calculado

**Quem:** o cálculo roda para cada pedido. O lojista é quem se beneficia: cada
pedido paga o valor e o prazo corretos para o destino.

1. O pedido informa o CEP de destino e os itens, com peso e dimensões.
2. O frete é calculado por modalidade, com as faixas que valem naquele momento.
3. Aparecem as modalidades que atendem o pedido. Se nenhuma atender, aparece
   "Não entregamos nessa região".

### J6. Investigar uma mudança

**Quem:** equipe de operações.

1. Abre o histórico e filtra por modalidade, faixa de CEP ou período.
2. Vê quem fez cada alteração, quando, os valores anteriores e os novos, e a
   data de início da vigência.
3. Um reajuste em lote aparece como uma única entrada, que se abre nas faixas
   alteradas.

## Critérios de sucesso

### J1. Montar a tabela de uma modalidade

**CS-1.1 Cadastro de faixa** (PRD 1.1)
Dado que estou na tabela de uma modalidade
Quando cadastro CEP inicial, CEP final, peso inicial, peso final, valor e prazo
Então a faixa aparece na tabela da modalidade

**CS-1.2 Intervalo inválido** (PRD 1.2)
Dado que estou cadastrando uma faixa
Quando informo um CEP final menor que o CEP inicial, ou um peso final menor ou igual ao peso inicial
Então vejo uma mensagem de erro no campo
E a faixa não é salva

**CS-1.3 Formato inválido** (PRD 1.3)
Dado que estou cadastrando uma faixa
Quando informo um CEP com formato inválido, ou um valor ou prazo negativo
Então vejo uma mensagem de erro no campo
E a faixa não é salva

**CS-1.4 Aviso de sobreposição ao salvar** (PRD 1.4)
Dado que já existe no Econômico a faixa de CEP 01000-000 a 09999-999 até 1 kg
Quando cadastro no Econômico a faixa de CEP 05000-000 a 05999-999 até 1 kg
Então a faixa é salva
E vejo um aviso de que a nova faixa se sobrepõe à faixa 01000-000 a 09999-999 até 1 kg e passa a valer no trecho em comum

**CS-1.5 Aviso nomeia as faixas que ficam sem efeito** (PRD, Decisões)
Dado que já existe no Econômico a faixa de CEP 01000-000 a 09999-999 até 1 kg
Quando cadastro no Econômico a faixa de CEP 00500-000 a 09999-999 até 1 kg
Então a faixa antiga não é excluída e continua na tabela
E vejo um aviso de que a faixa 01000-000 a 09999-999 até 1 kg fica sem efeito, porque a nova cobre todo o seu intervalo

**CS-1.6 Etiquetas de sobreposição na tabela** (PRD 1.7)
Dado que duas faixas vigentes da mesma modalidade se sobrepõem
Quando vejo a tabela da modalidade
Então a faixa que vale no trecho em comum aparece com a etiqueta "Vale no trecho em comum"
E a faixa que ainda vale fora do trecho em comum aparece com a etiqueta "Substituída em parte"
E a faixa cujo intervalo inteiro é coberto por faixas cadastradas depois dela aparece com a etiqueta "Substituída (sem efeito)"

**CS-1.7 Faixa agendada não substitui antes da data** (PRD 1.7)
Dado que cadastro uma faixa que se sobrepõe a outra, com data de início futura
Quando vejo a tabela antes dessa data
Então a faixa nova não substitui nenhuma outra
E o aviso ao salvar diz que ela passa a valer no trecho em comum a partir da data de início

**CS-1.8 Aviso de faixa igual** (PRD 1.5)
Dado que já existe no Econômico a faixa de CEP 01000-000 a 09999-999 até 1 kg, de R$ 15,90 e 3 dias úteis
Quando cadastro outra faixa de CEP 01000-000 a 09999-999 até 1 kg no Econômico, de R$ 18,00 e 3 dias úteis
Então, antes de salvar, vejo um aviso de que já existe uma faixa igual, com o valor e o prazo dela, e de que ela será excluída e substituída pela nova
E posso confirmar com "Substituir faixa" ou escolher editar a faixa existente
E, se eu não confirmar, nada é salvo

**CS-1.9 Substituição imediata** (PRD 1.5)
Dado o aviso de faixa igual do CS-1.8, sem data de início
Quando confirmo a substituição
Então a faixa antiga sai da tabela e a nova passa a valer imediatamente
E o histórico registra a substituição, com o valor e o prazo anteriores e os novos

**CS-1.10 Substituição agendada** (PRD 1.6)
Dado que já existe uma faixa igual à que estou cadastrando
Quando informo uma data de início futura e confirmo a substituição
Então a faixa antiga continua valendo até a data de início, com a etiqueta "Substituída em" seguida da data
E a nova passa a valer a partir dessa data, sem nenhum dia em que o trecho fique sem frete

**CS-1.11 Substituição conta como cadastro novo** (PRD, Decisões)
Dado que a faixa de CEP 05000-000 a 05999-999 até 1 kg foi cadastrada depois da faixa de CEP 01000-000 a 09999-999 até 1 kg
Quando substituo a faixa 01000-000 a 09999-999 até 1 kg por outra igual
Então a faixa substituta passa a valer no trecho de 05000-000 a 05999-999
E o aviso ao salvar diz que a faixa 05000-000 a 05999-999 até 1 kg fica sem efeito

### J2. Reajustar várias faixas de uma vez

**CS-2.1 Reajuste percentual** (PRD 2.1)
Dado que seleciono todas as faixas da modalidade Econômico
Quando aplico um reajuste de 10% no valor e confirmo
Então o valor de cada faixa selecionada aumenta 10%, arredondado para o centavo
E as faixas das outras modalidades não mudam

**CS-2.2 Reajuste só nas faixas filtradas** (PRD 2.2)
Dado que filtro as faixas de uma modalidade por faixa de CEP ou faixa de peso
Quando seleciono as faixas filtradas e aplico um reajuste
Então só as faixas selecionadas são alteradas

**CS-2.3 Reajuste em reais** (PRD 2.3)
Dado que seleciono várias faixas
Quando aplico um reajuste em reais (por exemplo, + R$ 2,00 ou − R$ 1,50) e confirmo
Então esse valor é somado ao valor de cada faixa selecionada

**CS-2.4 Reajuste de prazo** (PRD 2.4)
Dado que seleciono várias faixas
Quando aplico um acréscimo ou uma redução de dias úteis no prazo e confirmo
Então o prazo de cada faixa selecionada muda nesse número de dias

**CS-2.5 Prévia antes de confirmar** (PRD 2.5)
Dado que preenchi um reajuste para várias faixas
Quando peço para aplicar
Então vejo, antes de confirmar, a lista das faixas afetadas com o valor e o prazo atuais e os novos
E, se eu cancelar, nenhuma faixa é alterada

**CS-2.6 Reajuste que deixaria valor negativo** (PRD 2.6)
Dado que o reajuste deixaria o valor ou o prazo de alguma faixa negativo
Quando peço para aplicar
Então vejo uma mensagem de erro indicando as faixas afetadas
E nenhuma faixa é alterada

**CS-2.7 Reajuste não muda qual faixa vale** (PRD 4.8)
Dado que a faixa de CEP 01000-000 a 09999-999 até 1 kg foi cadastrada antes da faixa de CEP 05000-000 a 05999-999 até 1 kg
Quando aplico um reajuste em lote que inclui a faixa 01000-000 a 09999-999
Então, para um CEP entre 05000-000 e 05999-999, continua sendo usada a faixa 05000-000 a 05999-999
E as etiquetas de sobreposição das duas faixas não mudam

### J3. Preparar uma mudança com antecedência

**CS-3.1 Edição agendada** (PRD 3.1)
Dado que altero o valor de uma faixa e informo uma data de início futura
Quando salvo
Então o valor atual continua valendo até a data de início
E o valor novo passa a valer a partir dessa data

**CS-3.2 Edição imediata** (PRD 3.2)
Dado que altero uma faixa sem informar data de início
Quando salvo
Então a alteração vale imediatamente

**CS-3.3 Data no passado** (PRD 3.3)
Dado que informo uma data de início no passado
Quando salvo
Então vejo uma mensagem de erro
E a alteração não é salva

**CS-3.4 Reajuste agendado** (PRD 2.7)
Dado que aplico um reajuste em várias faixas e informo uma data de início futura
Quando confirmo
Então os valores atuais continuam valendo até a data de início
E os valores novos de todas as faixas reajustadas passam a valer a partir dessa data

**CS-3.5 Edição não muda qual faixa vale** (PRD 4.8)
Dado que a faixa de CEP 01000-000 a 09999-999 até 1 kg foi cadastrada antes da faixa de CEP 05000-000 a 05999-999 até 1 kg
Quando altero o valor, o prazo ou a vigência da faixa 01000-000 a 09999-999
Então, para um CEP entre 05000-000 e 05999-999, continua sendo usada a faixa 05000-000 a 05999-999

### J4. Conferir o frete antes de valer

**CS-4.1 Resultado detalhado** (PRD 6.1)
Dado que informo um CEP, um peso real e as dimensões na simulação
Quando simulo
Então vejo, para cada modalidade, o valor, o prazo e a faixa usada no cálculo
E vejo o peso considerado (real ou cubado)

**CS-4.2 Simulação em data futura** (PRD 6.2)
Dado que existe uma alteração agendada para uma data futura
Quando simulo informando essa data
Então vejo o resultado com os valores que vão valer nessa data

**CS-4.3 Simulação igual à cobrança** (PRD, tabela do protótipo)
Dado um CEP, um peso, dimensões e uma data
Quando simulo e quando um pedido com esses dados tem o frete calculado nessa data
Então o valor, o prazo e a faixa usada são os mesmos nos dois casos

**CS-4.4 Região não atendida na simulação** (PRD 6.3)
Dado que nenhuma modalidade cobre o CEP e o peso simulados
Quando simulo
Então vejo a mensagem "Não entregamos nessa região"

### J5. O pedido recebe o frete calculado

**CS-5.1 Várias modalidades** (PRD 4.1)
Dado que um pedido de 0,8 kg vai para um CEP coberto pelas modalidades Econômico e Expresso
Quando o frete é calculado
Então aparecem as duas modalidades, cada uma com o seu valor e prazo

**CS-5.2 Peso cubado maior que o real** (PRD 4.2)
Dado que um pedido tem peso real de 2 kg e peso cubado de 3,5 kg
Quando o frete é calculado
Então é usada a faixa de peso que contém 3,5 kg

**CS-5.3 Peso no limite da faixa** (PRD 4.3)
Dado que um pedido pesa exatamente 1 kg e existem as faixas de 0 a 1 kg e de 1 a 2 kg
Quando o frete é calculado
Então é usada a faixa de 0 a 1 kg

**CS-5.4 Sobreposição no cálculo** (PRD 4.4)
Dado que duas faixas vigentes cobrem o mesmo CEP e o mesmo peso na mesma modalidade
Quando o frete é calculado
Então é usada a faixa cadastrada por último

**CS-5.5 Modalidade sem faixa** (PRD 4.5)
Dado que uma modalidade não tem faixa para o CEP ou o peso do pedido
Quando o frete é calculado
Então essa modalidade não aparece
E as outras modalidades que cobrem o pedido continuam aparecendo

**CS-5.6 Nenhuma modalidade** (PRD 4.6)
Dado que nenhuma modalidade tem faixa para o CEP ou o peso do pedido
Quando o frete é calculado
Então aparece a mensagem "Não entregamos nessa região"

**CS-5.7 CEP inválido** (PRD 4.7)
Dado que o CEP informado tem formato inválido (não tem 8 dígitos, com ou sem hífen)
Quando o frete é calculado
Então aparece uma mensagem pedindo um CEP válido

### J6. Investigar uma mudança

**CS-6.1 Registro de cada alteração** (PRD 7.1)
Dado que uma faixa foi criada, alterada, substituída ou excluída
Quando consulto o histórico
Então vejo quem fez a alteração, quando, a modalidade, os valores anteriores e os novos, e a data de início de vigência

**CS-6.2 Reajuste como uma operação** (PRD 7.2)
Dado que um reajuste foi aplicado a várias faixas de uma vez
Quando consulto o histórico
Então vejo o reajuste como uma única operação, com quem o fez, quando, a modalidade, a regra aplicada e o número de faixas alteradas
E consigo ver os valores anteriores e os novos de cada faixa alterada

**CS-6.3 Filtros** (PRD 7.3)
Dado que quero investigar uma faixa específica
Quando filtro o histórico por modalidade, faixa de CEP ou período
Então vejo apenas as alterações correspondentes

## Fora do escopo

- **Frete grátis**, seja por valor mínimo, região ou promoção.
- **Adicional de frete por produto** específico (frágil, volumoso etc.).
- **Integração com transportadoras** (antiga História 5): valor e prazo de
  todas as modalidades vêm das faixas cadastradas.
- **Lista ou painel para revisar sobreposições** (alternativa B do protótipo):
  as sobreposições são indicadas apenas na linha da tabela. O painel volta a
  ser considerado se a tabela ficar carregada no uso.
- **Mostrar o trecho exato em comum** entre faixas sobrepostas: as etiquetas
  dizem qual faixa vale, não os CEPs exatos do trecho.
- **Faixa mais específica vence**: na sobreposição, o tamanho do intervalo não
  importa, só a ordem de cadastro.
- **Importação de faixas por planilha** (CSV, XLSX ou outro formato): cadastro
  e alteração são feitos apenas pelo formulário.
- **Reajuste que cria faixas**: o reajuste em lote atua só sobre faixas já
  cadastradas.
- **Verificar se um CEP existe**: só o formato é validado. Um CEP com formato
  válido que nenhuma faixa cobre recebe "Não entregamos nessa região" (CS-5.6).
