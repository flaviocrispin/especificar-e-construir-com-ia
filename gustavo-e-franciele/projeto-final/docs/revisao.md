# Revisão — FechaTurno

O que a dupla rejeitou, corrigiu ou aceitou com ressalva do que o agente (Claude) propôs, e por quê. As decisões estão separadas por quem as tomou. As do front-end entram quando as telas forem feitas.

## Back-end e produto (Gustavo)

### Rejeitado

1. **Aplicação de linha de comando (CLI).** O agente sugeriu uma CLI, por ser mais simples e mais próxima do plano anterior da dupla. Rejeitamos: o público usa o celular, e uma CLI não serve para quem não programa. Ficou uma miniaplicação web em Flask, com o cálculo separado em Python puro para continuar testável com pytest.
2. **"Avaliador de corrida" com digitação na hora.** O agente propôs uma página em que o motoboy digita valor e km quando a corrida aparece. Rejeitamos por experiência própria: no meio de uma entrega ninguém para, abre o navegador e digita dois números. O produto mudou para o **fechamento do turno**, usado com calma no fim do dia. O aviso automático na tela ficou como visão futura.
3. **Manutenção fora do escopo.** No PRD original, "custos além do combustível" estavam fora do escopo, e o agente recomendou mantê-los assim. Rejeitamos: um motoboy troca o óleo toda semana (R$ 120), e pneus, pastilhas e relação somam mais. Sem isso, o "lucro real" fica inflado. Entrou a história H7, com a manutenção convertida em custo por km.
4. **Formatos extras de horário.** Na validação do horário, rejeitamos aceitar `18h30` ou `6:30 PM`. O campo de horário do navegador sempre envia `HH:MM`, e aceitar mais formatos seria código sem uso (`tests/test_horario.py`).

### Corrigido

1. **Lista pronta só com o preço da peça.** A primeira lista de manutenção da moto usava só o preço das peças. Pedimos para incluir a mão de obra, com uma pesquisa de preços de oficina, e para tudo continuar editável pelo usuário. Corrigido com teste antes: `test(manutencao): inclui mão de obra na lista de moto` e depois `feat(...)`. A estimativa subiu de R$ 0,24 para R$ 0,27 por km.
2. **Lista pronta só para moto.** O agente deixou em aberto se haveria lista para carro. Decidimos que o app serve também para motorista de Uber e 99 e para entregador com carro, e entrou a lista de carro com preços médios de peça e mão de obra em SP (CA7.2).
3. **Log prometido no design e não implementado.** Ao revisar se o back-end estava "finalizado", conferimos o design contra o código: a seção de observabilidade prometia registrar conta criada, login com falha e turno fechado, e isso não existia. Corrigido com `test(log)` e `feat(log)`, com o e-mail mascarado (`gu***@email.com`) e sem nunca registrar a senha.
4. **Conversão de horário faltando.** Na mesma revisão, vimos que o `fechar_turno` espera um `time`, mas a tela recebe o texto `"18:30"`. Sem uma função no back-end, a validação acabaria no front-end, contra o design ("nenhuma regra de negócio fica na rota"). Corrigido com `validacao.para_horario`.
5. **Entrega no repositório errado.** O agente fez todo o trabalho no repositório da dupla, mas a entrega é no branch `aluno/gustavo-e-franciele`, no repositório do professor. Corrigimos levando o projeto **com o histórico inteiro** para `gustavo-e-franciele/projeto-final/` (`git filter-repo`), para não perder a sequência `test` → `feat` dos commits.

### Aceito com ressalva

