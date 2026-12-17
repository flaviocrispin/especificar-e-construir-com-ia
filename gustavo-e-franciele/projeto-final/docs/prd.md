# PRD — Fechamento de turno

## Dados do projeto

- **Produto:** FechaTurno, miniaplicação web (Flask) para quem trabalha dirigindo por aplicativo.
- **Funcionalidade principal:** fechar um turno de trabalho e ver o resultado real dele, descontando combustível e desgaste do veículo.
- **Dupla:** Gustavo (Pessoa B) e Franciele (Pessoa A). Módulo 2, "Especificar e construir com IA", Ada / DiverseDev 2026.
- **Divisão:** Franciele (Pessoa A) cuida do **front-end**: telas, formulários, rotas Flask e protótipo. Gustavo (Pessoa B) cuida do **back-end**: validação, cálculos, banco de dados e regras de conta. Cada história tem uma parte de cada um.

## Objetivos

- Mostrar ao entregador ou motorista de app **quanto sobrou de verdade** no turno: ganho bruto menos combustível e menos manutenção.
- Fechar um turno preenchendo **no máximo 6 campos obrigatórios** (ganho, km inicial, km final, início, fim e data), em menos de 1 minuto.
- Calcular combustível, ganho líquido, R$/km e R$/hora **exatos ao centavo**, com todos os critérios de aceite cobertos por testes automatizados (pytest).
- Dizer, de forma objetiva, se o turno e cada corrida lançada atingiram o **mínimo de R$/km** e a **meta de R$/hora** do usuário.

## Contexto

Quem trabalha com entregas de moto ou com transporte por app (Uber, 99, iFood) vê no aplicativo só o **ganho bruto** e o km das corridas aceitas. Ficam de fora o km rodado vazio (indo até a coleta, voltando, esperando chamada) o gasto com combustível e o desgaste do veículo (óleo, pneus, freios, relação), que para quem roda centenas de km por semana vira um custo fixo alto. Por isso muita gente não sabe quanto ganhou por hora ou por km, nem se compensou trabalhar naquele horário ou aceitar aquele tipo de corrida.

A ideia nasceu da experiência de um integrante da dupla, que trabalha como entregador de moto, mas vale do mesmo jeito para quem trabalha de carro (motorista de Uber e 99, entregador de Shopee ou Mercado Livre com carro próprio). A versão ideal seria um aviso na tela no momento da oferta de corrida. Isso exige um app Android que lê a tela de outros apps, o que não cabe neste laboratório (ver *Fora do escopo*). O fechamento do turno resolve a parte do problema que dá para resolver com calma, em casa, e ensina com o tempo quais turnos e corridas valem a pena.

## Premissas

1. O usuário informa o **ganho bruto total** do turno como o app mostra, já com gorjetas e bônus.
2. O **km rodado** vem do hodômetro (km final − km inicial), por isso já inclui o km rodado vazio.
3. Os custos descontados são o **combustível** (litros = km rodado ÷ consumo em km/l; custo = litros × preço por litro) e a **manutenção**, convertida em custo por km: cada item custa "valor da troca ÷ km entre trocas", e o custo de manutenção do turno é km rodado × soma desses custos.
4. O turno é registrado no **dia em que começou**. Se o horário de fim for menor ou igual ao de início, o turno passou da meia-noite.
5. Valores em dinheiro são arredondados para **2 casas** só no resultado final (meio centavo arredonda para cima). Na tela, o separador decimal é a vírgula.
6. O turno guarda uma **cópia** do consumo, do preço do combustível, do custo de manutenção por km, do mínimo e da meta usados no cálculo. Mudar o perfil depois não altera turnos antigos.
7. Cada usuário só vê e altera os **próprios** dados.

## Histórias e critérios de aceite

### H1 — Criar conta e entrar

**Como** trabalhador de app, **quero** ter uma conta **para** que meus turnos fiquem guardados só para mim.

