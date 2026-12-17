# Especificação de Funcionalidade: Usar o Organizador pelo Terminal

**ID:** SPEC-002
**Status:** Aprovado para Planejamento (17/12/2026)
**Domínio:** Organizador de Prazos da Faculdade (ver, concluir e registrar pela linha de comando)
**Origem:** histórias **H1, H3, H4 e H5** e os critérios de exibição da **H2** (CA14 e CA26) de `docs/prd.md`. Os critérios mantêm a numeração do PRD.
**Depende de:** SPEC-001 (`docs/spec.md`), que já define os grupos, a ordem, o resumo e o tempo relativo. Esta spec não muda nenhuma regra da SPEC-001.
**Textos de referência:** `docs/prototipo/exemplos.md`. Quando um critério cita uma mensagem, o texto é o do protótipo.
**Princípios:** `docs/constituicao.md`

## 1. Por quê

A SPEC-001 calcula a visão de prazos, mas a estudante ainda não tem como usá-la: não há onde digitar um comando, nem onde guardar as entregas. Sem isso, a visão confiável que a SPEC-001 descreve fica presa nos testes.

Esta funcionalidade entrega a aplicação de ponta a ponta: a estudante **vê** a visão no terminal, **conclui** o que já entregou e **registra** o que chegou de novo. Ela também precisa funcionar na demonstração da Aula 10, sempre com o mesmo resultado, qualquer que seja o dia real.

Se a aplicação perder uma entrega, mostrar um erro técnico em inglês ou estragar o arquivo, a estudante volta para as anotações soltas. Por isso, as regras de erro e de arquivo são tão importantes quanto as de exibição.

## 2. Jornada da Estudante (roteiro da demonstração)

1. A estudante abre a visão com o "agora" fixo em 08/12/2026 às 10:00 e um arquivo de roteiro. O topo diz **"2 atrasadas, 1 para hoje"**, e os três grupos aparecem com o número de cada entrega.
2. Ela entrega a Lista 3 de Cálculo II pelo Moodle e conclui a entrega pelo número que aparece na visão.
3. Ela abre a visão de novo. A lista sumiu, e o resumo diz **"1 atrasada, 1 para hoje"**.
4. No grupo de WhatsApp, chega o aviso de uma prova em 20/12. Ela registra a entrega, e a confirmação avisa que ela vence daqui a 12 dias e que vai aparecer na visão a partir de 13/12.
5. Ela tenta registrar uma entrega com a data "30/02/2026". A aplicação explica que a data é inválida e mostra o formato certo. Nada é guardado, e nenhum erro técnico aparece.

## 3. Etapas

A funcionalidade é entregue em três etapas, nesta ordem. **Cada etapa termina com a aplicação funcionando e demonstrável.** Se o prazo apertar, a etapa seguinte fica para depois sem quebrar a anterior.

| Etapa | O que a estudante consegue fazer | Critérios |
| :--- | :--- | :--- |
| **A. Ver** | Abrir a visão no terminal, com ou sem "agora" fixo e arquivo de roteiro | CA14, CA26, CA-A1 a CA-A3, CA35, CA38 (parte), CA39, CA41, CA42 |
| **B. Concluir** | Marcar uma entrega como concluída pelo número | CA29, CA30, CA31 |
| **C. Registrar** | Registrar uma entrega nova, com confirmação e avisos | CA1, CA12, CA13, CA15 a CA25, CA32 a CA34, CA36, CA38 (resto), CA40 |
| **D. Modo interativo** | Abrir uma tela de abertura e usar ver, concluir e registrar num prompt, sem repetir as opções | CA-I1 a CA-I6 |

A Etapa D foi acrescentada pela dupla em 17/12/2026, depois das etapas A a C prontas, para a demonstração: a apresentação começa na tela de abertura e segue no prompt.

## 4. Regras que Valem para Todas as Etapas

**Comandos que a estudante digita** (o protótipo, seções 1, 5 e 7, traz exemplos):

| Comando | O que faz |
| :--- | :--- |
| `python -m prazos` | mostra a visão (comando padrão) |
| `python -m prazos concluir N` | conclui a entrega de número N |
| `python -m prazos registrar MATÉRIA TÍTULO DATA [--hora HH:MM]` | registra uma entrega |
| `python -m prazos interativo` | abre a tela de abertura e o prompt do modo interativo (Etapa D) |