1. **Data aceita em dois formatos.** Diferente do horário, `para_data` aceita o formato do campo de data do navegador (`2026-12-11`) e o digitado (`11/12/2026`), porque nem todo navegador de celular mostra o calendário (`tests/test_data.py`).
2. **Intervalos da lista de moto são estimativas.** Só a troca de óleo (R$ 120 a cada 1.000 km) vem do uso real; a moto ainda não trocou pneu, pastilha nem relação. Os outros intervalos vêm de referências gerais para uso pesado. Por isso a lista é marcada "exemplo: confira no manual e na sua oficina" e é editável.
3. **`"1.234,56"` é recusado.** Com ponto e vírgula juntos não dá para saber o que a pessoa quis; o campo aceita só um separador decimal (`test_validacao.py`).
4. **E-mail guardado em minúsculas e sem espaços.** `Gu@Email.com` e `gu@email.com` são a mesma conta, para ninguém criar duas sem querer nem deixar de entrar por causa de uma maiúscula (`test_contas.py`).
5. **Líquido calculado com os custos já arredondados.** Assim a conta da tela sempre fecha (R$ 180,00 − R$ 18,00 − R$ 18,00 = R$ 144,00), mesmo que o valor "exato" pudesse diferir em 1 centavo.
6. **Veredito compara o valor da tela.** R$ 1,847/km aparece como R$ 1,85; com mínimo de R$ 1,85, o veredito é "atingiu", para a tela não mostrar "1,85, abaixo de 1,85" (`test_vereditos.py::test_compara_o_valor_arredondado_que_aparece_na_tela`).
7. **Mínimo ou meta iguais a zero são recusados.** Para não ter meta, a pessoa deixa o campo em branco, e não existem dois jeitos de dizer a mesma coisa.
8. **Testes que nasceram passando.** Na M3 (`test_perfil_sem_itens_tem_manutencao_zero`) e no log (`test_login_certo_nao_registra_aviso` e outros dois), alguns testes passaram antes da implementação, porque conferem que algo **não** acontece. Foram mantidos: protegem contra uma mudança futura que registre ou calcule o que não deve.
9. **Design passou de 2 páginas.** Com a manutenção, o `design.md` ficou um pouco acima do limite da aula 3. Mantivemos porque a alternativa "manutenção por km × por semana" explica uma decisão importante.

## Front-end (Franciele)

Pontos que o PRD e o design não definem, com a decisão tomada e quem decidiu.

### Protótipo (`docs/prototipo/`)


#### D1 — Casas decimais do R$/km de cada item de manutenção

- **Dúvida:** com 2 casas, itens de troca rara somem (fluido de freio: R$ 71,99 a cada 20.000 km = R$ 0,0036/km apareceria como R$ 0,00).
- **Decisão:** a tela de manutenção mostra o custo por km de cada item e o total com **4 casas** (ex.: R$ 0,0036 por km; total R$ 0,2412 por km). No resultado do turno e da corrida, a manutenção continua em reais com 2 casas, como o combustível (premissa 5).
- **Decidido por:** Franciele, a partir de sugestão do Claude. Falta o Gustavo confirmar.

#### D2 — Meta de R$/hora usada nos exemplos do protótipo

- **Dúvida:** com a meta do PRD (R$ 30,00/h) e a manutenção do CA7.4, o turno de exemplo fica "abaixo" nos dois vereditos, e a tela não mostra o estado "atingiu".
- **Decisão:** o protótipo usa **meta de R$ 25,00/h** e mínimo de R$ 1,30/km, para mostrar um "atingiu" e um "abaixo" na mesma tela. Vale só para o protótipo: os testes seguem os valores dos critérios de aceite do PRD.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

#### D3 — Linha "Vai descontar…" na tela de fechar turno

- **Dúvida:** o PRD não pede que a tela de fechar turno mostre o perfil que será usado.
- **Decisão:** **manter** a linha "Vai descontar combustível (40 km/l a R$ 6,00) e manutenção (R$ 0,15 por km). Mudar", com link para o perfil. Assim, a pessoa vê o preço do combustível antes de fechar, já que o turno guarda uma cópia do perfil (premissa 6). Os valores vêm de `repositorio.obter_perfil` e de `calculos.formatar_reais`, sem regra na rota.
- **Decidido por:** Franciele, a partir de sugestão do Claude.


## Evidência

```
$ python -m pytest -q
191 passed in 2.45s
```

Saída no computador do Gustavo, no branch `aluno/gustavo-e-franciele`, depois do commit `feat(log): registra conta criada, login com falha e turno fechado`. Atualizar com a saída final antes da apresentação.