- **CA1.1** — **Dado** um e-mail ainda não cadastrado e uma senha com pelo menos 8 caracteres, **quando** crio a conta, **então** a conta é criada e eu entro no app.
- **CA1.2** — **Dado** um e-mail já cadastrado, **quando** tento criar outra conta com ele, **então** vejo "E-mail já cadastrado" e nenhuma conta nova é criada.
- **CA1.3** — **Dado** uma senha com menos de 8 caracteres, **quando** tento criar a conta, **então** vejo "A senha precisa ter pelo menos 8 caracteres".
- **CA1.4** — **Dado** e-mail ou senha errados, **quando** tento entrar, **então** vejo "E-mail ou senha inválidos", sem dizer qual dos dois está errado.
- **CA1.5** — **Dado** que não estou logado, **quando** abro qualquer página que não seja entrar, criar conta ou "Como usar", **então** sou levado para a tela de entrar.
- **CA1.6** — **Dado** que deixo o nome em branco (ou só com espaços), **quando** crio a conta, **então** vejo "Nome: informe seu nome" e nenhuma conta é criada. O nome é guardado sem os espaços das pontas.
- **CA1.7** — **Dado** um telefone opcional, **quando** crio a conta, **então** ele é aceito em branco ou com DDD e 10 ou 11 dígitos, digitado com ou sem parênteses, espaços e hífen (ex.: "(11) 91234-5678"), e é guardado só com os dígitos. O código do Brasil na frente, como o preenchimento automático do celular coloca ("+55 11 91234-5678" ou "55 (11) 3456-7890"), também é aceito e não é guardado; um número com 10 ou 11 dígitos que começa com 55 é do DDD 55 (RS) e fica como está. Código de outro país (ex.: "+1 202 555 0100"), "+55" sem DDD ou qualquer outra coisa mostra "Telefone: informe com DDD, como (11) 91234-5678" e nenhuma conta é criada.
- **CA1.8** — **Dado** que estou logado, **quando** abro qualquer página, **então** o topo mostra "Olá," com o meu primeiro nome e o meu veículo (ex.: "Moto · Crosser 150").
- **CA1.9** — **Dado** que estou criando a conta, **quando** preencho o cadastro, **então** escolho se trabalho de **moto** ou de **carro**; sem essa escolha vejo "Tipo de veículo: escolha moto ou carro" e nenhuma conta é criada. A lista pronta da manutenção e o guia de consumo já seguem essa escolha, que posso trocar depois no perfil.
- **CA1.10** — **Dado** que estou logado, **quando** quero mudar de tela, **então** encontro Fechar turno, Histórico, Manutenção e Perfil sempre à mão: em abas fixas embaixo, no celular, e num menu lateral, no computador. No computador, o menu e o conteúdo ficam juntos no centro da tela, sem um vazio grande de um lado só. "Como usar" fica no topo de todas as páginas, e "Sair da conta" fica no perfil.

### H2 — Configurar o perfil do veículo

**Como** trabalhador de app, **quero** informar o consumo do meu veículo, o preço do combustível e minhas metas **para** que o cálculo use os meus números.

- **CA2.1** — **Dado** consumo e preço do combustível maiores que zero, **quando** salvo o perfil, **então** os valores ficam guardados e aparecem preenchidos na próxima vez.
- **CA2.2** — **Dado** consumo ou preço igual a zero, negativo ou que não é número, **quando** salvo, **então** vejo qual campo está inválido e nada é salvo.
- **CA2.3** — **Dado** que digito números com vírgula (ex.: "5,89") ou com ponto ("5.89"), **quando** salvo, **então** os dois formatos são aceitos como o mesmo valor.
- **CA2.4** — **Dado** que deixo o mínimo de R$/km e a meta de R$/hora em branco, **quando** salvo, **então** o perfil é salvo, porque esses dois campos são opcionais.
- **CA2.6** — **Dado** que salvo o perfil, **quando** escolho o tipo de veículo, **então** ele precisa ser **moto** ou **carro** (sem tipo, vejo "Tipo de veículo: escolha moto ou carro" e nada é salvo); o apelido (ex.: "Crosser 150") é opcional, com até 40 caracteres, e volta preenchido na próxima vez.
- **CA2.7** — **Dado** que meu perfil é de uma moto, **quando** abro a manutenção pela primeira vez, **então** a lista pronta já vem a de moto (e a de carro, para carro), e ainda posso trocar.
- **CA2.5** — **Dado** que não sei o consumo do meu veículo, **quando** clico em "Não sei quanto meu veículo faz por litro", **então** vejo um guia passo a passo para medir: encher o tanque até o automático da bomba, zerar o hodômetro parcial (trip), rodar normalmente até precisar abastecer (de preferência mais de meio tanque), encher de novo no mesmo posto e, se possível, na mesma bomba, anotar os litros e os km do parcial, dividir km ÷ litros, com um exemplo numérico (ex.: 312 km ÷ 7,8 l = 40 km/l) e a dica de repetir duas ou três vezes e usar a média. Cada passo tem um desenho, e o guia tem uma versão para **moto** e outra para **carro** (exemplo do carro: 420 km ÷ 35 l = 12 km/l), conforme o meu veículo.