**Opções que valem em qualquer comando (H5):**

- `--agora "DD/MM/AAAA HH:MM"`: usa esse momento, no horário da Bahia, no lugar do relógio do computador.
- `--arquivo CAMINHO`: usa esse arquivo de entregas no lugar do arquivo padrão da pasta do projeto.
- `--debug`: depois da mensagem de erro, mostra também o erro técnico completo. Sem essa opção, o erro técnico nunca aparece.

**Como cada entrega aparece:** `#id [Matéria] Título, DD/MM às HH:MM, tempo relativo`. No grupo Hoje, a data e o horário são trocados por "até HH:MM". Uma entrega sem horário aparece com 23:59. Na visão, a data é **sempre** `DD/MM`, sem ano, mesmo quando a entrega é de outro ano (PRD, H2). O tempo relativo já diz a distância.

**Sem `--agora`:** a aplicação usa o relógio do computador, convertido para o horário da Bahia (SPEC-001, regra 5), qualquer que seja o fuso configurado no computador.

**Como a visão aparece:** primeiro o resumo, depois uma linha em branco e os grupos na ordem ATRASADAS, HOJE e PRÓXIMOS 7 DIAS, com os títulos em maiúsculas e uma linha em branco entre eles. Cada entrega vem numa linha, com dois espaços no início. **Um grupo vazio não aparece.**

**Arquivo de entregas:**

- Se o arquivo ainda não existe, a aplicação se comporta como se não houvesse nenhuma entrega. Ela só cria o arquivo ao registrar.
- Se o arquivo não puder ser lido (não é um arquivo de entregas válido), a aplicação avisa e **não o altera**, nem na visão, nem ao concluir, nem ao registrar.
- Uma gravação interrompida nunca deixa o arquivo pela metade: ou fica a versão anterior inteira, ou a nova inteira.

**Resultado de cada comando (código de saída):** 0 quando deu certo, 1 para erro de entrada ou de arquivo, 2 para erro de uso do comando. As mensagens de erro saem na saída de erros.

## 5. Critérios de Aceite

Em todos os critérios, **agora = 08/12/2026 às 10:00** (horário da Bahia), salvo quando indicado.

### Etapa A. Ver

