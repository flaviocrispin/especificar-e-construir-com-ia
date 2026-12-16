# Especificação de Funcionalidade: Visão de Prazos por Urgência

**ID:** SPEC-001
**Status:** Aprovado para Planejamento
**Domínio:** Organizador de Prazos da Faculdade (agrupamento e ordenação das entregas)
**Origem:** recorte da história **H2** de `docs/prd.md`. Os critérios mantêm a numeração do PRD (CA2 a CA11, CA27, CA28 e CA37) para facilitar a rastreabilidade.
**Princípios:** `docs/constituicao.md`

## 1. Por quê

Na faculdade, os prazos ficam espalhados entre SIGAA, Moodle, Classroom, grupos de WhatsApp e avisos em sala. Para saber o que precisa entregar, a estudante tem que abrir cada lugar, juntar tudo de cabeça e descobrir sozinha o que é mais urgente. É nesse caminho que uma entrega se perde: não porque ela esqueceu, mas porque ninguém olha tudo junto.

Esta funcionalidade resolve esse problema central: **uma visão única, organizada por urgência**, que responde em poucos segundos a pergunta "o que eu preciso entregar agora?". Ela separa o que já venceu, o que vence hoje e o que vem nos próximos 7 dias, põe o mais urgente primeiro e resume a situação numa linha.

Se a visão errar (esconder uma atrasada, mostrar uma entrega já feita ou ordenar mal), a estudante deixa de confiar nela e volta a consultar tudo à mão. Por isso as regras abaixo são precisas nos limites: o minuto do prazo, a virada do dia e a janela de 7 dias.

## 2. Jornada da Estudante

1. Terça, 08/12, às 10:00, antes da primeira aula, a estudante abre a visão de prazos.
2. Logo no topo, o resumo diz **"2 atrasadas, 1 para hoje"**. Ela já sabe que o dia começa com pendências.
3. Em **Atrasadas**, vê a Lista 3 de Cálculo II, que "venceu há 1 dia", e o relatório de Física I, que "venceu há 1 hora".
4. Em **Hoje**, vê o resumo de Português, "até 18:00".
5. Em **Próximos 7 dias**, vê o seminário de Algoritmos, "em 4 dias", e sabe que ainda tem folga.
6. Ela resolve primeiro a lista atrasada, envia pelo Moodle e a marca como concluída.
7. Ao abrir a visão de novo, a lista sumiu e o resumo agora diz **"1 atrasada, 1 para hoje"**.

## 3. Regras de Negócio e Grupos de Urgência

Todos os prazos e o "agora" são contados no horário da Bahia (UTC−3). Uma entrega sem horário vale até as 23:59 do dia informado.

Só entram na visão as entregas que a estudante **ainda não marcou como concluídas**. Cada entrega cai em **um único** grupo.

| Grupo | Quando a entrega entra |
| :--- | :--- |
| **Atrasadas** | o prazo já passou (não há limite: continua atrasada até ser concluída) |
| **Hoje** | o prazo é hoje e ainda não passou (prazo exatamente no minuto de agora conta como Hoje) |
| **Próximos 7 dias** | o prazo é de amanhã até daqui a 7 dias, contando o 7º dia |
| **Fora da visão** | o prazo é depois de daqui a 7 dias, ou a entrega já foi concluída |

**Ordem dentro do grupo:** do prazo mais próximo para o mais distante. Com o mesmo prazo, por matéria em ordem alfabética, sem diferenciar maiúsculas, minúsculas e acentos ("álgebra" vem antes de "Cálculo II").

**Resumo:** conta só as atrasadas e as de hoje, no formato "N atrasada(s), M para hoje". A contagem zerada também aparece ("1 atrasada, 0 para hoje"). O singular vale só para 1 ("1 atrasada"); "para hoje" não varia. Sem nenhuma entrega pendente, os três grupos ficam vazios e o resumo diz "0 atrasadas, 0 para hoje".

**Tempo relativo** (depende do grupo):

| Grupo | Texto | Exemplo |
| :--- | :--- | :--- |
| Atrasadas, prazo num dia anterior | dias de calendário | "venceu há 3 dias", "venceu há 1 dia" |
| Atrasadas, prazo hoje, 1 hora ou mais | horas completas | "venceu há 1 hora" |
| Atrasadas, prazo hoje, menos de 1 hora | minutos | "venceu há 20 minutos" |
| Hoje | horário-limite | "até 18:00" |
| Próximos 7 dias | dias de calendário | "em 4 dias", "em 1 dia" |

## 4. Histórias de Usuário e Critérios de Aceite

Em todos os critérios, **agora = 08/12/2026 às 10:00** (horário da Bahia), salvo quando indicado. Todas as entregas citadas estão pendentes, salvo quando indicado.

### US-01. Ver o que está atrasado (grupo Atrasadas)

**Como** estudante,
**Quero** ver as entregas cujo prazo já passou,
**Para** saber o que perdi e ainda preciso resolver.

