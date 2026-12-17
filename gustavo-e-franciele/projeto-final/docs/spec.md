# Especificação: fechar um turno e entender quanto sobrou de verdade

> Autoria: Franciele (Pessoa A). Revisão: Gustavo (Pessoa B). Atualizada em 16/12/2026.
> Base: [`prd.md`](prd.md) (H2 a H10), o protótipo em [`prototipo/`](prototipo/index.html) e as decisões em [`revisao.md`](revisao.md) (D1 a D22).
> Esta spec é só de produto: o que a pessoa faz e o que ela vê. Como as telas foram construídas está em [`spec-tecnica.md`](spec-tecnica.md).
> Conta, login e a página "Como usar" (H1 e H8 do PRD) não entram aqui: em todos os critérios abaixo, a pessoa já criou a conta e entrou. As exceções são a navegação (seção 6) e a escolha do veículo no cadastro (S7.4).

## Por quê

Quem trabalha com entregas de moto ou com transporte por aplicativo vê no app só o **ganho bruto** e o km das corridas aceitas. Ficam de fora:

- o km rodado vazio, indo até a coleta, voltando ou esperando chamada;
- o combustível;
- o desgaste do veículo: óleo, pneus, freios e relação. Para quem roda centenas de km por semana, isso vira um custo fixo alto.

Por isso muita gente não sabe quanto ganhou de verdade por hora ou por km, nem se compensou trabalhar naquele horário ou aceitar aquele tipo de corrida.

Na moto de um integrante da dupla (uso de motoboy), a lista pronta de manutenção estima cerca de **R$ 0,27 por km de desgaste contra R$ 0,15 por km de gasolina**. O desgaste custa quase o dobro do combustível e não aparece em lugar nenhum.

O FechaTurno resolve a parte do problema que dá para resolver com calma, no fim do dia: a pessoa fecha o turno e vê **quanto sobrou de verdade** (o **líquido**: ganho bruto − combustível − manutenção), quanto rendeu **cada km** e **cada hora**, e se isso atingiu o **mínimo por km** e a **meta por hora** que ela escolheu (o **veredito**: "atingiu" ou "abaixo", sempre comparando o valor líquido). Com o tempo, o histórico mostra quais horários e quais corridas valem a pena.

## Jornadas do usuário

A personagem é a Ana, entregadora de moto. Nas jornadas, ela usa mínimo de R$ 1,30 por km e meta de R$ 25,00 por hora, como no protótipo, para que o mesmo turno mostre um "atingiu" e um "abaixo" (revisão D2). Os critérios de sucesso usam os números do PRD.

**J1. Configurar o veículo.** Ana acabou de criar a conta e cai na tela do perfil.
1. Escolhe **moto** e dá o apelido "Crosser 150".
2. Não sabe quanto a moto faz por litro, então abre o guia "Não sei quanto meu veículo faz por litro". Segue os passos no próximo abastecimento e calcula 312 km ÷ 7,8 l = 40 km/l.
3. Salva o perfil com consumo de 40 km/l, combustível a R$ 6,00, mínimo de R$ 1,30 por km e meta de R$ 25,00 por hora.
4. Na tela de fechar turno, o cartão "Primeiros passos" mostra o que falta: salvar a manutenção e fechar o primeiro turno.
5. Abre Manutenção. A lista pronta de moto já vem preenchida, com o aviso de que é um exemplo e de que só entra na conta depois de salva.
6. Troca os preços pelos da oficina dela e toca em "Salvar itens". Os itens dela somam R$ 0,15 por km.

**J2. Fechar o turno da noite.** Ana trabalhou das 18:00 às 23:00, ganhou R$ 180,00 no app e o painel da moto foi de 12.000 a 12.120 km.
1. A data já vem com o dia de hoje. Ela preenche horário, ganho e km, e fecha o turno.
2. Vê que **sobraram R$ 144,00**: R$ 180,00 − R$ 18,00 de combustível − R$ 18,00 de manutenção. Rodou 120 km em 5h.
3. Vê o R$/km lado a lado: bruto R$ 1,50 e líquido R$ 1,20. O líquido fica "abaixo" do mínimo de R$ 1,30.
4. Vê o R$/hora: bruto R$ 36,00 e líquido R$ 28,80. O líquido "atingiu" a meta de R$ 25,00.
5. Os medidores mostram quanto faltou para o mínimo e quanto passou da meta. O cartão "Primeiros passos" some, porque ela já fez as três coisas.