### H3 — Fechar um turno

**Como** trabalhador de app, **quero** lançar o turno que terminei **para** ver quanto ganhei de verdade.

- **CA3.1** — **Dado** perfil com consumo 40 km/l e combustível a R$ 6,00, **quando** fecho um turno com ganho de R$ 180,00, km 12.000 → 12.120 e horário 18:00 → 23:00, **então** vejo: 120 km rodados, 5h, combustível R$ 18,00, líquido R$ 162,00, R$/km bruto 1,50 e líquido 1,35, R$/hora bruto 36,00 e líquido 32,40.
- **CA3.2** — **Dado** início às 19:00 e fim às 01:30, **quando** fecho o turno, **então** a duração é 6h30 e o turno fica com a data do dia em que começou.
- **CA3.3** — **Dado** início e fim no mesmo horário, **quando** fecho o turno, **então** vejo "O fim precisa ser diferente do início" e nada é salvo.
- **CA3.4** — **Dado** km final menor que o km inicial, **quando** fecho o turno, **então** vejo "O km final não pode ser menor que o inicial" e nada é salvo.
- **CA3.5** — **Dado** km final igual ao inicial (0 km rodado), **quando** fecho o turno, **então** o turno é salvo, o combustível é R$ 0,00 e R$/km aparece como "—", sem veredito de km.
- **CA3.6** — **Dado** que o combustível custou mais do que o ganho, **quando** fecho o turno, **então** o líquido aparece negativo (ex.: −R$ 4,50) e os vereditos são "abaixo".
- **CA3.7** — **Dado** que ainda não configurei o perfil, **quando** tento fechar um turno, **então** sou levado para a tela de perfil com o aviso "Configure seu veículo antes de fechar um turno".
- **CA3.8** — **Dado** ganho negativo ou que não é número, **quando** fecho o turno, **então** vejo qual campo está inválido e nada é salvo. Ganho igual a zero é aceito.
- **CA3.9** — **Dado** que já salvei o perfil do veículo, mas ainda não salvei a manutenção ou não fechei nenhum turno, **quando** abro a tela de fechar turno, **então** vejo o cartão "Primeiros passos" com os três passos nesta ordem: configurar o veículo, salvar a manutenção e fechar o primeiro turno. O cartão mostra quantos já fiz (ex.: "1 de 3") e marca os passos feitos; os que faltam levam à tela de cada um. Se já fechei um turno sem salvar a manutenção, ele continua pedindo a manutenção ("2 de 3"). Quando os três estão feitos, o cartão some. Sem perfil salvo, a tela nem abre (CA3.7).

### H4 — Veredito do turno

**Como** trabalhador de app, **quero** saber se o turno atingiu meu mínimo por km e minha meta por hora **para** decidir se vale repetir aquele horário.

- **CA4.1** — **Dado** mínimo de R$ 1,30/km, **quando** o turno tem R$ 1,35/km líquido, **então** o veredito de km é "atingiu"; com R$ 1,29/km líquido, é "abaixo".
- **CA4.2** — **Dado** mínimo de R$ 1,35/km, **quando** o turno tem exatamente R$ 1,35/km líquido, **então** o veredito é "atingiu" (igual conta como atingiu).
- **CA4.3** — **Dado** meta de R$ 30,00/h, **quando** o turno tem R$ 32,40/h líquido, **então** o veredito de hora é "atingiu"; com R$ 29,99/h, é "abaixo".
- **CA4.4** — **Dado** perfil sem mínimo por km (ou sem meta por hora), **quando** fecho o turno, **então** os números aparecem normalmente e aquele veredito não aparece.
- **CA4.5** — **Dado** que o veredito sempre usa o valor **líquido**, **quando** vejo o resultado, **então** bruto e líquido aparecem lado a lado, e o veredito fica ao lado do líquido.
- **CA4.6** — **Dado** mínimo de R$ 1,40/km e meta de R$ 30,00/h, **quando** vejo um turno com R$ 1,35/km e R$ 32,40/h líquidos, **então** um medidor mostra o R$/km contra o mínimo (abaixo) e outro o R$/hora contra a meta (atingiu); sem mínimo ou sem meta, aquele medidor não aparece.