* **CA2:** **Dado** uma entrega em 07/12 sem horário, **Quando** a estudante abre a visão, **Então** ela aparece em Atrasadas, com "venceu há 1 dia".
* **CA4:** **Dado** uma entrega em 08/12 às 09:00, **Quando** a estudante abre a visão, **Então** ela aparece em Atrasadas, com "venceu há 1 hora".
* **CA37:** **Dado** uma entrega em 08/12 às 09:40, **Quando** a estudante abre a visão, **Então** ela aparece em Atrasadas, com "venceu há 20 minutos".
* **CA27:** **Dado** a #1 atrasada e **concluída** e a #2 atrasada e pendente, **Quando** a estudante abre a visão, **Então** só a #2 aparece e o resumo diz "1 atrasada, 0 para hoje".

### US-02. Ver o que vence hoje (grupo Hoje)

**Como** estudante,
**Quero** ver as entregas que vencem hoje e ainda dão tempo,
**Para** priorizar o dia.

* **CA3:** **Dado** uma entrega em 08/12 sem horário, **Quando** a estudante abre a visão, **Então** ela aparece em Hoje (vale até 23:59).
* **CA5:** **Dado** uma entrega em 08/12 às 18:00, **Quando** a estudante abre a visão, **Então** ela aparece em Hoje, com "até 18:00".

### US-03. Ver o que vem pela frente (grupo Próximos 7 dias)

**Como** estudante,
**Quero** ver o que vence de amanhã até daqui a 7 dias,
**Para** me planejar com antecedência.

* **CA6:** **Dado** entregas em 09/12 e em 15/12, **Quando** a estudante abre a visão, **Então** as duas aparecem em Próximos 7 dias (limites inclusivos), com "em 1 dia" e "em 7 dias".
* **CA7:** **Dado** uma entrega em 16/12, **Quando** a estudante abre a visão, **Então** ela não aparece em nenhum grupo.
* **CA9:** **Dado** agora = 30/12/2026 e uma entrega em 03/01/2027, **Quando** a estudante abre a visão, **Então** ela aparece em Próximos 7 dias (virada de mês e de ano).
* **CA10:** **Dado** agora = 26/02/2026 e uma entrega em 01/03/2026, **Quando** a estudante abre a visão, **Então** ela aparece em Próximos 7 dias (fevereiro sem dia 29).

### US-04. Ordem e resumo

**Como** estudante,
**Quero** ver as entregas mais urgentes primeiro e um resumo de uma linha,
**Para** entender a situação num relance.

* **CA8:** **Dado** entregas em 12/12, 09/12 e 10/12, **Quando** a estudante abre a visão, **Então** a ordem em Próximos 7 dias é 09/12, 10/12, 12/12.
* **CA28:** **Dado** duas entregas em 12/12 às 23:59, uma de Física I e outra de Cálculo II, **Quando** a estudante abre a visão, **Então** Cálculo II aparece antes de Física I.
* **CA11:** **Dado** 2 atrasadas, 1 para hoje e 3 nos próximos dias, **Quando** a estudante abre a visão, **Então** o resumo diz "2 atrasadas, 1 para hoje".

## 5. Regras que Sempre Valem

1. **Uma entrega, um grupo:** nenhuma entrega aparece em dois grupos, e nenhuma entrega pendente dentro da janela de 7 dias fica de fora.
2. **Entrega concluída nunca aparece** em grupo nenhum nem entra no resumo.
3. **Abrir a visão não muda nada:** ver os prazos não altera nenhuma entrega da estudante.
4. **Mesmo momento, mesma visão:** com as mesmas entregas e o mesmo "agora", a visão é sempre igual.
5. **Horário da Bahia:** "hoje" é o dia no horário da Bahia, mesmo que o "agora" chegue em outro fuso. 13:00 em UTC e 10:00 na Bahia são o mesmo momento e dão a mesma visão.
6. **Texto coerente com o grupo:** em Atrasadas, o tempo relativo sempre começa com "venceu há"; em Hoje, com "até"; em Próximos 7 dias, com "em".

## 6. Fora do Escopo

* **Não** registrar nem concluir entregas (H1 e H3 do PRD; próximas funcionalidades).
* **Não** definir a apresentação final da visão: títulos dos grupos, como cada entrega é mostrada (número, matéria e título) e a mensagem para quando não há nada pendente (funcionalidade seguinte).
* **Não** guardar nem buscar as entregas, e **não** definir como a estudante pede a visão nem como escolhe outro "agora" ou outra lista.
* **Não** interpretar a data digitada pela estudante nem decidir o ano quando ela não o informa (funcionalidade de registro).

## 7. Perguntas em Aberto

1. **Atrasada há menos de 1 minuto** (prazo 09:59:30, agora 10:00:00): o texto seria "venceu há 0 minutos"? O PRD não define. Sugestão: "venceu há menos de 1 minuto". Este caso **não** é coberto pelos testes até a dupla decidir.
2. **Pluralização de dias, horas e minutos:** a spec assume singular para 1 ("1 dia", "1 hora", "1 minuto") e plural nos demais, como nos exemplos do PRD (CA2, CA4).
