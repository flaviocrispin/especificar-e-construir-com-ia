# PRD: Organizador de Prazos da Faculdade

> **Status:** versão 1 (10/12/2026), escrita a partir do rascunho em `docs/spec.md` e das decisões da dupla.
> Linguagem: **TypeScript**, rodando no Node.js sem bibliotecas externas, com testes no executor do próprio Node (`node --test`). A interface é a linha de comando, decidida no `docs/design.md`.
> Os critérios CA1 a CA14 mantêm a numeração do rascunho. Os critérios a partir do CA15 são novos.

## Dados do projeto

| | |
|---|---|
| Participantes | Maria Clara e Celso |
| Situação | Versão 1 |
| Entrega-alvo | 18/12/2026 |
| Design técnico | `design.md` |

## Objetivos

Uma miniaplicação em que a estudante registra as entregas da faculdade e vê, numa visão única, **o que está atrasado, o que vence hoje e o que vence nos próximos 7 dias**.

O projeto deu certo se, **na demonstração da aula 10 (até 18/12/2026)**,
seguindo um roteiro com entregas simuladas e "agora" fixo, escrito com o
gabarito antes da implementação:

| # | Objetivo | Meta | Como medir |
|---|----------|------|------------|
| O1 | A visão responde "o que eu entrego agora?" corretamente | **100%** das entregas do roteiro no grupo e na ordem do gabarito | Comparar a visão com o gabarito escrito à mão |
| O2 | Registrar é rápido o bastante para não ser adiado | **Menos de 30 segundos** por entrega | Cronometrar os registros do roteiro |
| O3 | Qualquer pessoa consegue começar sozinha | **Menos de 5 minutos** do clone à primeira visão, seguindo só o README | Uma pessoa da dupla, num clone limpo, segue o README sem consultar o código e cronometra |
| O4 | Erros nunca assustam quem usa | **0** stack traces no roteiro de erros (data inválida, campo vazio, arquivo corrompido) | Rodar os casos de erro do roteiro e conferir as mensagens |

Ter teste passando para todos os critérios de aceite é uma regra do processo, e não um objetivo do produto. Por isso ela fica em "Histórias com critérios de aceite".

## Contexto

Na faculdade, os prazos ficam espalhados entre SIGAA, Moodle, Classroom, grupos de WhatsApp e avisos em sala. É fácil perder uma entrega porque ninguém olha tudo junto.

O problema central é **ver tudo junto e por urgência**. Registrar, concluir e as validações existem para que essa visão seja confiável:

- sem **concluir**, as entregas feitas se acumulam em Atrasadas e o resumo perde o sentido;
- sem **recusar duplicatas**, a mesma entrega anotada de dois canais conta em dobro;
- sem o **aviso na confirmação**, uma entrega registrada para daqui a 12 dias some da visão, e a estudante pode achar que ela não foi salva.

Quem usa: a dupla, mas a aplicação deve funcionar para **qualquer colega que baixe o projeto e rode sem ajuda**.

## Premissas

- **Node.js 24 ou mais novo** instalado no computador. Ele roda os arquivos TypeScript direto, e a aplicação usa só os módulos do próprio Node, então não há nada a instalar com `npm` para usar (o TypeScript e os tipos do Node são só para desenvolvimento).
- **Uma usuária por arquivo.** Cada pessoa tem seu próprio JSON local, na pasta do projeto, sem login nem sincronização. O nome do arquivo fica para o `docs/design.md`.
- **Horário da Bahia (UTC−3, sem horário de verão).** A lógica recebe o "agora" como parâmetro. A interface lê o relógio do sistema e converte para UTC−3, a menos que o "agora" seja fixado com `--agora` (H5). Assim, testes e demonstração são reproduzíveis.
- **Lógica separada da interface.** Os testes automatizados cobrem a lógica. A interface só lê a entrada, chama a lógica e mostra o resultado.
- **Mensagens para quem não é programadora.** Nenhum erro de entrada, de arquivo ou de uso do comando mostra stack trace ou texto técnico em inglês, salvo com `--debug` (H5). Toda mensagem diz o que aconteceu e o que fazer.
- **README** com instruções para baixar, rodar e usar, em linguagem não técnica. Ele é verificado à mão: uma colega de fora da dupla segue o README sem ajuda.
- **Janela fixa de 7 dias**, por decisão da dupla.

## Histórias com critérios de aceite

