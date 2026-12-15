# Especificação de Funcionalidade: Visão de Prazos por Urgência

**ID:** SPEC-001
**Status:** Aprovado para Planejamento
**Domínio:** Organizador de Prazos da Faculdade (agrupamento e ordenação das entregas)
**Origem:** recorte da história **H2** de `docs/prd.md`. Os critérios mantêm a numeração do PRD (CA2 a CA11, CA27, CA28 e CA37) para facilitar a rastreabilidade.

## 1. Visão Geral e Objetivo

Dada uma lista de entregas e o momento atual ("agora"), a lógica do projeto deve separar as entregas pendentes em três grupos de urgência (**Atrasadas**, **Hoje** e **Próximos 7 dias**), ordená-las dentro de cada grupo, produzir o texto de resumo e descrever o tempo relativo de cada entrega ("venceu há 3 dias", "até 18:00", "em 4 dias").

Este é o coração do produto: a estudante vê **o que precisa entregar agora** sem consultar SIGAA, Moodle, Classroom e WhatsApp separadamente.

Esta funcionalidade é **lógica pura**. Ela não lê o relógio, não lê arquivo e não imprime nada (ver `docs/design.md`).

## 2. Regras de Negócio e Grupos de Urgência

Em todos os cálculos, o "agora" e os prazos estão no horário da Bahia (UTC−3). O "agora" é sempre **recebido como parâmetro**. Entrega sem horário tem prazo às 23:59 do dia informado (isso já vem resolvido no campo `dueAt` da entrega).

Os grupos são exclusivos. Só entram entregas **pendentes** (`done == False`).

| Grupo | Condição sobre o prazo (`dueAt`) |
| :--- | :--- |
| **Atrasadas** | `dueAt` é anterior ao agora (sem limite inferior: continua atrasada até ser concluída) |
| **Hoje** | `dueAt` é no mesmo dia do agora e **não** é anterior ao agora (prazo igual ao agora conta como Hoje) |
| **Próximos 7 dias** | o dia de `dueAt` vai de amanhã até hoje + 7 dias, inclusive |
| **Fora da visão** | `dueAt` depois de hoje + 7 dias, ou entrega concluída |

**Ordem dentro do grupo:** pelo prazo (`dueAt`). Com o mesmo instante, por matéria em ordem alfabética, ignorando maiúsculas, minúsculas e acentos.

**Resumo:** conta só as atrasadas e as de hoje, no formato `"N atrasada(s), M para hoje"`. A contagem zerada também aparece (`"1 atrasada, 0 para hoje"`). O singular vale só para 1 (`"1 atrasada"`; "para hoje" não varia).

**Tempo relativo** (depende do grupo):

| Grupo | Texto | Exemplo |
| :--- | :--- | :--- |
| Atrasadas, prazo num dia anterior | dias de calendário | `venceu há 3 dias`, `venceu há 1 dia` |
| Atrasadas, prazo hoje, 1 hora ou mais | horas completas | `venceu há 1 hora` |
| Atrasadas, prazo hoje, menos de 1 hora | minutos | `venceu há 20 minutos` |
| Hoje | horário-limite | `até 18:00` |
| Próximos 7 dias | dias de calendário | `em 4 dias`, `em 1 dia` |

## 3. Histórias de Usuário e Critérios de Aceite

Em todos os critérios, **agora = 08/12/2026 às 10:00** (horário da Bahia), salvo quando indicado.

### US-01. Ver o que está atrasado (grupo Atrasadas)

**Como** estudante,
**Quero** ver as entregas cujo prazo já passou,
**Para** saber o que perdi e ainda preciso resolver.

* **CA2:** **Dado** uma entrega pendente em 07/12 sem horário, **Quando** a visão for calculada, **Então** ela aparece em Atrasadas, com o tempo relativo `venceu há 1 dia`.
* **CA4:** **Dado** uma entrega pendente em 08/12 às 09:00, **Quando** a visão for calculada, **Então** ela aparece em Atrasadas, com `venceu há 1 hora`.
* **CA37:** **Dado** uma entrega pendente em 08/12 às 09:40, **Quando** a visão for calculada, **Então** ela aparece em Atrasadas, com `venceu há 20 minutos`.
* **CA27:** **Dado** a #1 atrasada e **concluída** e a #2 atrasada e pendente, **Quando** a visão for calculada, **Então** só a #2 aparece e o resumo diz `1 atrasada, 0 para hoje`.

### US-02. Ver o que vence hoje (grupo Hoje)

**Como** estudante,
**Quero** ver as entregas que vencem hoje e ainda dão tempo,
**Para** priorizar o dia.

* **CA3:** **Dado** uma entrega pendente em 08/12 sem horário, **Quando** a visão for calculada, **Então** ela aparece em Hoje (vale até 23:59).
* **CA5:** **Dado** uma entrega pendente em 08/12 às 18:00, **Quando** a visão for calculada, **Então** ela aparece em Hoje, com `até 18:00`.