**J3. Descobrir a corrida ruim.** No mesmo turno, Ana lança três corridas: R$ 12,00 com 8 km, R$ 20,00 com 10 km e R$ 15,00 com 6 km.
- A primeira sobra R$ 9,60 (R$ 1,20 por km) e aparece como "abaixo do mínimo". As outras duas atingem o mínimo.
- Um aviso, que não impede nada, mostra que as corridas lançadas somam R$ 47,00 e o turno tem R$ 180,00, com diferença de R$ 133,00. Ela só lançou as corridas de que lembrava.

**J4. Errar um campo.** No dia seguinte, Ana troca o km inicial pelo final ao fechar o turno.
- O turno não é salvo, e ela vê "O km final não pode ser menor que o inicial".
- Todos os campos continuam preenchidos com o que ela digitou, e ela só corrige o km.

**J5. Comparar dias.** No fim da semana, Ana abre o Histórico.
- Vê os turnos do mais recente ao mais antigo, cada um com data, horário, líquido, R$/km líquido e R$/hora líquido.
- Toca no turno de 11/12 para rever o detalhe. Mesmo depois de ter mudado o preço do combustível no perfil, esse turno continua com os valores da época.

**J6. Dois turnos no mesmo dia.** Na terça, 15/12, Ana faz o almoço só na Keeta e a janta só no iFood. O perfil é o da J1 (combustível e manutenção somam R$ 0,30 por km).
- Almoço, das 11:00 às 15:00: R$ 80,00 e 40 km. Sobram R$ 68,00.
- Janta, das 18:00 às 23:00: R$ 120,00 e 60 km. Sobram R$ 102,00. No resultado da janta, ela já vê o total do dia: 2 turnos, R$ 170,00.
- No Histórico, o dia 15/12 aparece com o total antes dos dois turnos: R$ 170,00, R$ 1,70 por km (170 ÷ 100 km) e R$ 18,89 por hora (170 ÷ 9h).
- No topo, a semana de 14/12 a 20/12 soma também o turno de segunda, 14/12 (das 18:00 às 22:00, R$ 100,00 e 80 km, que sobram R$ 76,00): 3 turnos, R$ 246,00, R$ 1,37 por km (246 ÷ 180 km), R$ 18,92 por hora (246 ÷ 13h), 180 km e 13h.
- A conta da semana aparece inteira: R$ 300,00 − R$ 27,00 de combustível − R$ 27,00 de manutenção = R$ 246,00. Por hora, R$ 23,08 bruto (300 ÷ 13h) e R$ 18,92 líquido.

**J7. Corrigir e apagar.** No dia seguinte, Ana percebe que a janta de 15/12 rendeu R$ 150,00 no iFood, e não R$ 120,00. Nesse meio-tempo, o combustível subiu para R$ 6,50 no perfil.
- No resultado da janta, toca em "Editar turno", troca o valor do iFood para 150,00 e salva.
- A janta passa a sobrar R$ 132,00 (R$ 150,00 − R$ 9,00 − R$ 9,00). Os custos continuam com o combustível a R$ 6,00, o preço da época, e não o de hoje.
- Na página do dia 15/12, o total vira R$ 200,00 (R$ 68,00 + R$ 132,00).
- Ela também tinha fechado um turno de teste em 16/12. Abre o turno, toca em "Apagar turno", confirma, e ele some do histórico.

## Critérios de sucesso

A numeração entre parênteses é a dos critérios de aceite do PRD (ex.: CA3.1) ou a da decisão no [`revisao.md`](revisao.md) (ex.: D10).

### 1. Configurar o veículo