Em todos os critérios, **agora = 08/12/2026 às 10:00** (horário da Bahia), salvo quando indicado. Cada critério tem pelo menos um teste em `tests/`.

### H1. Registrar uma entrega

> Como estudante, quero registrar uma entrega com matéria, título, data e, se houver, horário, para que ela entre na minha visão de prazos.

**Regras**

- **Campos:** matéria e título obrigatórios (espaços nas pontas são removidos), data obrigatória e horário opcional.
- **Data:** `DD/MM/AAAA` ou `DD/MM`. Sem ano, vale o ano atual, a não ser que dia e mês já tenham passado neste ano: nesse caso, vale o ano seguinte. Hoje conta como "não passou". O ano é escolhido antes de validar a data, então `29/02` digitado em 2026 vira 29/02/2027, que não existe.
- **Horário:** `HH:MM`, de `00:00` a `23:59`. Sem horário, o prazo vale até 23:59.
- **Id:** cada entrega recebe um número inteiro crescente (`#1`, `#2`…), que nunca muda e nunca é reaproveitado.
- **Confirmação:** mostra o id, a matéria, o título e o prazo. Acrescenta um aviso quando o prazo já passou ou quando a entrega fica fora da janela de 7 dias.
- **Duplicata:** é uma entrega **pendente** com a mesma matéria, o mesmo título e o mesmo prazo, ignorando maiúsculas e minúsculas, acentos e espaços nas pontas: "Calculo II" e "Cálculo II" são a mesma matéria. Duplicatas são recusadas. Mesma matéria e mesmo título com prazo diferente contam como entrega nova, e a antiga continua pendente. Para registrar um adiamento, a estudante conclui a entrega antiga (H3) e registra a nova.
- **Erro:** quando a entrada é inválida, nada é guardado.