### US-03. Ver o que vem pela frente (grupo Próximos 7 dias)

**Como** estudante,
**Quero** ver o que vence de amanhã até daqui a 7 dias,
**Para** me planejar com antecedência.

* **CA6:** **Dado** entregas pendentes em 09/12 e em 15/12, **Quando** a visão for calculada, **Então** as duas aparecem em Próximos 7 dias (limites inclusivos), com `em 1 dia` e `em 7 dias`.
* **CA7:** **Dado** uma entrega pendente em 16/12, **Quando** a visão for calculada, **Então** ela não aparece em nenhum grupo.
* **CA9:** **Dado** agora = 30/12/2026 e uma entrega em 03/01/2027, **Quando** a visão for calculada, **Então** ela aparece em Próximos 7 dias (virada de mês e de ano).
* **CA10:** **Dado** agora = 26/02/2026 e uma entrega em 01/03/2026, **Quando** a visão for calculada, **Então** ela aparece em Próximos 7 dias (fevereiro sem dia 29).

### US-04. Ordem e resumo

**Como** estudante,
**Quero** ver as entregas mais urgentes primeiro e um resumo de uma linha,
**Para** entender a situação num relance.

* **CA8:** **Dado** entregas pendentes em 12/12, 09/12 e 10/12, **Quando** a visão for calculada, **Então** a ordem em Próximos 7 dias é 09/12, 10/12, 12/12.
* **CA28:** **Dado** duas entregas pendentes em 12/12 às 23:59, uma de Física I e outra de Cálculo II, **Quando** a visão for calculada, **Então** Cálculo II aparece antes de Física I.
* **CA11:** **Dado** 2 atrasadas, 1 para hoje e 3 nos próximos dias, **Quando** a visão for calculada, **Então** o resumo diz `2 atrasadas, 1 para hoje`.

## 4. Invariantes de Domínio

1. **Partição exclusiva:** cada entrega pendente cai em **no máximo um** grupo. Nenhuma entrega aparece em dois grupos, e nenhuma entrega pendente dentro da janela fica de fora.
2. **Entrega concluída nunca aparece** em grupo nenhum nem entra no resumo.
3. **Imutabilidade de entrada:** a função não altera a lista de entregas recebida, nem as entregas dentro dela. Os grupos são listas novas.
4. **Pureza e determinismo:** o mesmo par (lista, agora) sempre produz o mesmo resultado. A lógica não chama `datetime.now`, `print` nem `open`.
5. **Fuso:** "hoje" é a data **no horário da Bahia (UTC−3)**, mesmo que o "agora" chegue em outro fuso (por exemplo, UTC). 13:00 UTC e 10:00 da Bahia são o mesmo instante.
6. **Consistência entre o grupo e o tempo relativo:** o texto de uma entrega em Atrasadas sempre começa com `venceu há`, em Hoje com `até` e em Próximos 7 dias com `em`.

## 5. Pré-condições e Tratamento de Erros

* **Pré-condição:** o "agora" informado deve ser um `datetime` **com fuso horário**. Uma data/hora sem fuso é ambígua e não pode ser comparada com os prazos.
* **Erro de entrada inválida:** se o "agora" vier sem fuso, o cálculo é interrompido com `ValueError` e a mensagem `"agora precisa ter fuso horário"`. Nada é calculado.
* **Lista vazia não é erro:** a visão volta com os três grupos vazios e o resumo `0 atrasadas, 0 para hoje`.

## 6. Fora do Escopo (Restrições Negativas)

* **Não** registrar nem concluir entregas (H1 e H3 do PRD; próximas funcionalidades).
* **Não** formatar o texto final da visão: título dos grupos em maiúsculas, `#id [Matéria] Título`, mensagem "Nenhuma entrega pendente nos próximos 7 dias." (função `formatar`, funcionalidade seguinte).
* **Não** ler nem gravar o `prazos.json`, e **não** tratar linha de comando, `--agora`, `--arquivo` ou `--debug`.
* **Não** ler a data de texto do usuário (`DD/MM`, `HH:MM`) nem aplicar a regra do ano (`datas.ler_data`, na funcionalidade de registro).
* **Não** alterar o `docs/prd.md` nem o `docs/design.md` durante a implementação.

## 7. Perguntas em Aberto

1. **Atrasada há menos de 1 minuto** (prazo 09:59:30, agora 10:00:00): o texto seria `venceu há 0 minutos`? O PRD não define. Sugestão: `venceu há menos de 1 minuto`. Este caso **não** é coberto pelos testes até a dupla decidir.
2. **Pluralização de dias, horas e minutos:** a spec assume singular para 1 (`1 dia`, `1 hora`, `1 minuto`) e plural nos demais, como nos exemplos do PRD (CA2, CA4).