- **S1.1 (CA2.1, CA2.3)** — **Dado** consumo e preço do combustível maiores que zero, com vírgula ou ponto ("5,89" ou "5.89"), **quando** salvo o perfil, **então** os valores ficam guardados e aparecem preenchidos na próxima vez.
- **S1.2 (CA2.2)** — **Dado** consumo ou preço igual a zero, negativo ou que não é número, **quando** salvo, **então** vejo qual campo está inválido (ex.: "Consumo (km/l): precisa ser maior que zero"), nada é salvo e o que digitei continua nos campos.
- **S1.3 (CA2.4)** — **Dado** que deixo o mínimo por km e a meta por hora em branco, **quando** salvo, **então** o perfil é salvo, porque esses dois campos são opcionais.
- **S1.4 (CA2.6)** — **Dado** que salvo o perfil, **quando** não escolho moto nem carro, **então** vejo "Tipo de veículo: escolha moto ou carro" e nada é salvo. O apelido é opcional, tem até 40 caracteres e volta preenchido na próxima vez.
- **S1.5 (CA2.5)** — **Dado** que não sei o consumo do meu veículo, **quando** abro "Não sei quanto meu veículo faz por litro", **então** vejo os passos para medir:
  1. encher o tanque até o automático da bomba;
  2. zerar o hodômetro parcial (trip);
  3. rodar normalmente até precisar abastecer, de preferência mais de meio tanque;
  4. encher de novo no mesmo posto e, se possível, na mesma bomba;
  5. anotar os litros e os km do parcial;
  6. dividir km ÷ litros. Exemplo: 312 km ÷ 7,8 l = 40 km/l.

  O guia termina com a dica de repetir duas ou três vezes e usar a média. Cada passo tem um desenho, com versão de moto e de carro (revisão D21).
- **S1.6 (CA7.2, CA2.7, D5)** — **Dado** que ainda não salvei itens de manutenção, **quando** abro a manutenção, **então** vejo a lista pronta do tipo do meu veículo, com o aviso "Exemplo: confira no manual e na sua oficina". A lista de moto tem óleo e filtro, pneu dianteiro, pneu traseiro, pastilhas de freio, relação e fluido de freio. A de carro tem óleo e filtro, filtro de ar, jogo de pneus, pastilhas de freio, alinhamento e balanceamento, correia dentada e fluido de freio. Enquanto a lista é de exemplo, posso trocar para a do outro tipo.
- **S1.7 (D12)** — **Dado** que a lista pronta está na tela, **quando** ainda não toquei em "Salvar itens", **então** ela não entra na conta dos turnos (manutenção R$ 0,00), e o aviso diz isso: "A lista só entra na conta dos turnos depois que você toca em Salvar itens".
- **S1.8 (CA7.1)** — **Dado** um item "Óleo e filtro" de R$ 120,00 a cada 1.000 km, **quando** salvo, **então** vejo o custo do item: R$ 12,00 a cada 100 km (revisão D16), e o total de todos os itens aparece no fim, também a cada 100 km.
- **S1.9 (CA7.3)** — **Dado** um item com custo negativo, ou km entre trocas igual a zero, negativo ou que não é número, **quando** salvo a lista, **então** vejo qual item e qual campo estão inválidos (ex.: "Item 2: Km entre trocas: precisa ser maior que zero"), **nenhum** item é salvo e a lista volta como eu digitei.
- **S1.10 (D6)** — **Dado** a lista de manutenção, **quando** toco em "Adicionar item", **então** aparece uma linha em branco e nada é salvo.
  - **Item marcado em "Remover":** sai da lista quando salvo.
  - **Linha deixada em branco:** salvar mostra o erro daquele item.
  - **Todos os itens removidos:** a manutenção passa a R$ 0,00 e a lista de exemplo volta a aparecer.

### 2. Fechar um turno

- **S2.1 (CA3.7)** — **Dado** que ainda não configurei o perfil, **quando** tento fechar um turno, **então** sou levado ao perfil com o aviso "Configure seu veículo antes de fechar um turno".
- **S2.2 (CA10.3, D10)** — **Dado** que abro a tela de fechar turno, **quando** vejo o formulário, **então** a data já vem com o dia de hoje e posso trocá-la (ex.: para fechar o turno de ontem). São seis campos: data, início, fim, ganho bruto, km inicial e km final.
- **S2.3 (CA3.1)** — **Dado** perfil de 40 km/l com combustível a R$ 6,00 e sem itens de manutenção, **quando** fecho um turno com ganho de R$ 180,00, km de 12.000 a 12.120 e horário das 18:00 às 23:00, **então** o turno é salvo e vejo o resultado dele (critérios da seção 3).
- **S2.4 (CA3.2)** — **Dado** início às 19:00 e fim à 01:30, **quando** fecho o turno, **então** a duração é 6h30 e o turno fica com a data do dia em que começou.
- **S2.5 (CA3.5)** — **Dado** km final igual ao inicial (0 km rodado), **quando** fecho o turno, **então** o turno é salvo, o combustível é R$ 0,00 e o R$/km aparece como "—", sem veredito de km.
- **S2.6 (CA3.8)** — **Dado** ganho igual a zero, **quando** fecho o turno, **então** ele é aceito.
- **S2.7 (CA3.3, CA3.4, CA3.8)** — **Dado** um destes erros, **quando** fecho o turno, **então** vejo a mensagem correspondente, nada é salvo e todos os campos continuam com o que eu digitei, inclusive a data:

  | Erro | Mensagem |
  |---|---|
  | Início e fim no mesmo horário | "O fim precisa ser diferente do início" |
  | Km final menor que o inicial | "O km final não pode ser menor que o inicial" |
  | Ganho negativo | "Ganho: não pode ser negativo" |
  | Ganho que não é número | "Ganho: informe um número, como 12,50" |
