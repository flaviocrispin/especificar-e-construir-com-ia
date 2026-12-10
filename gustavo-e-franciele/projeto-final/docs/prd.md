# PRD — Fechamento de turno

## Dados do projeto

- **Produto:** FechaTurno, miniaplicação web (Flask) para quem trabalha dirigindo por aplicativo.
- **Funcionalidade principal:** fechar um turno de trabalho e ver o resultado real dele.
- **Dupla:** Gustavo (Pessoa B) e Franciele (Pessoa A). Módulo 2, "Especificar e construir com IA", Ada / DiverseDev 2026.
- **Divisão:** Franciele (Pessoa A) cuida do **front-end**: telas, formulários, rotas Flask e protótipo. Gustavo (Pessoa B) cuida do **back-end**: validação, cálculos, banco de dados e regras de conta. Cada história tem uma parte de cada um.

## Objetivos

- Mostrar ao entregador ou motorista de app **quanto sobrou de verdade** no turno: ganho bruto menos combustível.
- Fechar um turno preenchendo **no máximo 6 campos obrigatórios** (ganho, km inicial, km final, início, fim e data), em menos de 1 minuto.
- Calcular combustível, ganho líquido, R$/km e R$/hora **exatos ao centavo**, com todos os critérios de aceite cobertos por testes automatizados (pytest).
- Dizer, de forma objetiva, se o turno e cada corrida lançada atingiram o **mínimo de R$/km** e a **meta de R$/hora** do usuário.

## Contexto

Quem trabalha com entregas de moto ou com transporte por app (Uber, 99, iFood) vê no aplicativo só o **ganho bruto** e o km das corridas aceitas. Ficam de fora o km rodado vazio (indo até a coleta, voltando, esperando chamada) e o gasto com combustível. Por isso muita gente não sabe quanto ganhou por hora ou por km, nem se compensou trabalhar naquele horário ou aceitar aquele tipo de corrida.

A ideia nasceu da experiência de um integrante da dupla, que trabalha como entregador de moto. A versão ideal seria um aviso na tela no momento da oferta de corrida. Isso exige um app Android que lê a tela de outros apps, o que não cabe neste laboratório (ver *Fora do escopo*). O fechamento do turno resolve a parte do problema que dá para resolver com calma, em casa, e ensina com o tempo quais turnos e corridas valem a pena.

## Premissas

1. O usuário informa o **ganho bruto total** do turno como o app mostra, já com gorjetas e bônus.
2. O **km rodado** vem do hodômetro (km final − km inicial), por isso já inclui o km rodado vazio.
3. O único custo descontado é o **combustível**: litros = km rodado ÷ consumo (km/l); custo = litros × preço por litro.
4. O turno é registrado no **dia em que começou**. Se o horário de fim for menor ou igual ao de início, o turno passou da meia-noite.
5. Valores em dinheiro são arredondados para **2 casas** só no resultado final (meio centavo arredonda para cima). Na tela, o separador decimal é a vírgula.
6. O turno guarda uma **cópia** do consumo, do preço do combustível, do mínimo e da meta usados no cálculo. Mudar o perfil depois não altera turnos antigos.
7. Cada usuário só vê e altera os **próprios** dados.

## Histórias e critérios de aceite

### H1 — Criar conta e entrar

**Como** trabalhador de app, **quero** ter uma conta **para** que meus turnos fiquem guardados só para mim.

- **CA1.1** — **Dado** um e-mail ainda não cadastrado e uma senha com pelo menos 8 caracteres, **quando** crio a conta, **então** a conta é criada e eu entro no app.
- **CA1.2** — **Dado** um e-mail já cadastrado, **quando** tento criar outra conta com ele, **então** vejo "E-mail já cadastrado" e nenhuma conta nova é criada.
- **CA1.3** — **Dado** uma senha com menos de 8 caracteres, **quando** tento criar a conta, **então** vejo "A senha precisa ter pelo menos 8 caracteres".
- **CA1.4** — **Dado** e-mail ou senha errados, **quando** tento entrar, **então** vejo "E-mail ou senha inválidos", sem dizer qual dos dois está errado.
- **CA1.5** — **Dado** que não estou logado, **quando** abro qualquer página que não seja entrar ou criar conta, **então** sou levado para a tela de entrar.

### H2 — Configurar o perfil do veículo

**Como** trabalhador de app, **quero** informar o consumo do meu veículo, o preço do combustível e minhas metas **para** que o cálculo use os meus números.

- **CA2.1** — **Dado** consumo e preço do combustível maiores que zero, **quando** salvo o perfil, **então** os valores ficam guardados e aparecem preenchidos na próxima vez.
- **CA2.2** — **Dado** consumo ou preço igual a zero, negativo ou que não é número, **quando** salvo, **então** vejo qual campo está inválido e nada é salvo.
- **CA2.3** — **Dado** que digito números com vírgula (ex.: "5,89") ou com ponto ("5.89"), **quando** salvo, **então** os dois formatos são aceitos como o mesmo valor.
- **CA2.4** — **Dado** que deixo o mínimo de R$/km e a meta de R$/hora em branco, **quando** salvo, **então** o perfil é salvo, porque esses dois campos são opcionais.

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

