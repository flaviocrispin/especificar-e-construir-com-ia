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
| 1. Cadastrar faixas | Tabelas → Nova faixa. Faixa igual a uma existente (critérios 1.5 e 1.6): aviso no formulário, com "Substituir faixa" ou "Prefiro editar a faixa existente". Editar fica na linha de cada faixa. Sobreposição (critérios 1.4 e 1.7): alternativa A, na linha (escolhida; ver [Decisões](#decisões)). As pranchetas mantêm A e B lado a lado como registro |
| 2. Reajuste em lote | Tabelas → selecionar faixas → Reajustar selecionadas |
| 3. Agendar vigência | Tabelas → Editar (na linha da faixa): valor, prazo e "Início da vigência". O mesmo campo existe no cadastro e no reajuste |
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
- Numa mesma modalidade, não valem ao mesmo tempo duas faixas com a mesma
  faixa de CEP e a mesma faixa de peso. Cadastrar uma faixa igual a uma
  existente exclui a antiga e a substitui pela nova. Para mudar só o valor,
  o prazo ou a vigência, o lojista também pode editar a faixa existente.
- Quando duas faixas vigentes se sobrepõem, vale a cadastrada por último.
  Editar o valor, o prazo ou a vigência de uma faixa, individualmente ou
  por reajuste em lote, não muda qual faixa vale. Substituir uma faixa por
  outra igual conta como cadastro novo.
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
Então vejo um aviso de que a nova faixa se sobrepõe à faixa 01000-000 a 09999-999 até 1 kg e passa a valer para o trecho em comum
E a faixa é salva

**Critério 1.5**
Dado que já existe na modalidade Econômico uma faixa de CEP 01000-000 a 09999-999 até 1 kg, de R$ 15,90 e 3 dias úteis
Quando cadastro outra faixa de CEP 01000-000 a 09999-999 até 1 kg no Econômico, de R$ 18,00 e 3 dias úteis, sem data de início
Então, antes de salvar, vejo um aviso de que já existe uma faixa igual, com o valor e o prazo dela, e de que ela será excluída e substituída pela nova
E posso confirmar a substituição ou escolher editar a faixa existente
E, se eu confirmar, a faixa antiga sai da tabela e a nova passa a valer imediatamente
E o histórico registra a substituição, com o valor e o prazo anteriores e os novos

**Critério 1.6**
Dado que já existe uma faixa igual à que estou cadastrando
Quando informo uma data de início futura e confirmo a substituição
Então a faixa antiga continua valendo até a data de início, com a etiqueta "Substituída em" seguida da data
E a nova passa a valer a partir dessa data

**Critério 1.7**
Dado que duas faixas vigentes da mesma modalidade se sobrepõem
Quando vejo a tabela da modalidade
Então a faixa que vale no trecho em comum aparece com a etiqueta "Vale no trecho em comum"
E a faixa que ainda vale fora do trecho em comum aparece com a etiqueta "Substituída em parte"
E a faixa cujo intervalo inteiro é coberto por faixas cadastradas depois dela aparece com a etiqueta "Substituída (sem efeito)"
E uma faixa com início de vigência futuro não substitui nenhuma outra antes dessa data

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
Então é usada a faixa cadastrada por último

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
Dado que o CEP informado tem formato inválido (não tem 8 dígitos, com ou sem hífen)
Quando o frete é calculado
Então aparece uma mensagem pedindo um CEP válido

Um CEP com formato válido não é conferido numa base de CEPs. Se nenhuma faixa
o cobrir, vale o critério 4.6 (ver
[CEP: só o formato é validado](#cep-só-o-formato-é-validado)).

**Critério 4.8**
Dado que a faixa de CEP 01000-000 a 09999-999 até 1 kg foi cadastrada antes da faixa de CEP 05000-000 a 05999-999 até 1 kg
Quando altero o valor da faixa 01000-000 a 09999-999, pela edição ou por reajuste em lote
Então, para um CEP entre 05000-000 e 05999-999, continua sendo usada a faixa 05000-000 a 05999-999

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
Dado que uma faixa foi criada, alterada, substituída ou excluída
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

## Decisões

### Sobreposição de faixas: alternativa A, na linha

Prototipamos duas formas de mostrar ao lojista que uma faixa se sobrepõe a
outra (ver [pranchetas](prototipo/pranchetas.html)):

- **A · Na linha:** as linhas envolvidas recebem etiquetas na própria tabela,
  e o aviso ao salvar diz com qual faixa a nova conflita.
- **B · Painel de revisão:** um banner conta as sobreposições e abre um
  painel lateral que lista cada trecho em comum.

Depois do teste de clique, escolhemos a **alternativa A**. A avaliação foi
qualitativa, sem métricas formais. Os motivos:

- O conflito aparece onde o lojista já está olhando, no momento em que
  cadastra a faixa, sem um clique a mais para descobrir o que aconteceu.
- O aviso ao salvar nomeia a faixa sobreposta; na B ele é genérico e o
  lojista precisa abrir o painel para saber qual é.
- Com a regra "vale a cadastrada por último", o lojista não precisa resolver a
  sobreposição: basta entender qual faixa vale. Isso cabe numa etiqueta e
  não exige uma tela de revisão.

Riscos aceitos: a A não mostra o trecho exato em comum, e a tabela pode
ficar carregada se uma modalidade tiver muitas sobreposições. Se isso
aparecer no uso, o painel da alternativa B volta a ser considerado.

Com isso, fica respondida a pergunta em aberto "A regra 'vale a mais
recente' na sobreposição é suficiente, ou o lojista precisa ver uma lista
das sobreposições para revisar?". Uma regra simples de prioridade é
suficiente, e a regra adotada é **vale a cadastrada por último**: editar
ou reajustar uma faixa não muda qual faixa vale (ver
[Prioridade na sobreposição](#prioridade-na-sobreposição-vale-a-cadastrada-por-último)).
Nesta versão não há lista de sobreposições; elas são indicadas na própria
tabela (critérios 1.4 e 1.7).

### Prioridade na sobreposição: vale a cadastrada por último

A regra original era "vale a cadastrada ou alterada por último". Com ela,
editar só o preço de uma faixa ampla (por exemplo, 01000-000 a 09999-999)
fazia essa faixa passar a valer também no trecho de uma faixa específica
cadastrada depois (05000-000 a 05999-999), que ficava sem efeito sem que
ninguém tivesse mexido nela. O reajuste em lote tinha o mesmo efeito.

Consideramos três caminhos: manter a regra e só avisar ao salvar; contar
apenas o cadastro; ou fazer valer a faixa mais específica. Escolhemos
**vale a cadastrada por último**:

- é a regra mais previsível: mudar valor, prazo ou vigência nunca muda qual
  faixa vale num trecho (critério 4.8);
- o que decide a sobreposição é um ato explícito do lojista, cadastrar uma
  faixa, e esse ato já vem com o aviso de sobreposição (critério 1.4);
- muda pouco em relação à regra anterior e não exige comparar tamanhos de
  intervalo.

Substituir uma faixa por outra igual (critérios 1.5 e 1.6) conta como
cadastro novo: a faixa substituta vale no trecho em comum com outras
faixas, e o aviso ao salvar diz quais ficam sem efeito ou substituídas em
parte.

### Faixa igual a uma existente: substitui a antiga

Quando o lojista cadastra uma faixa com a mesma faixa de CEP e a mesma faixa
de peso de outra da mesma modalidade, a faixa antiga é excluída e a nova
fica no lugar dela (critérios 1.5 e 1.6). Quem cadastra uma faixa igual
quer trocar o valor ou o prazo daquele trecho; manter as duas deixaria a
antiga na tabela sem efeito e confundiria quem lê a tabela.

Como a exclusão não pode ser desfeita pelo formulário, o formulário avisa
antes de salvar: mostra a faixa que será substituída, com valor e prazo, e
o botão de salvar passa a ser "Substituir faixa". No mesmo aviso, o lojista
pode escolher editar a faixa existente. A edição continua disponível na
linha de cada faixa.

Com data de início futura, a substituição é agendada: a faixa antiga vale
até a véspera e a nova a partir da data, sem intervalo em que o trecho
fique sem frete.

A substituição vale só para faixas idênticas. Uma faixa diferente que cobre
outra por inteiro (por exemplo, 00500-000 a 09999-999 cadastrada sobre
01000-000 a 09999-999) não exclui nada: ela também cobre CEPs que a antiga
não cobria. Nesse caso, a faixa antiga continua na tabela com a etiqueta
"Substituída (sem efeito)", e o aviso ao salvar diz que ela fica sem efeito
(critério 1.7).

### CEP: só o formato é validado

O critério 4.7 pedia um CEP válido tanto para formato inválido quanto para um
CEP que não existe. Saber se um CEP existe exige uma base de CEPs, e ninguém
definiu de onde ela viria nem quem a manteria atualizada.

Decidimos, em 17/12/2026, validar **só o formato**: 8 dígitos, com ou sem
hífen. Um CEP com formato válido que não existe não é cobrado errado. Como
nenhuma faixa cadastrada o cobre, o cliente vê "Não entregamos nessa região"
(critério 4.6).

Risco aceito: um cliente que digitar errado um CEP que existe, mas
de outra região, vê o frete dessa região. O mesmo já acontecia com a
verificação numa base de CEPs, que só detecta CEPs inexistentes.

## Perguntas em aberto

- Qual fator de cubagem usar para o peso cubado? É o mesmo para todas as
  modalidades ou cada modalidade tem o seu?
- O peso cubado é calculado sobre as dimensões de cada item somadas ou
  sobre uma embalagem padrão do pedido?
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
- Lista ou painel para revisar sobreposições de faixas (alternativa B do
  protótipo): as sobreposições são indicadas na própria tabela. Ver
  [Decisões](#decisões).
- Importação de faixas por planilha (CSV, XLSX ou outro formato): o cadastro
  e a alteração das faixas são feitos apenas pelo formulário.