- **S2.8 (CA3.9, D10)** — **Dado** que já configurei o veículo, mas ainda não salvei a manutenção ou não fechei nenhum turno, **quando** abro a tela de fechar turno, **então** vejo o cartão "Primeiros passos" com os três passos nessa ordem, o progresso (ex.: "1 de 3") e os passos já feitos marcados.
  - **Turno fechado sem manutenção salva:** o cartão continua pedindo a manutenção ("2 de 3").
  - **Os três passos feitos:** o cartão some.

### 3. Consultar o resultado do turno

- **S3.1 (CA3.1, CA7.5)** — **Dado** o turno do S2.3, **quando** vejo o resultado, **então** vejo:
  - 120 km rodados e 5h;
  - combustível R$ 18,00 e manutenção R$ 0,00;
  - líquido R$ 162,00;
  - R$/km bruto R$ 1,50 e líquido R$ 1,35;
  - R$/hora bruto R$ 36,00 e líquido R$ 32,40.
- **S3.2 (CA7.4)** — **Dado** perfil de 40 km/l a R$ 6,00 e manutenção de R$ 0,15 por km, **quando** fecho um turno de R$ 180,00 com 120 km, **então** vejo combustível R$ 18,00, manutenção R$ 18,00 e líquido R$ 144,00. A conta aparece junto: "R$ 180,00 − R$ 18,00 combustível − R$ 18,00 manutenção".
- **S3.3 (CA4.5)** — **Dado** que vejo o resultado, **quando** olho o R$/km e o R$/hora, **então** bruto e líquido aparecem lado a lado, e o veredito fica ao lado do líquido.
- **S3.4 (CA4.1, CA4.2)** — **Dado** mínimo de R$ 1,30 por km, **quando** o turno tem R$ 1,35 por km líquido, **então** o veredito de km é "atingiu". Com R$ 1,29, é "abaixo". Valor igual ao mínimo conta como "atingiu" (mínimo de R$ 1,35 e turno com R$ 1,35).
- **S3.5 (CA4.3)** — **Dado** meta de R$ 30,00 por hora, **quando** o turno tem R$ 32,40 por hora líquido, **então** o veredito de hora é "atingiu". Com R$ 29,99, é "abaixo".
- **S3.6 (CA4.4)** — **Dado** perfil sem mínimo por km (ou sem meta por hora), **quando** vejo o resultado, **então** os números aparecem normalmente e aquele veredito não aparece.
- **S3.7 (CA3.6)** — **Dado** que o combustível custou mais do que o ganho (R$ 10,50 com 100 km, sem manutenção), **quando** vejo o resultado, **então** o combustível é R$ 15,00, o líquido aparece negativo e em vermelho (−R$ 4,50), e os vereditos são "abaixo".
- **S3.8 (CA4.6, D11)** — **Dado** mínimo de R$ 1,40 por km e meta de R$ 30,00 por hora, **quando** vejo o resultado do turno do S2.3, **então**:
  - um medidor compara o R$ 1,35 por km com o mínimo de R$ 1,40 e aparece como "abaixo";
  - outro compara o R$ 32,40 por hora com a meta de R$ 30,00 e aparece como "atingiu";
  - sem mínimo nem meta, não há medidor.
- **S3.9 (CA6.2, CA7.6)** — **Dado** que mudei o preço do combustível ou os itens de manutenção depois de fechar um turno, **quando** abro esse turno, **então** ele continua com os valores calculados na época.

