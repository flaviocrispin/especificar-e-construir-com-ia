# Especificação: Organizador de Prazos da Faculdade

> **Status:** rascunho da dupla (09/12/2026). Tema escolhido; detalhes ainda abertos.
> Linguagem: **TypeScript** (Node.js), com testes em `node --test`. A interface (linha de comando ou página web local) será decidida no `docs/design.md`.

## O quê

Uma miniaplicação em TypeScript em que a estudante registra as entregas da faculdade (matéria, título, data e, se houver, horário) e vê, numa visão única, **o que está atrasado, o que vence hoje e o que vence nos próximos 7 dias**.

**Funcionalidade principal:** mostrar as entregas agrupadas por urgência.
O registro de entregas existe só para alimentar essa visão.

## Por quê

Na faculdade, os prazos ficam espalhados entre SIGAA, Moodle, Classroom, grupos de WhatsApp e avisos em sala. É fácil perder uma entrega porque ninguém olha tudo junto. Uma visão que responde "o que eu preciso entregar agora?" resolve isso para a dupla e para qualquer colega.

## Jornadas

1. **Registrar uma entrega.** A estudante informa matéria ("Cálculo II"), título ("Lista 3"), data (12/12/2026) e, opcionalmente, horário (23:59). A aplicação valida, guarda a entrega e confirma o registro.
2. **Ver o que está pendente.** A estudante abre a visão de prazos. A aplicação mostra um resumo ("1 atrasada, 1 para hoje") e três grupos, nesta ordem:
   - **Atrasadas:** [Física I] Relatório 2, 05/12, há 3 dias
   - **Hoje:** [Análise e Projeto de Algoritmos] Trabalho 1, até 18:00
   - **Próximos 7 dias:** [Cálculo II] Lista 3, 12/12 às 23:59, em 4 dias

   Dentro de cada grupo, a entrega que vence primeiro aparece primeiro. Entregas que vencem depois de 7 dias não aparecem.
3. **Errar no registro.** A estudante informa uma data que não existe (30/02) ou deixa a matéria em branco. A aplicação mostra uma mensagem que diz qual campo está errado e não guarda nada.

## Regras de negócio

- **Momento atual** em horário da Bahia (UTC−3). O "agora" é sempre recebido como parâmetro pela lógica, para os testes e a demonstração serem reproduzíveis.
- **Entrega sem horário** vale até o fim do dia (23:59).
- **Atrasada:** o prazo (data e horário) já passou.
- **Hoje:** o prazo é hoje e ainda não passou.
- **Próximos 7 dias:** o prazo vai de amanhã até hoje + 7 dias, inclusive.
- **Ordem dentro do grupo:** pelo prazo. No mesmo instante, por matéria em ordem alfabética.
- **Resumo:** conta as atrasadas e as de hoje.
- **Exibição:** datas em `DD/MM`, horários em `HH:MM`, tempo relativo em dias ("há 3 dias", "em 4 dias") ou, no mesmo dia, em horas ("venceu há 1 hora").
- **Armazenamento:** um arquivo JSON local.

## Critérios de aceite

Cada critério tem pelo menos um teste em `tests/`. Em todos, agora = **08/12/2026 às 10:00** (horário da Bahia), salvo quando indicado.

| # | Dado | Quando | Então |
|---|------|--------|-------|
| CA1 | nenhuma entrega | registro Cálculo II, Lista 3, 12/12/2026 | a entrega fica guardada e aparece em Próximos 7 dias |
| CA2 | entrega em 07/12, sem horário | a estudante abre a visão | aparece em Atrasadas, com "há 1 dia" |
| CA3 | entrega em 08/12, sem horário | a estudante abre a visão | aparece em Hoje (vale até 23:59) |
| CA4 | entrega em 08/12 às 09:00 | a estudante abre a visão | aparece em Atrasadas, com "venceu há 1 hora" |
| CA5 | entrega em 08/12 às 18:00 | a estudante abre a visão | aparece em Hoje, com "até 18:00" |
| CA6 | entregas em 09/12 e em 15/12 | a estudante abre a visão | as duas aparecem em Próximos 7 dias (limites inclusivos) |
| CA7 | entrega em 16/12 | a estudante abre a visão | não aparece em nenhum grupo |
| CA8 | entregas em 12/12, 09/12 e 10/12 | a estudante abre a visão | a ordem é 09/12, 10/12, 12/12 |
| CA9 | agora = 30/12/2026, entrega em 03/01/2027 | a estudante abre a visão | aparece em Próximos 7 dias (virada de mês e de ano) |
| CA10 | agora = 26/02/2026, entrega em 01/03/2026 | a estudante abre a visão | aparece em Próximos 7 dias (fevereiro sem dia 29) |
| CA11 | 2 atrasadas, 1 hoje e 3 nos próximos dias | a estudante abre a visão | o resumo diz "2 atrasadas, 1 para hoje" |
| CA12 | — | registro com data 30/02/2026 ou "amanhã" | mensagem "Data inválida", nada é guardado |
| CA13 | — | registro com matéria ou título em branco | mensagem que nomeia o campo, nada é guardado |
| CA14 | nenhuma entrega no período (ou nenhuma registrada, ou o arquivo ainda não existe) | a estudante abre a visão | mensagem "Nenhuma entrega pendente nos próximos 7 dias.", sem erro |

## Fora do escopo

- Marcar entrega como concluída ou apagá-la (próxima funcionalidade, se sobrar tempo).
- Importar prazos do SIGAA, do Moodle ou do Classroom.
- Notificações, lembretes ou e-mail.
- Vários usuários, login ou sincronização entre aparelhos.
- Prioridade, peso da nota ou tags.

## Perguntas em aberto

1. Sem "concluir", as entregas feitas continuam em Atrasadas para sempre. Entra no escopo principal?
2. A janela de 7 dias é boa, ou deveria ser configurável?
3. Linha de comando ou página web local? As duas dão para fazer só com os módulos do Node. Em qualquer caso, a lógica fica separada da interface e é ela que os testes cobrem.