### H5 — Lançar corridas do turno (opcional; o comum é o total por aplicativo, H9)

**Como** trabalhador de app, **quero** lançar valor e km de cada corrida **para** descobrir quais corridas não compensaram.

- **CA5.1** — **Dado** uma corrida de R$ 12,00 e 8 km, combustível a R$ 0,15/km (R$ 6,00 ÷ 40 km/l), **quando** salvo, **então** a corrida mostra líquido R$ 10,80 e R$ 1,35/km líquido.
- **CA5.2** — **Dado** mínimo de R$ 1,30/km, **quando** uma corrida fica abaixo dele, **então** ela aparece marcada como "abaixo do mínimo".
- **CA5.3** — **Dado** que a soma dos valores das corridas é diferente do ganho do turno, **quando** vejo o turno, **então** aparece um **aviso** (não um erro) com a diferença, por exemplo "As corridas somam R$ 170,00; o turno tem R$ 180,00 (diferença R$ 10,00)".
- **CA5.4** — **Dado** que a soma dos km das corridas passa do km rodado no turno, **quando** vejo o turno, **então** aparece o aviso "As corridas somam mais km do que o turno".
- **CA5.5** — **Dado** uma corrida com valor negativo, ou km igual a zero ou negativo, **quando** salvo, **então** vejo qual campo está inválido e ela não é salva.
- **CA5.6** — **Dado** um turno sem corridas, **quando** vejo o turno, **então** ele funciona normalmente, sem avisos de corridas.

### H6 — Histórico de turnos

**Como** trabalhador de app, **quero** ver meus turnos anteriores **para** comparar dias e horários.

- **CA6.1** — **Dado** que fechei vários turnos, **quando** abro o relatório de ganhos (CA12.3; antes, o histórico, revisão D26), **então** vejo a lista dos turnos do período, do mais recente para o mais antigo, com data, horário, líquido, R$/km líquido e R$/hora líquido.
- **CA6.2** — **Dado** que mudei o preço do combustível no perfil, **quando** abro um turno antigo, **então** ele continua com os valores calculados na época (premissa 6).
- **CA6.3** — **Dado** dois usuários com turnos, **quando** cada um abre o histórico, **então** cada um vê só os próprios turnos; tentar abrir um turno de outra pessoa mostra "Turno não encontrado".
- **CA6.4** — **Dado** que não tenho turnos, **quando** abro o histórico, **então** vejo "Nenhum turno fechado ainda" e um botão para fechar o primeiro.
- **CA6.5** — **Dado** que fechei mais de um turno no mesmo dia, **quando** vejo a lista de turnos do relatório (D26), **então** vejo o total do dia antes dos turnos desse dia: quantos turnos, o ganho bruto, o líquido somado e o R$/hora bruto e líquido do dia. Um dia com um turno só não repete o total. Tocar no total abre a página do dia (CA6.10).
- **CA6.6** — **Dado** que tenho turnos, **quando** abro o histórico, **então** vejo no topo o resumo da semana do turno mais recente, de segunda a domingo: as datas, quantos turnos, a conta inteira (ganho bruto − combustível − manutenção = líquido). O R$/hora e o R$/km, os km e as horas ficam no relatório (D25).
- **CA6.7** — **Dado** que fechei mais de um turno no mesmo dia, **quando** vejo o resultado de um deles, **então** vejo também o total do dia: quantos turnos e o líquido somado, com um link para o histórico.

- **CA6.8** — **Dado** um turno fechado, **quando** toco em "Editar turno" no resultado, **então** vejo o formulário de fechar turno preenchido com data, horários, ganho, km e aplicativos. Ao salvar, o turno é recalculado com o combustível, a manutenção, o mínimo e a meta da época em que foi fechado (revisão D24), e as corridas lançadas continuam. Com erro, vejo a mensagem do fechar turno, o que digitei continua nos campos e nada muda.
- **CA6.9** — **Dado** um turno, **quando** toco em "Apagar turno", **então** vejo "Apagar este turno?" com a data, o horário e o líquido. Só ao confirmar o turno some, junto com as corridas e os aplicativos dele, e volto ao histórico com "Turno apagado".
- **CA6.10** — **Dado** um dia com turnos, **quando** abro a página do dia, **então** vejo o mesmo painel da semana, só com esse dia, e os turnos dele. "Apagar o dia" pede confirmação, com quantos turnos e o líquido, e só então apaga todos os turnos daquela data. Volto ao histórico com "Dia apagado".
- **CA6.11** — **Dado** um turno ou um dia de outra pessoa (ou que não existe), **quando** tento editar, apagar ou abrir a página do dia, **então** vejo "Turno não encontrado" ou "Nenhum turno neste dia", e nada muda.