### 4. Registrar corridas (opcional)

- **S4.1 (CA5.1, CA7.7, CA5.2)** — **Dado** perfil de 40 km/l a R$ 6,00, manutenção de R$ 0,15 por km e mínimo de R$ 1,30 por km, **quando** lanço uma corrida de R$ 12,00 com 8 km, **então** ela aparece na lista do turno:
  - combustível R$ 1,20 e manutenção R$ 1,20;
  - líquido R$ 9,60 e R$ 1,20 por km;
  - a marca "abaixo do mínimo".

  Sem manutenção, a mesma corrida sobra R$ 10,80 (R$ 1,35 por km).
- **S4.2 (CA5.3)** — **Dado** que a soma das corridas é diferente do ganho do turno, **quando** vejo o turno, **então** aparece um aviso, e não um erro, com a diferença. Exemplo: "As corridas somam R$ 170,00; o turno tem R$ 180,00 (diferença R$ 10,00)".
- **S4.3 (CA5.4)** — **Dado** que a soma dos km das corridas passa do km rodado no turno, **quando** vejo o turno, **então** aparece o aviso "As corridas somam mais km do que o turno".
- **S4.4 (CA5.5)** — **Dado** uma corrida com valor negativo, ou km igual a zero ou negativo, **quando** lanço, **então** vejo qual campo está inválido (ex.: "Km da corrida: precisa ser maior que zero"), a corrida não é salva e o que digitei continua nos campos.
- **S4.5 (CA5.6)** — **Dado** um turno sem corridas, **quando** vejo o turno, **então** ele funciona normalmente, sem avisos de corridas.

### 5. Consultar o histórico

- **S5.1 (CA6.1)** — **Dado** que fechei vários turnos, **quando** abro o histórico, **então** vejo a lista do mais recente para o mais antigo, cada um com data, horário, líquido, R$/km líquido e R$/hora líquido. Tocar num turno abre o resultado dele.
- **S5.2 (CA6.4)** — **Dado** que não tenho turnos, **quando** abro o histórico, **então** vejo "Nenhum turno fechado ainda" e um botão para fechar o primeiro.
- **S5.4 (CA6.5)** — **Dado** dois turnos no mesmo dia, **quando** abro o histórico, **então** vejo o total do dia antes deles, com o bruto, o líquido somado e o R$/hora bruto e líquido. Dia com um turno só não repete o total. Tocar no total abre a página do dia.
- **S5.5 (CA6.6)** — **Dado** que tenho turnos, **quando** abro o histórico, **então** vejo no topo a semana do turno mais recente, de segunda a domingo, com a conta inteira (bruto − combustível − manutenção = líquido), o R$/hora e o R$/km bruto e líquido, os km e as horas.
- **S5.6 (CA6.7)** — **Dado** dois turnos no mesmo dia, **quando** vejo o resultado de um deles, **então** vejo o total do dia e um link para o histórico.
- **S5.7 (CA6.8)** — **Dado** um turno fechado, **quando** edito e salvo, **então** ele é recalculado com o perfil da época, as corridas continuam, e um erro não muda nada.
- **S5.8 (CA6.9, CA6.10)** — **Dado** um turno ou um dia, **quando** apago, **então** antes vejo uma confirmação com o que vai sumir, e só depois de confirmar ele sai do histórico.
- **S5.9 (CA6.11)** — **Dado** um turno de outra pessoa, **quando** tento editar ou apagar, **então** vejo "Turno não encontrado" e nada muda.
- As médias são ponderadas: ganho ou líquido somados ÷ km somados e ÷ horas somadas (D23). Um turno curto não pesa igual a um longo.
- **S5.3 (CA6.3)** — **Dado** dois usuários com turnos, **quando** cada um abre o histórico, **então** cada um vê só os próprios turnos. Tentar abrir um turno de outra pessoa mostra "Turno não encontrado", igual a um turno que não existe, e também não deixa lançar corrida nele.

### 6. Em todas as telas (CA1.10, D10)

- **S6.1** — **Dado** que estou dentro do app, **quando** quero mudar de tela, **então** encontro Fechar turno, Histórico, Manutenção e Perfil sempre à mão: no celular, em abas fixas embaixo, ao alcance do polegar; no computador, num menu lateral, com o menu e o conteúdo juntos no centro da tela (D27). Na tela de uma peça da manutenção, no computador, "Salvar" e "Remover este item" ficam lado a lado, centralizados. Em todas as telas, no computador, os botões de ação têm o mesmo tamanho e ficam centralizados.
- **S6.2** — **Dado** que quero sair da conta, **quando** procuro "Sair", **então** ele fica na tela do perfil, e não nas abas. "Como usar" fica no topo.

