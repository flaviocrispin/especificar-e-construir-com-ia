# Revisão — Organizador de Prazos da Faculdade

**Dupla:** Maria Clara e Celso · **Funcionalidades:** Visão de Prazos por Urgência (SPEC-001) e Usar o Organizador pelo Terminal (SPEC-002)

> Escrito durante as tarefas T01 a T32: a SPEC-001 e as quatro etapas da SPEC-002 (ver, concluir, registrar e o modo interativo).

Cada item responde a três perguntas: o que o agente propôs, o que a dupla fez e por quê.

## Rejeitado

- **Apresentar sem a CLI.** Depois da SPEC-001, o agente recomendou não fazer a CLI para a apresentação. Primeiro, ele sugeriu um script de demonstração de cerca de 30 linhas, fora do pacote. Depois, uma CLI só com o comando de ver, porque registrar e concluir não caberiam com TDD até 18/12. A dupla rejeitou as duas propostas e escolheu a CLI completa (ver, concluir e registrar). O motivo: o PRD define o sucesso do projeto (O1) como a demonstração com roteiro e "agora" fixo, e o protótipo já especificava a CLI inteira. Um script avulso não mostraria a aplicação que a estudante usaria. Para controlar o risco do prazo, a SPEC-002 divide o trabalho em três etapas, e cada uma termina demonstrável: ver → concluir → registrar. Commit `d3d90a7`.

## Corrigido

- **Termos técnicos na spec.** O agente escreveu a spec com detalhes de implementação: o campo `dueAt`, a exceção `ValueError` e o tipo `datetime`. A dupla tirou esses termos da spec. Pela constituição (princípio 5), a spec diz o quê, e o plano diz o como. Commit `bb3ae51`.
- **Teste de fuso que não detectava o erro.** O `tasks.md` (T05) pedia um teste com o "agora" às 13:00 em UTC. Nesse horário, a data é a mesma em UTC e na Bahia. Por isso, o teste passa mesmo se o código esquecer de converter o "agora" para o horário da Bahia, e isso foi conferido rodando a suíte com essa versão errada. A dupla acrescentou o caso de 09/12 às 01:00 em UTC, que ainda é 08/12 às 22:00 na Bahia. Só esse teste falha sem a conversão, e é ele que protege a regra 5 da spec. Commit `2b103c1`.
- **Ordenação sem acento sem proteção pelo CA28.** O CA28 (Cálculo II antes de Física I) continua passando mesmo se o código ordenar pelo nome da matéria sem tratamento, porque "C" vem antes de "F" de qualquer jeito. O erro só é detectado pelo teste "álgebra antes de Cálculo II". Além disso, o `tasks.md` só conferia a ordem no grupo Próximos. A dupla acrescentou um teste para Atrasadas e Hoje também saírem ordenadas. Commit `6e33edd`.
- **"venceu há 0 minutos".** Com o prazo vencido há menos de 1 minuto, o código mostrava "venceu há 0 minutos". A spec deixava esse caso em aberto (seção 7, pergunta 1), e o `tasks.md` mandava não testá-lo. A dupla decidiu adotar a sugestão da própria spec, "venceu há menos de 1 minuto", e criou o teste. Commit `971a02e`.
- **`tempo_relativo` aceitava um "agora" sem fuso.** A `agrupar` recusava um "agora" sem fuso, mas a `tempo_relativo` aceitava e usava o fuso do computador. Num computador fora do horário da Bahia, o horário mostrado sairia errado. A dupla aplicou a mesma verificação às duas funções, num só lugar (`_na_bahia`). Commit `7ef0e3b`.
- **Pergunta em aberto que o PRD já respondia.** No rascunho da SPEC-002, o agente deixou em aberto se a visão mostra o ano de uma entrega de outro ano. A regra de exibição da H2 do PRD já dizia "data em `DD/MM`". A dupla fechou a pergunta citando a fonte e transformou a regra no critério CA-A3, que só um teste pega (ver a Evidência). Commit `d3d90a7`.
- **"Não dá para testar o relógio do computador."** O agente propôs conferir à mão o uso sem `--agora`, dizendo que o resultado muda a cada minuto. A dupla não aceitou deixar sem teste. Com o relógio passado como parâmetro para a CLI, o caminho virou o critério CA-A2: um relógio simulado em 13:00 UTC tem de dar a mesma visão que `--agora "08/12/2026 10:00"`. É o único teste que pega o erro de ler 13:00 UTC como se fosse 13:00 na Bahia. Commits `d3d90a7` e `3620a53`.
- **Opções depois do comando não funcionavam.** Com os testes todos passando, a CLI foi rodada de verdade no PowerShell. `concluir 3 --arquivo demo.json` respondia "Não entendi o comando", porque só aceitava as opções antes do comando. Nenhum teste cobria isso. O PRD diz que `--agora` vale "em qualquer comando", e a estudante pode digitar em qualquer ordem. A dupla registrou o problema (commit `74273d6`) e corrigiu com testes: as opções agora valem antes ou depois do comando. Na mesma correção, a ajuda passou a dizer "mostra esta ajuda". Commit `a804019`.