As médias do dia e da semana são ponderadas: o ganho ou o líquido somados divididos pelos km somados e pelas horas somadas (revisão D23). O turno conta no dia em que começou. Sem km rodados, o R$/km aparece como "—".

### H7 — Custos de manutenção

**Como** trabalhador de app, **quero** informar o que gasto com manutenção do veículo **para** que o lucro do turno desconte também o desgaste.

- **CA7.1** — **Dado** um item "Óleo e filtro" de R$ 120,00 a cada 1.000 km, **quando** salvo, **então** vejo o custo do item como "R$ 12,00 a cada 100 km" (R$ 0,12 por km; a tela usa 100 km porque valores por km ficam pequenos demais para ler).
- **CA7.2** — **Dado** que ainda não cadastrei itens, **quando** abro a tela de manutenção, **então** escolho se meu veículo é **moto** ou **carro** e vejo a lista pronta daquele tipo, com itens comuns (moto: óleo e filtro, pneu dianteiro, pneu traseiro, pastilhas de freio, relação, fluido de freio; carro: óleo e filtro, filtro de ar, jogo de pneus, pastilhas de freio, alinhamento e balanceamento, correia dentada, fluido de freio) e valores de exemplo marcados como "exemplo: confira no manual e na sua oficina", que posso editar, remover ou completar com itens meus.
- **CA7.3** — **Dado** custo negativo, ou km entre trocas igual a zero, negativo ou que não é número, **quando** salvo o item, **então** vejo qual campo está inválido e nada é salvo.
- **CA7.4** — **Dado** perfil de 40 km/l a R$ 6,00 e manutenção de R$ 0,15 por km, **quando** fecho um turno de R$ 180,00 com 120 km, **então** vejo combustível R$ 18,00, manutenção R$ 18,00 e líquido R$ 144,00.
- **CA7.5** — **Dado** que não tenho itens de manutenção, **quando** fecho um turno, **então** a manutenção é R$ 0,00 e o resultado é o mesmo do CA3.1.
- **CA7.6** — **Dado** que mudei meus itens de manutenção, **quando** abro um turno antigo, **então** ele continua com o custo de manutenção da época (premissa 6).
- **CA7.7** — **Dado** manutenção de R$ 0,15 por km, **quando** lanço uma corrida de R$ 12,00 com 8 km, **então** a corrida desconta combustível R$ 1,20 e manutenção R$ 1,20, com líquido R$ 9,60.
- **CA7.8** — **Dado** um item de manutenção, **quando** edito, **então** posso anotar a marca ou a peça que uso (ex.: "Levorin"), com até 40 caracteres; ela aparece junto do item e não entra em nenhuma conta.

### H8 — Como usar o site

**Como** trabalhador de app que nunca usou o FechaTurno, **quero** um guia curto **para** saber o que fazer em cada tela.

- **CA8.1** — **Dado** que estou ou não logado, **quando** abro "Como usar" (no topo de todas as páginas, um botão com o ponto de interrogação e o nome "Como usar" para leitor de tela, D26; e na tela de entrar), **então** vejo os passos na ordem: criar a conta, configurar o veículo (com o link para o guia de consumo), ajustar a manutenção, fechar o turno no fim do dia, ler o resultado (o que é líquido, R$/km, R$/hora e "atingiu"/"abaixo") e consultar o histórico.
- **CA8.2** — **Dado** que leio o guia, **quando** chego em cada passo, **então** há um exemplo com os números do CA3.1 e do CA7.4 (R$ 180,00 de ganho, 120 km, R$ 18,00 de combustível, R$ 18,00 de manutenção, R$ 144,00 de líquido).
- **CA8.3** — **Dado** que toco em "Começar o tutorial" (em "Como usar" ou no convite do perfil novo), **quando** ele começa, **então** passo pelas telas de verdade (perfil, manutenção, fechar turno e resultado) com um ponto destacado por vez e uma explicação do que fazer ali, posso sair a qualquer momento e, ao concluir, ele não aparece mais.

### H9 — Ganho por aplicativo