### 7. Melhorias de 15/12 (Gustavo, depois de usar o app)

Critérios no PRD: CA1.9, CA7.8, CA8.3, H9 e H10. Resumo para quem lê a spec:

- **S7.1 (CA9.1, CA9.3)** — **Dado** que trabalho no iFood e no 99Food, **quando** fecho o turno, **então** informo o total de cada aplicativo e em quantas corridas, sem lançar corrida por corrida; a soma vira o ganho.
- **S7.2 (CA9.4)** — **Dado** turnos separados por aplicativo, **quando** abro Histórico → Aplicativos, **então** vejo qual aplicativo rendeu mais, com valor por corrida e parte do ganho.
- **S7.3 (CA10.1, CA10.2)** — **Dado** que trabalho na janta, **quando** toco em "Janta", **então** início e fim são preenchidos com os horários que defini no perfil.
- **S7.4 (CA1.9)** — **Dado** que estou criando a conta, **quando** escolho moto ou carro, **então** a lista de manutenção e o guia de consumo já vêm do meu tipo.
- **S7.5 (CA8.3)** — **Dado** que nunca usei o app, **quando** começo o tutorial, **então** ele me leva pelas telas de verdade, destacando o que fazer em cada uma.

### 8. Telas em lista, meta e relatório (16/12, D25)

- **S8.1 (CA11.1, CA11.2)** — **Dado** que abro o Perfil, **quando** toco em Combustível, **então** abro uma tela só com consumo, preço e o guia de consumo; ao salvar, volto à lista com "Salvo".
- **S8.2 (CA11.4, CA11.5)** — **Dado** que abro a Manutenção, **quando** toco em "Óleo e filtro", **então** abro a tela do item; ao salvar, a lista inteira passa a contar nos turnos.
- **S8.3 (CA12.1)** — **Dado** uma meta da semana de R$ 700,00 e a semana da J6 (R$ 246,00), **quando** abro o Histórico, **então** vejo a barra em 35% e "Faltam R$ 454,00: cerca de 24h no ritmo desta semana (R$ 18,92/h)".
- **S8.4 (CA12.2)** — **Dado** turnos em semanas diferentes, **quando** escolho a semana de 07/12 a 13/12, **então** vejo o líquido só dessa semana.
- **S8.6 (D26)** — **Dado** as telas de resumo (histórico, relatório, resultado e dia), **quando** abro, **então** o painel é claro, como no app do iFood, com o número grande escuro; só o botão "Ver relatório de ganhos" fica colorido.
- **S8.5 (CA12.3, CA12.4)** — **Dado** a semana da J6 com 10, 6 e 8 corridas, **quando** abro o relatório da semana, **então** vejo R$ 246,00, barras na segunda (R$ 76,00) e na terça (R$ 170,00) e o detalhe: 24 corridas, ganho bruto R$ 300,00 e ganho líquido R$ 246,00.

**Fora desta spec, mas no PRD:** criar conta, entrar, sair, nome e telefone (H1) e a página "Como usar" (H8).

## Fora do escopo

**Fica para depois** (perguntas em aberto do PRD):
- editar ou excluir uma corrida já lançada (o turno pode ser editado e apagado, D24);
- turno com mais de 24 horas: hoje, fim menor que o início sempre significa "dia seguinte".

**Não faz parte do produto** (PRD, *Fora do escopo*):
- aviso automático na tela na hora da corrida (sobre iFood, Uber ou 99); é uma visão futura;
- custos além de combustível e manutenção: seguro, IPVA, depreciação, alimentação, estacionamento e pedágio;
- manutenção com intervalo por tempo (ex.: "toda semana"); só por km;
- lembretes de manutenção ("faltam 150 km para trocar o óleo"); é uma visão futura;
- consumo ou intervalos de manutenção sugeridos pelo modelo do veículo;
- regras de caminhoneiros;
- importar ganhos e km das plataformas automaticamente;
- gráficos, exportação para planilha e app instalável no celular;
- vários veículos por usuário.