| # | Dado | Quando | Então |
|---|------|--------|-------|
| CA1 | nenhuma entrega | registro Cálculo II, Lista 3, 12/12/2026 | a entrega fica guardada e aparece em Próximos 7 dias |
| CA12 | — | registro com data 30/02/2026 ou "amanhã" | mensagem "Data inválida", nada é guardado |
| CA13 | — | registro com matéria ou título em branco (ou só espaços) | mensagem que nomeia o campo, nada é guardado |
| CA15 | nenhuma entrega | registro Cálculo II, Lista 3, 12/12/2026, 23:59 | a confirmação mostra "#1 [Cálculo II] Lista 3, 12/12 às 23:59" |
| CA16 | — | registro Cálculo II, Prova 2, 20/12/2026 | a entrega é guardada e a confirmação avisa "Vence daqui a 12 dias; aparecerá na visão a partir de 13/12." |
| CA17 | — | registro Física I, Relatório 1, 01/12/2026 | a entrega é guardada, a confirmação avisa "Atenção: este prazo já passou" e ela aparece em Atrasadas |
| CA18 | — | registro com data "12/12" (sem ano) | a entrega é guardada com prazo 12/12/2026 |
| CA19 | agora = 30/12/2026 | registro com data "03/01" (sem ano) | a entrega é guardada com prazo 03/01/2027 e aparece em Próximos 7 dias |
| CA20 | — | registro com data "01/12" (sem ano) | a entrega é guardada com prazo 01/12/**2027**, sem aviso de prazo passado e com o aviso de fora da janela |
| CA21 | — | registro com data "08/12" (sem ano) e horário 09:00 | a entrega é guardada com prazo 08/12/2026 09:00, a confirmação avisa "Atenção: este prazo já passou" e ela aparece em Atrasadas |
| CA22 | — | registro com data "29/02" (sem ano) | mensagem "Data inválida" (29/02/2027 não existe), nada é guardado |
| CA23 | — | registro com horário "24:00" ou "18h" | mensagem "Horário inválido", nada é guardado |
| CA24 | #3 [Cálculo II] Lista 3, 12/12 sem horário, pendente | registro "cálculo ii ", "Lista 3", 12/12/2026, 23:59 | mensagem "Essa entrega já está registrada (#3)", nada é guardado |
| CA25 | #3 [Cálculo II] Lista 3, 12/12, pendente | registro Cálculo II, Lista 3, 15/12/2026 | a entrega é guardada como #4, e a #3 continua pendente até ser concluída |
| CA36 | #3 [Cálculo II] Lista 3, 12/12, pendente | registro Calculo II, Lista 3, 12/12/2026 | mensagem "Essa entrega já está registrada (#3)", nada é guardado (acentos são ignorados) |
| CA34 | o arquivo JSON ainda não existe | a estudante registra uma entrega | o arquivo é criado com a entrega #1 (variação do CA1) |

### H2. Ver o que está pendente

> Como estudante, quero abrir uma visão única com o que está atrasado, o que vence hoje e o que vence nos próximos 7 dias, para saber o que entregar agora.

**Regras**

- **Atrasada:** o prazo já passou.
- **Hoje:** o prazo é hoje e ainda não passou.
- **Próximos 7 dias:** o prazo vai de amanhã até hoje + 7 dias, inclusive.
- **Fora da visão:** entregas depois de hoje + 7 dias e entregas concluídas.
- **Ordem dos grupos:** Atrasadas, Hoje, Próximos 7 dias.
- **Ordem dentro do grupo:** pelo prazo. No mesmo instante, por matéria em ordem alfabética.
- **Resumo:** conta só as atrasadas e as de hoje, por exemplo "2 atrasadas, 1 para hoje". A contagem zerada também aparece ("1 atrasada, 0 para hoje"). O singular é usado só para 1.
- **Exibição de cada entrega:** `#id [Matéria] Título`, data em `DD/MM` e horário em `HH:MM`. O tempo relativo depende do grupo:
  - **Atrasadas** sempre usa "venceu há…". Se o prazo foi num dia anterior, conta dias de calendário ("venceu há 3 dias"). Se foi hoje, conta horas completas ("venceu há 1 hora") ou, abaixo de 1 hora, minutos ("venceu há 20 minutos").
  - **Hoje** mostra o horário-limite ("até 18:00").
  - **Próximos 7 dias** conta dias de calendário ("em 4 dias").

| # | Dado | Quando | Então |
|---|------|--------|-------|
| CA2 | entrega em 07/12, sem horário | a estudante abre a visão | aparece em Atrasadas, com "venceu há 1 dia" |
| CA3 | entrega em 08/12, sem horário | a estudante abre a visão | aparece em Hoje (vale até 23:59) |
| CA4 | entrega em 08/12 às 09:00 | a estudante abre a visão | aparece em Atrasadas, com "venceu há 1 hora" |
| CA5 | entrega em 08/12 às 18:00 | a estudante abre a visão | aparece em Hoje, com "até 18:00" |
| CA6 | entregas em 09/12 e em 15/12 | a estudante abre a visão | as duas aparecem em Próximos 7 dias (limites inclusivos) |
| CA7 | entrega em 16/12 | a estudante abre a visão | não aparece em nenhum grupo |
| CA8 | entregas em 12/12, 09/12 e 10/12 | a estudante abre a visão | a ordem é 09/12, 10/12, 12/12 |
| CA9 | agora = 30/12/2026, entrega em 03/01/2027 | a estudante abre a visão | aparece em Próximos 7 dias (virada de mês e de ano) |
| CA10 | agora = 26/02/2026, entrega em 01/03/2026 | a estudante abre a visão | aparece em Próximos 7 dias (fevereiro sem dia 29) |
| CA11 | 2 atrasadas, 1 hoje e 3 nos próximos dias | a estudante abre a visão | o resumo diz "2 atrasadas, 1 para hoje" |
| CA14 | nenhuma entrega no período (ou nenhuma registrada, ou o arquivo ainda não existe) | a estudante abre a visão | mensagem "Nenhuma entrega pendente nos próximos 7 dias.", sem erro |
| CA26 | entregas #1 e #2 pendentes no período | a estudante abre a visão | cada uma aparece com seu id, por exemplo "#2 [Cálculo II] Lista 3" |
| CA27 | #1 atrasada e concluída, #2 atrasada e pendente | a estudante abre a visão | só a #2 aparece, e o resumo diz "1 atrasada, 0 para hoje" |
| CA28 | duas entregas em 12/12 às 23:59, de Física I e de Cálculo II | a estudante abre a visão | Cálculo II aparece antes de Física I |
| CA37 | entrega em 08/12 às 09:40 | a estudante abre a visão | aparece em Atrasadas, com "venceu há 20 minutos" |

### H3. Concluir uma entrega

> Como estudante, quero marcar uma entrega como concluída pelo número dela, para que ela saia da visão e o resumo mostre só o que falta.

**Regras**

- A estudante conclui informando o id que aparece na visão.
- Concluir **não apaga**: a entrega continua no arquivo com `done: true` e sai de todos os grupos e do resumo.
- Concluir um id que não existe, ou uma entrega já concluída, mostra uma mensagem e não altera nada.

| # | Dado | Quando | Então |
|---|------|--------|-------|
| CA29 | #3 [Cálculo II] Lista 3, pendente | a estudante conclui a #3 | mensagem "Entrega #3 concluída: [Cálculo II] Lista 3"; ela some da visão e continua no arquivo com `done: true` |
| CA30 | entregas #1 a #3 | a estudante conclui a #9 | mensagem "Entrega #9 não encontrada", nada é alterado |
| CA31 | #3 já concluída | a estudante conclui a #3 de novo | mensagem "Entrega #3 já está concluída", nada é alterado |
| CA32 | entregas #1, #2 e #3, com a #2 concluída | a estudante registra uma nova entrega | a nova recebe #4, e a #1 e a #3 mantêm seus números |
| CA33 | #3 [Cálculo II] Lista 3, 12/12, concluída | a estudante registra Cálculo II, Lista 3, 12/12/2026 | a entrega é guardada como #4 (duplicata só conta entre pendentes) |

### H4. Usar sem ajuda

> Como colega que baixou o projeto, quero rodar a aplicação e entender qualquer erro sem precisar perguntar à dupla.

| # | Dado | Quando | Então |
|---|------|--------|-------|
| CA35 | o arquivo JSON existe mas está corrompido (não é JSON válido) | a estudante abre a visão ou registra uma entrega | mensagem que diz que o arquivo de entregas não pôde ser lido e informa o caminho dele; o arquivo não é sobrescrito, e não aparece stack trace |
| CA38 | — | a estudante digita um comando que não existe ou esquece um argumento obrigatório | mensagem em português que diz o que faltou e aponta o README; sem "usage:" nem "error:" |

### H5. Demonstrar e diagnosticar

> Como dupla, quero rodar a aplicação com um "agora" fixo e um arquivo de roteiro, para que a demonstração (O1) dê sempre o mesmo resultado. Como quem desenvolve, quero ver o erro técnico quando precisar investigar.

**Regras**

- `--agora "DD/MM/AAAA HH:MM"` substitui o relógio do sistema em qualquer comando.
- `--arquivo CAMINHO` usa outro arquivo de entregas no lugar do padrão.
- `--debug` mostra o stack trace junto com a mensagem. Sem essa opção, o stack trace nunca aparece.
- As três opções ficam numa seção "Para a demonstração e para quem desenvolve" do README.

| # | Dado | Quando | Então |
|---|------|--------|-------|
| CA39 | arquivo de roteiro com uma entrega em 08/12/2026 às 09:00 | a visão é aberta com `--agora "08/12/2026 10:00" --arquivo roteiro.json`, em qualquer data real | a entrega aparece em Atrasadas, com "venceu há 1 hora" |
| CA40 | o arquivo padrão tem as entregas #1 e #2 | uma entrega é registrada com `--arquivo demo.json` | a entrega é guardada em `demo.json`, e o arquivo padrão não muda |
| CA41 | — | um comando é rodado com `--agora "30/02/2026 10:00"` | mensagem que nomeia a opção `--agora` e diz que a data é inválida; nada é alterado |
| CA42 | o arquivo de entregas está corrompido | a visão é aberta com `--debug` | aparece a mensagem do CA35 e, depois dela, o stack trace |

## Perguntas em aberto

1. **Telas:** a interface é a linha de comando (decidida no `docs/design.md`). Falta decidir como mostrar o desenho dela: telas no Claude Design ou um desenho em ASCII da saída do terminal.

## Fora do escopo

- Apagar uma entrega, editar uma entrega (adiamento = concluir a antiga e registrar de novo) ou desfazer uma conclusão.
- Janela configurável e grupo "Mais tarde" para entregas depois de 7 dias.
- Importar prazos do SIGAA, do Moodle ou do Classroom.
- Notificações, lembretes ou e-mail.
- Vários usuários, login ou sincronização entre aparelhos.
- Prioridade, peso da nota ou tags.
- Preencher o tipo e o link (URL) da entrega. O modelo guarda esses campos, sempre vazios, para ser compatível com o ufba.app.