**Como** quem trabalha em mais de um aplicativo, **quero** informar quanto cada um pagou no turno **para** não lançar corrida por corrida e saber em qual vale mais a pena trabalhar.

- **CA9.1** — **Dado** que fecho um turno com iFood R$ 120,00 em 14 corridas e 99Food R$ 60,00 em 6, **quando** salvo, **então** o ganho do turno é R$ 180,00 e o resultado mostra, por aplicativo, o ganho, as corridas, o valor por corrida (R$ 8,57 e R$ 10,00) e a parte de cada um no ganho (67% e 33%).
- **CA9.2** — **Dado** uma linha com ganho e sem aplicativo, ganho que não é número ou é negativo, corridas que não são número inteiro, ou o mesmo aplicativo duas vezes, **quando** salvo, **então** vejo o erro com o número da linha (ex.: "Aplicativo 2: escolha o aplicativo") e nada é salvo.
- **CA9.3** — **Dado** que marquei no perfil os aplicativos em que trabalho, **quando** abro a tela de fechar turno, **então** eles já aparecem em linhas prontas para preencher. Quem preferir pode informar só o total do turno, como antes.
- **CA9.4** — **Dado** turnos separados por aplicativo (iFood R$ 200,00 em 24 corridas; 99Food R$ 60,00 em 6), **quando** abro Histórico → Aplicativos, **então** vejo os aplicativos do que mais rendeu ao que menos rendeu, com total, corridas, valor por corrida (R$ 8,33 e R$ 10,00) e parte do ganho (77% e 23%).

### H10 — Turnos do dia

**Como** trabalhador de app, **quero** escolher manhã, almoço, janta ou madrugada **para** não digitar os mesmos horários todo dia.

- **CA10.1** — **Dado** os horários-padrão (manhã 06:00–11:00, almoço 11:00–15:00, janta 18:00–23:00, madrugada 23:00–03:00), **quando** toco em "Janta" ao fechar o turno, **então** início e fim viram 18:00 e 23:00, e posso editá-los.
- **CA10.2** — **Dado** que troquei no perfil os horários da janta para 17:30–22:00, **quando** fecho um turno, **então** o botão "Janta" usa 17:30–22:00. Horário inválido ou fim igual ao início mostra o erro (ex.: "Manhã: o fim precisa ser diferente do início") e nada é salvo.
- **CA10.3** — **Dado** que abro a tela de fechar turno, **quando** ela aparece, **então** a data já vem com o dia de hoje e posso trocá-la (ex.: para fechar o turno de ontem). Se o turno tiver algum erro, a data volta como eu digitei.

### H11 — Telas em lista (estilo dos apps de entrega)

**Como** trabalhador de app, **quero** que o Perfil e a Manutenção sejam listas que abrem uma tela para cada assunto, **para** não ter uma tela comprida e cheia de campos.

- **CA11.1** — **Dado** que abro o Perfil, **quando** a tela aparece, **então** vejo cinco linhas, nesta ordem: Veículo, Combustível, Seus aplicativos, Seus turnos e Suas metas. Cada uma mostra um resumo do que está salvo (ex.: "40 km/l · R$ 6,00 o litro"); o Combustível ainda vazio mostra "Falta preencher". Embaixo ficam "Como usar" e "Sair da conta".
- **CA11.2** — **Dado** uma linha do Perfil, **quando** toco nela, **então** abro uma tela só com aqueles campos e um botão "Salvar". Ao salvar, volto ao Perfil com "Salvo". Com erro, vejo a mensagem na própria tela, o que digitei continua e nada é salvo (as regras de cada campo continuam as do H2, H9 e H10).
- **CA11.3** — **Dado** que ainda não preenchi o combustível, **quando** abro Suas metas, **então** volto para a tela do Combustível com "Preencha o combustível antes das metas".
- **CA11.4** — **Dado** que abro a Manutenção, **quando** a tela aparece, **então** vejo o total a cada 100 km e uma linha por item, só com o nome, que abre a tela do item. Na tela do item vejo o custo a cada 100 km e o custo da troca, troco nome, marca, custo e km e salvo, ou removo o item. A explicação do custo a cada 100 km vem recolhida, e abre com um toque (D26). "Adicionar item" abre a mesma tela vazia.
- **CA11.5** — **Dado** que a Manutenção ainda é a lista pronta (CA7.2), **quando** salvo um item ou toco em "Usar esta lista", **então** a lista inteira passa a ser minha e entra na conta dos turnos.