### H4 — Veredito do turno

**Como** trabalhador de app, **quero** saber se o turno atingiu meu mínimo por km e minha meta por hora **para** decidir se vale repetir aquele horário.

- **CA4.1** — **Dado** mínimo de R$ 1,30/km, **quando** o turno tem R$ 1,35/km líquido, **então** o veredito de km é "atingiu"; com R$ 1,29/km líquido, é "abaixo".
- **CA4.2** — **Dado** mínimo de R$ 1,35/km, **quando** o turno tem exatamente R$ 1,35/km líquido, **então** o veredito é "atingiu" (igual conta como atingiu).
- **CA4.3** — **Dado** meta de R$ 30,00/h, **quando** o turno tem R$ 32,40/h líquido, **então** o veredito de hora é "atingiu"; com R$ 29,99/h, é "abaixo".
- **CA4.4** — **Dado** perfil sem mínimo por km (ou sem meta por hora), **quando** fecho o turno, **então** os números aparecem normalmente e aquele veredito não aparece.
- **CA4.5** — **Dado** que o veredito sempre usa o valor **líquido**, **quando** vejo o resultado, **então** bruto e líquido aparecem lado a lado, e o veredito fica ao lado do líquido.

### H5 — Lançar corridas do turno (opcional)

**Como** trabalhador de app, **quero** lançar valor e km de cada corrida **para** descobrir quais corridas não compensaram.

- **CA5.1** — **Dado** uma corrida de R$ 12,00 e 8 km, combustível a R$ 0,15/km (R$ 6,00 ÷ 40 km/l), **quando** salvo, **então** a corrida mostra líquido R$ 10,80 e R$ 1,35/km líquido.
- **CA5.2** — **Dado** mínimo de R$ 1,30/km, **quando** uma corrida fica abaixo dele, **então** ela aparece marcada como "abaixo do mínimo".
- **CA5.3** — **Dado** que a soma dos valores das corridas é diferente do ganho do turno, **quando** vejo o turno, **então** aparece um **aviso** (não um erro) com a diferença, por exemplo "As corridas somam R$ 170,00; o turno tem R$ 180,00 (diferença R$ 10,00)".
- **CA5.4** — **Dado** que a soma dos km das corridas passa do km rodado no turno, **quando** vejo o turno, **então** aparece o aviso "As corridas somam mais km do que o turno".
- **CA5.5** — **Dado** uma corrida com valor negativo, ou km igual a zero ou negativo, **quando** salvo, **então** vejo qual campo está inválido e ela não é salva.
- **CA5.6** — **Dado** um turno sem corridas, **quando** vejo o turno, **então** ele funciona normalmente, sem avisos de corridas.

### H6 — Histórico de turnos

**Como** trabalhador de app, **quero** ver meus turnos anteriores **para** comparar dias e horários.

- **CA6.1** — **Dado** que fechei vários turnos, **quando** abro o histórico, **então** vejo a lista do mais recente para o mais antigo, com data, horário, líquido, R$/km líquido e R$/hora líquido.
- **CA6.2** — **Dado** que mudei o preço do combustível no perfil, **quando** abro um turno antigo, **então** ele continua com os valores calculados na época (premissa 6).
- **CA6.3** — **Dado** dois usuários com turnos, **quando** cada um abre o histórico, **então** cada um vê só os próprios turnos; abrir o endereço de um turno de outra pessoa mostra "Turno não encontrado".
- **CA6.4** — **Dado** que não tenho turnos, **quando** abro o histórico, **então** vejo "Nenhum turno fechado ainda" e um botão para fechar o primeiro.

## Perguntas em aberto

1. O histórico deve mostrar um **resumo da semana** (soma do líquido e médias), ou isso fica para depois?
2. O usuário pode **editar** ou **excluir** um turno já fechado? Se puder editar, o cálculo usa o perfil da época ou o atual?
3. Um turno pode durar **mais de 24 horas**? (Hoje o horário de fim menor que o de início sempre significa "dia seguinte".)
4. Vale guardar o **tipo de veículo** (moto, carro) só como rótulo, para o histórico?

## Fora do escopo

- **Aviso automático na tela na hora da corrida** (overlay sobre iFood, Uber, 99). Exige app Android nativo lendo a tela de outros apps; fica como visão futura. O módulo de cálculo foi pensado para ser reaproveitado nele.
- Custos além do combustível: manutenção, pneu, óleo, seguro, IPVA, depreciação, alimentação, estacionamento, pedágio.
- Regras de caminhoneiros (frete por tonelada, diesel com Arla, pedágio por eixo).
- Integração com as plataformas para importar ganhos e km automaticamente.
- Recuperar senha, login com Google, exclusão de conta pelo próprio usuário.
- Gráficos, exportação para planilha e app instalável no celular.
- Vários veículos por usuário.