## Aceito com ressalva

- **`ValueError` para um "agora" sem fuso.** É uma regra técnica do plano, não da spec. A dupla manteve, porque um "agora" sem fuso é ambíguo. A ressalva: a estudante nunca vê esse erro, porque a CLI sempre passa o fuso.
- **Padrão das mensagens de commit.** O `tasks.md` trazia mensagens sem prefixo (por exemplo, "Cria modelo Entrega..."). O repositório usa `tipo: descrição`. A dupla seguiu o padrão do repositório (`feat: ...`, `fix: ...`) e citou a tarefa no fim de cada mensagem, por exemplo "(T04)".
- **Pergunta em aberto 1 ainda listada na spec.** A decisão do "menos de 1 minuto" estava no código e no teste, mas a seção 7 da spec ainda tratava o caso como em aberto. O plano proíbe mudar a spec durante a implementação, então a spec ficou desatualizada até o fim das tarefas. Depois, a dupla fechou a pergunta: o texto entrou na tabela de tempo relativo da spec e o aviso do plano foi corrigido. Commit `6e7ff68`.
- **`constituicao.md` alterada.** O plano da SPEC-001 dizia que a constituição não mudaria. Ao renomear `plan.md` para `plano.md` (pedido do feedback do laboratório), o agente também trocou a referência ao nome antigo na constituição. A dupla aceitou: é só o nome de um arquivo, e nenhum princípio mudou. Commit `790f6f8`.
- **Uma só exceção para "não encontrada" e "já concluída".** O `design.md` previa uma exceção própria, `EntregaNaoEncontrada`. O plano da Etapa B usa a mesma `EntradaInvalida` para os dois casos (CA30 e CA31), porque a CLI trata os dois do mesmo jeito: mostra a mensagem e sai com código 1. É um desvio do design, com o motivo registrado no plano. Commit `4006b69`.
- **`type` e `url` opcionais no arquivo.** No arquivo de entregas, só esses dois campos podem faltar. Eles existem só para compatibilidade com o ufba.app e ficam sempre vazios, e assim o roteiro da demonstração fica mais curto de escrever à mão. Os demais campos continuam obrigatórios, e um arquivo sem eles é recusado. Commit `e86a748`.
- **Modo interativo acrescentado no fim.** Com as etapas A a C prontas, a dupla quis que a apresentação começasse numa tela de abertura e seguisse num prompt. O agente sugeriu primeiro deixar a tela como um arquivo à parte, fora da aplicação, para não mexer no que já estava testado. A dupla preferiu o modo interativo, e ele entrou como Etapa D da SPEC-002, com critérios e testes. Para não duplicar regras, cada linha do prompt roda pelo mesmo `main` dos comandos avulsos, e o teste do CA-I2 compara as duas saídas. A ressalva: a mensagem de comando desconhecido (CA38) continua citando só registrar e concluir, porque o `interativo` é um modo para a demonstração, como o `--agora`. Commits `f1fd499` e `b2a6927`.

## Evidência

Para conferir se os limites estão protegidos por testes, o código foi alterado de propósito (mutantes). Em cada caso, a suíte foi rodada e o código original foi restaurado:

| Erro introduzido no código | Teste que pegou o erro |
| :--- | :--- |
| Não converter o "agora" para o horário da Bahia | Só o teste de UTC às 01:00 (T05) |
| `<` no lugar de `<=` no limite da janela | CA6, 7º dia |
| Janela de 8 dias em vez de 7 | CA7, 8º dia |
| Ordenar pelo nome da matéria sem `chave_texto` | Só o teste "álgebra antes de Cálculo II" (o CA28 passou) |
| Contar dias como blocos de 24 h, e não dias de calendário | CA2 e o caso de 3 dias |
| `agrupar` reordena a lista recebida (regra 3) | Só o teste de imutabilidade (T11) |
| Uma atrasada também entra em Hoje (regra 1) | O teste de partição (T11) e outros 7 testes |
| O resultado muda a cada chamada (regra 4) | O teste de determinismo (T11) |
| `datetime.now()` no código da visão | Só o teste de pureza (T11) |
| Mostrar o ano na visão quando ele é diferente do ano do "agora" | Só o CA-A3 (T13) |
| Ler o `--agora` com `strptime` | Só o caso "8/12/2026 10:00" (T14) |
| Aceitar `"id": true` no arquivo | Só o caso do `id` como booleano (T15) |
| Ler o arquivo sem aceitar o BOM do Windows | Só o teste do BOM (T16) |
| Tratar 13:00 UTC do relógio como 13:00 na Bahia | Só o CA-A2 (T17) |
| Ignorar o `--agora` e usar sempre o relógio | CA39 e CA-A2 (T17) |
| Gravar direto no arquivo, sem o `.tmp` | Os testes do `.tmp` que sobrou e da falha na troca (T20) |
| Escapar os acentos ao gravar | O teste de legibilidade (T20) |
| `concluir` altera a lista recebida | CA29 (T21) |
| `concluir` esquece de gravar | CA29 e a jornada da demonstração (T22) |
| `--arquivo` do subcomando apaga o digitado antes dele | 5 testes (T23) |
| Contar o dia de hoje como "já passou" na regra do ano | 2 testes (T24) |
| Não converter o "agora" para a Bahia na regra do ano | Só o teste de 01:00 UTC (T24) |
| Sem horário, valer 00:00 em vez de 23:59 | O caso sem horário (T25) |
| Número novo = quantidade de entregas + 1 | Nenhum teste do `tasks.md`: só o caso de números com buracos (#3, #5, #7 → #8), acrescentado depois (T26) |
| Duplicata comparando só a data, sem o horário | Só o teste do mesmo dia com outro horário (T27) |
| Duplicata contando entregas concluídas | CA33 (T27) |
| Vencer exatamente agora contar como "já passou" | O caso "vence agora" (T28) |
| O 7º dia dar aviso de fora da janela | O caso do 7º dia (T28) |
| Aviso de fora da janela sem o ano, para o ano seguinte | CA20 (T28) |
| `registrar` esquece de gravar | 4 testes (T29) |
| Confirmação sem o ano, ou sem os avisos | CA20 pelo terminal (T29) |
| Prompt esquece o `--agora` digitado ao abrir o modo | 6 testes (T31) |
| Um erro encerra o modo interativo | CA-I2 e CA-I3 (T31) |
| Separar as palavras sem respeitar as aspas | CA-I2 e CA-I6 (T31) |
| `-h` no prompt encerra o modo | Só o teste da ajuda no prompt (T31) |
| `interativo` aceito dentro do prompt | Só o caso do CA-I4 (T31) |
| Modo interativo sem a tela de abertura | CA-I1 (T32) |

Os testes da T11 passaram de primeira, porque são testes de caracterização, sem a fase Red. Por isso, cada um foi conferido com um mutante, para confirmar que eles protegem alguma coisa.

Os valores esperados dos testes foram escritos à mão a partir da spec e do `tasks.md`, e não copiados da saída das funções.

**Roteiro da demonstração (objetivo O1 do PRD).** Os gabaritos de `tests/test_roteiro.py` foram escritos à mão a partir da jornada da SPEC-002, antes da primeira execução. O roteiro bateu na primeira vez: 100% das entregas no grupo e na ordem do gabarito (commit `660cbe3`). A jornada completa, do passo 1 ao 5 (ver, concluir, registrar e a data inválida), também bateu na primeira execução (commit `59bacf0`).

**README.** Conferido seguindo o passo a passo no PowerShell, como faria uma pessoa de fora: cópia do roteiro, visão, `concluir`, as mensagens de erro da tabela e os testes (commit `5729c93`).

Saída dos testes em 17/12/2026, depois da T32 (todas as tarefas concluídas):

```
$ python -m pytest -q
........................................................................ [ 37%]
........................................................................ [ 75%]
................................................                         [100%]
192 passed in 0.89s
```