### H12 — Meta da semana e relatório de ganhos

**Como** trabalhador de app, **quero** acompanhar a semana contra uma meta e ver relatórios por dia, semana e mês **para** saber quanto falta e onde rendeu.

- **CA12.1** — **Dado** que defini em Suas metas uma meta da semana de R$ 700,00 (opcional, contada sobre o líquido), **quando** abro o Histórico numa semana com R$ 246,00 de líquido, **então** vejo "Sua meta: R$ 700,00", uma barra em 35% e "Faltam R$ 454,00: cerca de 24h no ritmo desta semana (R$ 18,92/h)". Com a meta batida, vejo "Meta batida". Sem meta, vejo um link "Definir meta".
- **CA12.2** — **Dado** que tenho turnos em várias semanas, **quando** abro o Histórico, **então** vejo a semana do turno mais recente, com setas para a semana anterior e a seguinte e uma lista para escolher entre a semana atual, a passada e as semanas que têm turnos. Uma semana sem turnos mostra "Nenhum turno nesta semana". A lista de turnos fica no relatório, e não no histórico (D26).
- **CA12.3** — **Dado** o botão "Ver relatório de ganhos", **quando** toco nele, **então** abro o relatório com as abas Dia, Semana e Mês e setas para o período anterior e o seguinte. Em cada período vejo o líquido em destaque, barras com o líquido de cada dia (na semana e no mês), o detalhe (corridas feitas, ganho bruto, ganho líquido, km rodados e horas), um "Por hora e por km" que abre com um toque (R$/hora e R$/km, líquido e bruto) e a lista dos turnos do período (CA6.1, CA6.5).
- **CA12.4** — **Dado** um período sem turnos, **quando** abro o relatório, **então** vejo R$ 0,00 e "Feche um turno para ver seus ganhos aqui".

As corridas feitas são a soma das corridas informadas em cada aplicativo; num turno sem aplicativos, contam as corridas lançadas uma a uma (revisão D25).

## Perguntas em aberto

1. ~~O histórico deve mostrar um **resumo da semana** (soma do líquido e médias), ou isso fica para depois?~~ Resolvida em 16/12 (revisão D23): o resumo da semana e o total do dia entraram no H6 (CA6.5 a CA6.7).
2. ~~O usuário pode **editar** ou **excluir** um turno já fechado? Se puder editar, o cálculo usa o perfil da época ou o atual?~~ Resolvida em 16/12 (revisão D24): pode editar e apagar o turno, e apagar o dia inteiro; a edição usa o perfil da época (CA6.8 a CA6.11).
3. Um turno pode durar **mais de 24 horas**? (Hoje o horário de fim menor que o de início sempre significa "dia seguinte".)

## Fora do escopo

- **Aviso automático na tela na hora da corrida** (overlay sobre iFood, Uber, 99). Exige app Android nativo lendo a tela de outros apps; fica como visão futura. O módulo de cálculo foi pensado para ser reaproveitado nele.
- Custos além de combustível e manutenção: seguro, IPVA, depreciação, alimentação, estacionamento, pedágio.
- Manutenção com intervalo por tempo (ex.: "toda semana"); só por km.
- Sugestão de consumo ou de intervalos de manutenção pelo modelo do veículo (base de dados ou API de veículos).
- Regras de caminhoneiros (frete por tonelada, diesel com Arla, pedágio por eixo).
- Integração com as plataformas para importar ganhos e km automaticamente: iFood, 99 e Uber não oferecem acesso aberto aos dados do entregador. O H9 (total por aplicativo) resolve a parte de não lançar corrida por corrida.
- Recuperar senha, login com Google, exclusão de conta pelo próprio usuário.
- Usar o telefone para qualquer coisa (SMS, WhatsApp, recuperar senha) e confirmar que o número existe: ele só fica guardado.
- Editar nome ou telefone depois de criar a conta.
- Gráficos, exportação para planilha e app instalável no celular.
- Vários veículos por usuário.

### Visão futura

- **Agenda de manutenção com lembretes**: guardar o km da última troca de cada item e avisar "faltam 150 km para trocar o óleo", com dicas de cuidados do manual.
- **Aviso na tela durante a corrida**, reaproveitando o módulo de cálculo.
- **Consumo e intervalos sugeridos pelo modelo do veículo**, a partir de uma base de dados de motos e carros.