* **CA26:** **Dado** as entregas do protótipo, seção 1 (#5 Física I em 05/12, #7 APA hoje às 18:00, #3 Cálculo II em 12/12), **Quando** a estudante abre a visão, **Então** a saída é exatamente a da seção 1 do protótipo, com o resumo "1 atrasada, 1 para hoje", os três grupos e o número de cada entrega.
* **CA14:** **Dado** nenhuma entrega pendente na janela, ou nenhuma entrega registrada, ou o arquivo ainda não existe, **Quando** a estudante abre a visão, **Então** aparece só "Nenhuma entrega pendente nos próximos 7 dias.", sem erro (código 0).
* **CA-A1 (grupos vazios):** **Dado** só entregas atrasadas, **Quando** a estudante abre a visão, **Então** aparecem o resumo e o grupo ATRASADAS, sem os títulos HOJE e PRÓXIMOS 7 DIAS (protótipo, seção 3).
* **CA-A2 (relógio do computador):** **Dado** que o relógio do computador marca 08/12/2026 às 13:00 em UTC, **Quando** a estudante abre a visão sem `--agora`, **Então** a visão é a mesma que com `--agora "08/12/2026 10:00"`.
* **CA-A3 (sem ano na visão):** **Dado** agora = 02/01/2027 às 10:00 e uma entrega pendente em 20/12/2026 às 23:59, **Quando** a estudante abre a visão, **Então** ela aparece em Atrasadas como "20/12 às 23:59, venceu há 13 dias", sem o ano.
* **CA39:** **Dado** um arquivo de roteiro com uma entrega em 08/12/2026 às 09:00, **Quando** a visão é aberta com `--agora "08/12/2026 10:00" --arquivo roteiro.json`, em qualquer data real, **Então** a entrega aparece em Atrasadas, com "venceu há 1 hora".
* **CA41:** **Dado** qualquer arquivo, **Quando** um comando é rodado com `--agora "30/02/2026 10:00"`, **Então** a mensagem é `Opção --agora: data inválida "30/02/2026 10:00". Use "DD/MM/AAAA HH:MM", por exemplo "08/12/2026 10:00".`, nada é alterado e o código é 2.
* **CA35:** **Dado** um arquivo de entregas corrompido, **Quando** a estudante abre a visão, **Então** aparece a mensagem do protótipo, seção 8, com o caminho do arquivo, o arquivo não é alterado, não aparece erro técnico e o código é 1.
* **CA42:** **Dado** um arquivo de entregas corrompido, **Quando** a visão é aberta com `--debug`, **Então** aparece a mensagem do CA35 e, depois dela, o erro técnico completo.
* **CA38 (parte A):** **Dado** qualquer arquivo, **Quando** a estudante digita um comando que não existe (`python -m prazos apagar 3`), **Então** a mensagem é `Comando desconhecido: "apagar". Os comandos são registrar e concluir. Exemplos no README.`, sem "usage:" nem "error:", e o código é 2.

### Etapa B. Concluir

* **CA29:** **Dado** a #3 [Cálculo II] Lista 3, pendente, **Quando** a estudante conclui a #3, **Então** a mensagem é "Entrega #3 concluída: [Cálculo II] Lista 3", a entrega some da visão e continua no arquivo, marcada como concluída.
* **CA30:** **Dado** as entregas #1 a #3, **Quando** a estudante conclui a #9, **Então** a mensagem é "Entrega #9 não encontrada. Veja os números na visão: python -m prazos", nada é alterado e o código é 1.
* **CA31:** **Dado** a #3 já concluída, **Quando** a estudante conclui a #3 de novo, **Então** a mensagem é "Entrega #3 já está concluída.", nada é alterado e o código é 1.
* **CA38 (parte B):** **Dado** qualquer arquivo, **Quando** a estudante digita `python -m prazos concluir` sem o número, **Então** a mensagem é "Faltou informar o número da entrega. Exemplos no README.", e o código é 2.
* **CA35 (parte B):** **Dado** um arquivo corrompido, **Quando** a estudante conclui uma entrega, **Então** aparece a mensagem do CA35 e o arquivo não é alterado.

### Etapa C. Registrar

**Regras da H1 (PRD):** matéria e título são obrigatórios, e os espaços nas pontas são removidos. A data é `DD/MM/AAAA` ou `DD/MM`. Sem ano, vale o ano atual, a não ser que dia e mês já tenham passado neste ano; aí vale o ano seguinte (hoje conta como "não passou"). O ano é escolhido antes de validar a data. O horário é `HH:MM`, de 00:00 a 23:59; sem horário, vale até 23:59. O número de cada entrega é crescente, nunca muda e nunca é reaproveitado. Uma duplicata é uma entrega **pendente** com a mesma matéria, o mesmo título e o mesmo prazo, sem diferenciar maiúsculas, minúsculas, acentos e espaços nas pontas.

**Confirmação:** `Entrega registrada: #id [Matéria] Título, DD/MM às HH:MM`. O ano aparece na data (`DD/MM/AAAA`) só quando é diferente do ano do "agora". Avisos, numa segunda linha:
- prazo que já passou: "Atenção: este prazo já passou.";
- prazo depois da janela de 7 dias: "Vence daqui a N dias; aparecerá na visão a partir de DD/MM." (o dia em que ele entra na janela, com o ano quando for diferente do ano do "agora").

* **CA1:** **Dado** nenhuma entrega, **Quando** a estudante registra Cálculo II, Lista 3, 12/12/2026, **Então** a entrega fica guardada e aparece em Próximos 7 dias.
* **CA15:** **Dado** nenhuma entrega, **Quando** ela registra Cálculo II, Lista 3, 12/12/2026, `--hora 23:59`, **Então** a confirmação é "Entrega registrada: #1 [Cálculo II] Lista 3, 12/12 às 23:59".
* **CA34:** **Dado** que o arquivo ainda não existe, **Quando** ela registra uma entrega, **Então** o arquivo é criado com a entrega #1.
* **CA16:** **Dado** agora, **Quando** ela registra Cálculo II, Prova 2, 20/12/2026, **Então** a entrega é guardada e a confirmação avisa "Vence daqui a 12 dias; aparecerá na visão a partir de 13/12."
* **CA17:** **Dado** agora, **Quando** ela registra Física I, Relatório 1, 01/12/2026, **Então** a entrega é guardada, a confirmação avisa "Atenção: este prazo já passou." e ela aparece em Atrasadas.
* **CA18:** **Dado** agora, **Quando** ela registra com a data "12/12", **Então** o prazo guardado é 12/12/2026.
* **CA19:** **Dado** agora = 30/12/2026, **Quando** ela registra com a data "03/01", **Então** o prazo guardado é 03/01/2027, e a entrega aparece em Próximos 7 dias.
* **CA20:** **Dado** agora, **Quando** ela registra com a data "01/12", **Então** o prazo guardado é 01/12/2027, sem aviso de prazo passado e com o aviso de fora da janela.
* **CA21:** **Dado** agora, **Quando** ela registra com a data "08/12" e `--hora 09:00`, **Então** o prazo guardado é 08/12/2026 às 09:00, a confirmação avisa "Atenção: este prazo já passou." e ela aparece em Atrasadas.
* **CA12:** **Dado** agora, **Quando** ela registra com a data "30/02/2026" ou "amanhã", **Então** a mensagem é `Data inválida: "…". Use DD/MM/AAAA ou DD/MM, por exemplo 12/12/2026.`, nada é guardado e o código é 1.
* **CA22:** **Dado** agora, **Quando** ela registra com a data "29/02", **Então** a mensagem é `Data inválida: "29/02" seria 29/02/2027, que não existe. Use DD/MM/AAAA ou DD/MM.`, e nada é guardado.
* **CA23:** **Dado** agora, **Quando** ela registra com o horário "24:00" ou "18h", **Então** a mensagem é `Horário inválido: "…". Use HH:MM, de 00:00 a 23:59, por exemplo 18:00.`, e nada é guardado.
* **CA13:** **Dado** agora, **Quando** ela registra com a matéria ou o título em branco (ou só espaços), **Então** a mensagem é "A matéria não pode ficar em branco." ou "O título não pode ficar em branco.", e nada é guardado.
* **CA24:** **Dado** a #3 [Cálculo II] Lista 3, 12/12 sem horário, pendente, **Quando** ela registra "cálculo ii ", "Lista 3", 12/12/2026, `--hora 23:59`, **Então** a mensagem é "Essa entrega já está registrada (#3).", e nada é guardado.
* **CA36:** **Dado** a #3 [Cálculo II] Lista 3, 12/12, pendente, **Quando** ela registra "Calculo II", "Lista 3", 12/12/2026, **Então** a mensagem é "Essa entrega já está registrada (#3).", e nada é guardado (acentos são ignorados).
* **CA25:** **Dado** a #3 [Cálculo II] Lista 3, 12/12, pendente, **Quando** ela registra Cálculo II, Lista 3, 15/12/2026, **Então** a entrega é guardada como #4, e a #3 continua pendente.
* **CA32:** **Dado** as entregas #1, #2 e #3, com a #2 concluída, **Quando** ela registra uma nova entrega, **Então** a nova recebe #4, e a #1 e a #3 mantêm seus números.
* **CA33:** **Dado** a #3 [Cálculo II] Lista 3, 12/12, concluída, **Quando** ela registra Cálculo II, Lista 3, 12/12/2026, **Então** a entrega é guardada como #4 (a duplicata só conta entre pendentes).
* **CA40:** **Dado** que o arquivo padrão tem as entregas #1 e #2, **Quando** uma entrega é registrada com `--arquivo demo.json`, **Então** ela é guardada em `demo.json`, e o arquivo padrão não muda.
* **CA38 (parte C):** **Dado** qualquer arquivo, **Quando** ela registra sem a data (`registrar "Cálculo II" "Lista 3"`), **Então** a mensagem é "Faltou informar a data. Exemplos no README.", e o código é 2.
* **CA35 (parte C):** **Dado** um arquivo corrompido, **Quando** ela registra uma entrega, **Então** aparece a mensagem do CA35 e o arquivo não é sobrescrito.

### Etapa D. Modo interativo

**Regras:**
- `interativo` mostra a tela de abertura (o letreiro PRAZOS, o nome da aplicação, a pergunta "O que eu preciso entregar agora?", os três grupos e os comandos do modo) e depois o prompt `prazos> `.
- No prompt, os comandos são `ver`, `concluir N`, `registrar MATÉRIA TÍTULO DATA [--hora HH:MM]` e `sair`. Cada um se comporta exatamente como o comando de mesmo nome fora do prompt: a mesma saída, as mesmas mensagens e a mesma gravação. `ver` mostra a visão.
- As opções `--agora`, `--arquivo` e `--debug` digitadas ao abrir o modo valem para todos os comandos do prompt.
- Depois de cada comando, uma linha em branco separa a saída do próximo prompt.
- Um erro mostra a mensagem, e o prompt continua. Uma linha vazia não faz nada.
- `sair`, o fim da entrada (Ctrl+Z e Enter no Windows, Ctrl+D no macOS e no Linux) ou Ctrl+C encerram o modo, sem erro técnico, com código 0.
- O `interativo` é um modo para a demonstração, como o `--agora`. Por isso, a mensagem do CA38 (parte A) continua citando só registrar e concluir.

* **CA-I1:** **Dado** qualquer arquivo, **Quando** a estudante abre o modo interativo, **Então** aparece a tela de abertura e, depois dela, o prompt `prazos> `.
* **CA-I2:** **Dado** uma cópia do arquivo de roteiro e `--agora "08/12/2026 10:00"`, **Quando** ela digita no prompt os passos 1 a 5 da jornada (`ver`, `concluir 1`, `ver`, `registrar "Cálculo II" "Prova 2" 20/12` e `registrar "Física I" "Lista 5" 30/02/2026`), **Então** cada passo mostra o mesmo que o comando avulso, e o arquivo termina com a #1 concluída e a #7 registrada.
* **CA-I3:** **Dado** as entregas #1 a #3, **Quando** ela digita `concluir 9` e depois `concluir 3`, **Então** aparece a mensagem do CA30, o prompt continua, e a #3 é concluída.
* **CA-I4:** **Dado** qualquer arquivo, **Quando** ela digita `apagar 3` no prompt, **Então** a mensagem é `Comando desconhecido: "apagar". No modo interativo, os comandos são ver, concluir, registrar e sair.`, e o prompt continua.
* **CA-I5:** **Dado** o modo aberto, **Quando** ela digita `sair`, ou a entrada termina, ou ela aperta Ctrl+C, **Então** o modo encerra com código 0, sem erro técnico.
* **CA-I6:** **Dado** o modo aberto, **Quando** ela digita `registrar "Cálculo II Lista 3 12/12` (aspas sem fechar), **Então** a mensagem é "Não entendi o comando: faltou fechar as aspas.", nada é guardado, e o prompt continua.

## 6. Fora do Escopo

* Tudo o que o PRD já deixa de fora: apagar, editar ou desfazer uma conclusão, janela configurável, importar de outros sistemas, notificações, vários usuários, prioridade, tipo e link da entrega.
* **Texto exato da ajuda (`--help`).** Ela existe e descreve as opções em português, mas os cabeçalhos do Python ficam em inglês (limitação registrada no `docs/design.md`). Não há teste do texto completo.
* **O teste de uso com outra dupla** (protótipo, seção 11). É uma atividade do processo, não um comportamento da aplicação.

## 7. Perguntas em Aberto

Nenhuma. As perguntas do rascunho foram fechadas pela dupla em 17/12/2026:

1. ~~**Ano na visão.**~~ Resolvida: sempre `DD/MM`, sem ano, como já dizia a regra de exibição da H2 do PRD. O ano só aparece na confirmação do registro. Critério CA-A3.
2. ~~**Visão sem `--agora`.**~~ Resolvida: o caminho do relógio do computador tem teste automático, com um relógio simulado. Critério CA-A2.
3. ~~**Grupos vazios.**~~ Resolvida: a regra do protótipo (seção 3) vira o critério CA-A1.
