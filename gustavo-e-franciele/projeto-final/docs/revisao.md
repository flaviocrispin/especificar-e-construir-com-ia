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
- **Decidido por:** Franciele, a partir de sugestão do Claude.
- **Substituída pela D16** em 15/12: a tela passou a mostrar o custo "a cada 100 km", sem precisar de 4 casas. A Franciele aceitou a troca em 16/12/2026.

#### D2 — Meta de R$/hora usada nos exemplos do protótipo

- **Dúvida:** com a meta do PRD (R$ 30,00/h) e a manutenção do CA7.4, o turno de exemplo fica "abaixo" nos dois vereditos, e a tela não mostra o estado "atingiu".
- **Decisão:** o protótipo usa **meta de R$ 25,00/h** e mínimo de R$ 1,30/km, para mostrar um "atingiu" e um "abaixo" na mesma tela. Vale só para o protótipo: os testes seguem os valores dos critérios de aceite do PRD.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

#### D3 — Linha "Vai descontar…" na tela de fechar turno

- **Dúvida:** o PRD não pede que a tela de fechar turno mostre o perfil que será usado.
- **Decisão:** **manter** a linha "Vai descontar combustível (40 km/l a R$ 6,00) e manutenção (R$ 0,15 por km). Mudar", com link para o perfil. Assim, a pessoa vê o preço do combustível antes de fechar, já que o turno guarda uma cópia do perfil (premissa 6). Os valores vêm de `repositorio.obter_perfil` e de `calculos.formatar_reais`, sem regra na rota.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

### Implementação das telas (14/12/2026)

#### D4 — Mínimo de R$ 1,40 no teste da corrida (E1)

- **Dúvida:** com o mínimo do CA5.1 (R$ 1,30), a corrida de R$ 12,00 e 8 km (R$ 1,35/km) fica "atingiu", e o teste não mostraria o selo "abaixo do mínimo" do CA5.2.
- **Decisão:** o teste usa mínimo de **R$ 1,40**, como já estava no plano. Os números da corrida continuam os do CA5.1.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

#### D5 — Trocar a lista pronta entre moto e carro

- **Dúvida:** o CA2.7 diz que a lista pronta vem do tipo do perfil "e ainda posso trocar", mas `repositorio.itens_para_editar` só devolve a lista do tipo do perfil.
- **Decisão:** enquanto a lista ainda é de exemplo, a tela mostra o link "Ver a lista de carro" (ou de moto), que abre `/manutencao?tipo=carro` e usa `manutencao.itens_exemplo`. Com itens salvos, o link some.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

#### D6 — Tela de manutenção depois de "Adicionar item" ou de um erro

- **Linha em branco ao salvar:** vira erro ("Item 3: Nome do item: ..."), em vez de ser ignorada em silêncio. A pessoa pode marcar "Remover".
- **Formulário reenviado:** volta como foi digitado, sem o aviso de exemplo e sem o custo por km de cada item, que só aparecem para itens já validados.
- **Remover todos e salvar:** a manutenção do perfil fica em R$ 0,00 e a tela volta a mostrar a lista de exemplo, como o `itens_para_editar` já faz.
- **Texto do aviso:** "Exemplo: confira no manual e na sua oficina", com maiúscula, como na spec e no protótipo.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

#### D7 — Turno que não existe e turno de outra pessoa

- **Decisão:** as duas situações respondem igual, **404** com "Turno não encontrado" e o botão "Voltar ao histórico", também no POST de corrida. Assim a tela não revela que o turno existe (design, *Segurança*; spec técnica P7).
- **Decidido por:** spec e design; implementado como estava escrito.

#### D8 — Handler de erro para `Exception`, e não para o código 500

- **Dúvida:** o pedido era `@app.errorhandler(500)` com `log.exception`. Com ele, o Flask já registra o stack trace sozinho antes de chamar o handler, e cada erro apareceria **duas vezes** no log.
- **Decisão:** o handler é registrado para `Exception`. Ele deixa passar os erros HTTP (404, 405) e registra o resto uma vez só, com `log.exception`, mostrando a página "Algo deu errado" sem detalhes internos. O teste confere que há exatamente um registro de erro.
- **Decidido por:** proposto pelo Claude e aceito pela Franciele ao aprovar o passo seguinte.

#### D9 — Laranja do botão mais fechado

- **Dúvida:** o botão do protótipo, texto branco sobre `#f26b1d`, tem contraste de 3,05:1, abaixo do AA (4,5:1).
- **Decisão:** o fundo do botão passou para `#c2410c` (5,2:1). O laranja vivo continua na marca, nos detalhes e no foco do topo.
- **Decidido por:** proposto pelo Claude; a Franciele conferiu as telas nos dois temas e aceitou.

### Redesenho para celular depois do uso real (Gustavo, 15/12/2026)

Usando o app no navegador, o Gustavo achou o visual pouco agradável no celular. Os problemas encontrados foram:
- o menu ocupava duas linhas no topo;
- valores em dinheiro quebravam no meio, como "R$" numa linha e "36,00" na outra;
- a manutenção era uma tela longa, com 18 campos abertos;
- nada avisava que a lista de exemplo só conta depois de salvar.

As telas e os testes da Franciele foram mantidos. As mudanças vieram por cima.

#### D10 — Navegação de app e "Primeiros passos"

- **Decisão:** abas fixas embaixo (Fechar turno, Histórico, Manutenção, Perfil), ao alcance do polegar. "Como usar" fica no topo, e "Sair" fica no perfil. O botão principal de cada formulário fica fixo acima das abas.
- **Guia dentro do uso:** o cartão "Primeiros passos" na tela de fechar turno mostra o que falta (configurar o veículo, salvar a manutenção e fechar o primeiro turno) e some quando os três estão feitos. Ele só lê o que já está no banco.
- **Data:** o campo de data já vem com o dia de hoje.
- **Decidido por:** Gustavo, a partir de sugestão do Claude.

#### D11 — O resultado como painel de instrumentos

- **Decisão:** o líquido aparece num painel escuro, com números grandes, verde para lucro e vermelho para prejuízo. Abaixo dele, um medidor (`<meter>`) compara o R$/km com o mínimo e outro compara o R$/hora com a meta, só quando a pessoa definiu cada um.
- **Fonte:** Barlow (licença OFL), desenhada a partir das placas de estrada, servida pelo próprio app em `static/fontes/`. Não usa CDN e não entra nada no `requirements.txt`. Os ícones são do Tabler (licença MIT), embutidos como SVG em `templates/_icones.html`.
- **Testes:** os testes de tela da Franciele procuram trechos exatos de HTML, como a linha do histórico, a tabela bruto × líquido e o `<summary>` do guia. Nenhum desses testes mudou: o HTML conferido continua igual e o visual vem do CSS. Os testes novos estão em `tests/test_painel.py`.
- **Decidido por:** Gustavo, a partir de sugestão do Claude.

#### D12 — Manutenção em lista compacta

- **Decisão:** cada item é uma linha com o nome, "R$ 120,00 a cada 1000 km" e o custo por km. Um toque abre a edição (`<details>`, sem JavaScript). Itens novos ou com erro já abrem. O aviso de exemplo ganhou a frase "A lista só entra na conta dos turnos depois que você toca em Salvar itens".
- **Enter no formulário:** com "Adicionar item" antes de "Salvar itens" na tela, apertar Enter num campo acionaria "Adicionar". Um botão "Salvar itens" escondido no começo do formulário faz o Enter salvar.
- **Decidido por:** Gustavo, a partir de sugestão do Claude.

### Spec de produto (15/12/2026)

#### D13 — Spec só de produto, e a parte técnica em arquivo próprio

- **Dúvida:** o pedido da spec proíbe decisões técnicas, mas o `spec.md` tinha rotas, templates, a tabela critério → teste e as decisões P1 a P8, citadas no plano, nesta revisão e em comentários do código.
- **Decisão:** o `spec.md` ficou só com produto: por quê, jornadas, critérios de sucesso em Dado/Quando/Então e fora do escopo. A parte técnica foi para o `spec-tecnica.md`, com `git mv` para manter o histórico. As referências "spec P2", "spec P4" e outras viraram "spec técnica P2", "spec técnica P4" e assim por diante.
- **Depois, no mesmo dia:** o `spec-tecnica.md` foi enxugado. Ficou só com o que não está em outro documento: rotas, formatos, requisitos de tela e as decisões P1 a P8, atualizadas com o redesenho. Saíram o glossário, os critérios "na tela" e a tabela critério → teste. A tabela estava desatualizada: citava 3 testes com nomes antigos e deixava de fora 51 testes de tela. A ligação critério → teste fica no `plano.md`, que já tinha os nomes certos, e no `tests/test_painel.py`.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

#### D14 — Redesenho de 15/12 na spec antes de estar no PRD

- **Dúvida:** os primeiros passos, a data de hoje, os medidores e as abas (D10 a D12) estão implementados e testados (`tests/test_painel.py`), mas não têm critério de aceite no PRD.
- **Decisão:** entram na spec marcados como **(novo)** (S2.2, S2.8, S3.8 e seção 6). **Pendência:** escrever os critérios correspondentes no PRD (H3 e H4). *Resolvida em 15/12 pelo Gustavo: CA3.9 (primeiros passos), CA4.6 (medidores) e CA10.3 (data de hoje). Completada pela Franciele em 15/12 (`e6239cd`): o CA3.9 passou a exigir o perfil salvo, como no CA3.7, o CA10.3 ganhou a data que volta quando há erro, e a navegação virou o CA1.10. Em 16/12, a spec trocou os "(novo)" por esses critérios (S2.2, S2.8, S3.8 e seção 6).*
- **Decidido por:** Franciele.

#### D15 — Meta de R$ 25,00 por hora nas jornadas

- **Dúvida:** com a meta do PRD (R$ 30,00/h), o turno da jornada J2 fica "abaixo" nos dois vereditos.
- **Decisão:** as jornadas usam a mesma meta do protótipo (R$ 25,00/h, revisão D2), para mostrar um "atingiu" e um "abaixo" no mesmo turno. Os critérios de sucesso usam os números do PRD.
- **Decidido por:** Franciele, a partir de sugestão do Claude.

### Pedidos do Gustavo depois de usar o app (15/12/2026)

Usando o app no celular e no computador, o Gustavo pediu sete mudanças. Fizemos todas com TDD (um commit de teste e outro de implementação para cada uma), mantendo os testes da Franciele. Quando um teste dela conferia algo que mudou de propósito, a mudança está registrada abaixo.

#### D16 — Custo da manutenção a cada 100 km

- **Problema:** "R$ 0,1200 por km" não dizia nada para quem usa. Ninguém pensa em centavos por km.
- **Decisão:** mostrar "R$ 12,00 a cada 100 km" e explicar com o exemplo do óleo no topo da tela. Isso também resolve a D1: um item barato aparece como "R$ 0,36 a cada 100 km", sem precisar de 4 casas decimais.
- **Teste mudado:** `test_manutencao_mostra_custo_por_km_de_cada_item` passou a conferir o formato novo (os mesmos valores × 100).
- **Aceita pela Franciele** em 16/12/2026: a D16 substitui a D1, que era dela.

#### D17 — Tipo de veículo no cadastro

- **Decisão:** moto ou carro passou a ser escolhido no cadastro (CA1.9). O veículo saiu da tabela `perfis` e foi para `usuarios`, porque o perfil só existe depois que a pessoa informa consumo e preço. Quem já tinha o veículo no perfil o leva para a conta ao abrir o banco.
- **Testes mudados:** os cadastros em `test_rotas.py` e `test_como_usar.py` passaram a mandar `tipo_veiculo`, e o topo de quem acabou de se cadastrar já mostra "Olá, Ana · Moto".

#### D18 — Ganho por aplicativo no lugar de corrida por corrida

- **Problema:** lançar 30 corridas uma a uma é inviável, e iFood, 99 e Uber não dão acesso aos dados do entregador para importar.
- **Decisão:** o turno recebe o total de cada aplicativo e o número de corridas (H9). A soma vira o ganho. Quem quiser ainda informa só o total, e as corridas uma a uma continuam, recolhidas, como opção. A tela Aplicativos (no Histórico) compara valor por corrida e a parte de cada app no ganho.
- **O que não dá para comparar:** R$ por hora por aplicativo, porque a pessoa alterna entre apps no mesmo turno e o app não sabe quantas horas foram de cada um.

#### D19 — Turnos do dia

- **Decisão:** manhã, almoço, janta e madrugada, com horários-padrão que a pessoa troca no perfil (H10). Na tela de fechar turno, um toque preenche início e fim. Sem JavaScript, o toque recarrega a tela já preenchida, sem salvar nada.
- **Detalhe:** o primeiro botão do formulário passou a ser um "Fechar turno" escondido, para que o Enter num campo feche o turno em vez de escolher um período.

#### D20 — Marca da peça

- **Decisão:** um campo livre por item de manutenção, só para anotar. Não busca preço em nenhuma loja.

#### D21 — Guia de consumo com desenhos, para moto e para carro

- **Decisão:** seis passos, cada um com um desenho SVG próprio (bomba, painel com o trip, estrada, visor da bomba, conta). O exemplo muda conforme o veículo: 312 km ÷ 7,8 l para moto e 420 km ÷ 35 l para carro.
- **Testes:** `test_perfil_tem_guia_de_consumo` (da Franciele) continua igual. As frases dos passos são as mesmas dela, agora com desenho.

#### D22 — Tutorial guiado e JavaScript como extra

- **Decisão:** um tutorial que passa pelas telas de verdade (perfil → manutenção → fechar turno → resultado), destacando um ponto por vez (CA8.3). Ele começa em "Como usar" ou no convite do perfil novo.
- **JavaScript:** isso mudou a decisão "sem JavaScript" do design. O JavaScript entrou só como extra, em arquivos do próprio app, e o app funciona igual sem ele.
- **Teste mudado:** `test_pagina_nao_tem_javascript` virou `test_javascript_so_do_proprio_app_e_como_extra`: só scripts de `/static/`, com `defer`, e nenhum código escrito dentro da página.
- **Como conferimos o JavaScript:** o pytest não roda JavaScript. O tutorial foi percorrido do cadastro ao resultado num Chrome automatizado (Playwright), sem nenhum erro no console.
- **Aceita pela Franciele** em 16/12/2026. O `design.md` deixou de listar o JavaScript entre os não objetivos; a seção 4 dele já explicava a mudança.

### Alternativas do protótipo (16/12/2026)

#### D23 — Resumo da semana no histórico

- **Pergunta:** a pergunta em aberto 1 do PRD diz: "O histórico deve mostrar um resumo da semana (soma do líquido e médias), ou isso fica para depois?". O retorno da aula 4 pediu duas alternativas lado a lado.
- **Alternativas no protótipo:** os mesmos três turnos (09, 10 e 11/12/2026) nas duas telas, lado a lado em [`prototipo/historico-alternativas.html`](prototipo/historico-alternativas.html):
  - **A, só a lista** ([`historico-alternativa-a.html`](prototipo/historico-alternativa-a.html)): é o app de hoje;
  - **B, com o resumo da semana** ([`historico-alternativa-b.html`](prototipo/historico-alternativa-b.html)): um painel antes da lista, com a semana de 07/12 a 13/12, 3 turnos, R$ 386,00 de líquido, R$ 1,17 por km, R$ 24,90 por hora, 330 km e 15h30.

| | A: só a lista | B: com o resumo da semana |
|---|---|---|
| Prós | Já existe e está testada (CA6.1, CA6.4). A lista aparece inteira na primeira tela do celular. Não cria regra nova. | Responde direto "quanto sobrou na semana?", que hoje exige somar de cabeça. As médias ponderadas mostram a semana como ela foi, sem um turno curto pesar igual a um longo. |
| Contras | Para saber o total da semana, a pessoa soma os turnos sozinha. | Cria duas regras que o PRD não define: o que é "semana" (de segunda a domingo ou os últimos 7 dias) e como calcular a média (ponderada, como no protótipo, ou simples). Exige critérios novos no PRD, funções e testes no back-end e mudanças na tela. No celular, o painel empurra a lista de turnos para fora da primeira tela. |

- **Recomendação (Claude):** ficar com **A** até a apresentação e deixar **B** registrada para depois, com as duas regras já propostas: semana de segunda a domingo e médias ponderadas, que são o líquido somado dividido pelo total de km e pelo total de horas. A recomendação segue o retorno do professor de 16/12 ("nada novo sem estar na spec") e a spec, que já põe o resumo da semana em "Fica para depois".
- **Decisão (Gustavo, 16/12):** **B**, com o total do dia. Usando o app no celular, o Gustavo fez o almoço na Keeta e a janta no iFood, em dois turnos, e não achou em lugar nenhum quanto sobrou no dia. Para quem trabalha em vários turnos, o total do dia é a pergunta mais comum, e a semana vem logo depois. Por isso a recomendação de esperar não foi seguida.
- **Regras:** semana de segunda a domingo, a do turno mais recente; médias ponderadas (líquido somado ÷ km somados e ÷ horas somadas); o turno conta no dia em que começou; o total do dia só aparece quando o dia tem dois turnos ou mais.
- **Como respeitamos o "nada novo sem estar na spec":** os critérios CA6.5 a CA6.7 e a jornada J6 entraram no PRD e na spec num commit `docs` antes de qualquer teste. Depois veio o TDD de sempre: `test(historico)` vermelho e `feat(historico)` verde.
- **Aceita pela Franciele** em 17/12/2026: fica a alternativa B, com o total do dia. A recomendação do Claude (A até a apresentação) perdeu o sentido depois que B foi especificada, testada e usada no celular.
- **Atualização (Gustavo, 16/12):** depois de ver no celular, o Gustavo pediu a conta inteira no dia e na semana, e não só o líquido: "fiz R$ 100,00 em 10h, R$ 8,00 líquido por hora com R$ 2,00 de custo; quero ver também os R$ 80,00 de líquido total". O painel da semana passou a mostrar bruto − combustível − manutenção = líquido e o R$/hora e o R$/km brutos ao lado dos líquidos. O total do dia ganhou o bruto e uma página própria (CA6.10).

#### D24 — Editar e apagar turnos

- **Pergunta:** a pergunta em aberto 2 do PRD diz: "O usuário pode editar ou excluir um turno já fechado? Se puder editar, o cálculo usa o perfil da época ou o atual?". O Gustavo pediu as duas coisas em 16/12, depois de errar o ganho de um turno no celular.
- **Recalcular com qual perfil?**

| | Perfil da época (escolhida) | Perfil de hoje |
|---|---|---|
| Prós | Corrigir um valor digitado errado não muda o custo daquele dia. Mantém a premissa 6 e o CA6.2: um turno antigo continua com os valores da época. Não precisa de coluna nova, porque o turno já guarda a cópia do perfil. | Mais simples de explicar ("usa o que está no perfil"). |
| Contras | Se o erro era no próprio perfil (preço errado no dia), a edição não corrige. Fica para depois: "Recalcular com o perfil de hoje", se alguém pedir. | Um turno de semanas atrás muda de valor só porque foi editado, e o histórico deixa de bater com o que a pessoa viu na época. |

- **Apagar:** o turno sai de vez, com as corridas e os aplicativos dele, e o dia inteiro também pode ser apagado. Os dois pedem uma tela de confirmação, sem JavaScript, que mostra o que vai sumir. Não há lixeira: se apagar por engano, é preciso fechar o turno de novo.
- **Decisão (Gustavo, 16/12):** perfil da época; apagar o turno e o dia inteiro, sempre com confirmação. Critérios CA6.8 a CA6.11.
- **Aceita pela Franciele** em 17/12/2026: perfil da época na edição, e apagar o turno ou o dia sempre com confirmação. O princípio 3 da constituição foi reescrito para combinar com esta decisão (`dccb8d9`).

#### D25 — Telas em lista, meta da semana e relatório (16/12)

- **Pedido (Gustavo, 16/12):** "estou sentindo ele muito ruim de usar, as telas ficam muito poluídas". Ele mandou capturas do app de entregador do iFood como referência: a lista "Pra acompanhar", o "Financeiro" com a meta da semana e o "Relatório de ganhos" com Dia, Semana e Mês.
- **Escolhas do Gustavo:**
  - cada linha do Perfil e da Manutenção abre uma **tela própria** (e não uma sanfona na mesma página);
  - a meta da semana conta o **líquido**, que é o número que o FechaTurno existe para mostrar, e não o bruto, como no iFood;
  - "Rotas completas" virou **corridas feitas**, e "Promos" e "Gorjetas" viraram **ganho bruto** e **ganho líquido**;
  - tudo antes da apresentação, mesmo com o risco de alguma tela ficar menos polida.
- **O que aproveitamos do iFood e o que não:** a lista com uma linha por assunto, a meta com barra e o relatório em abas, sim. Mas não usamos a cor nem a marca do iFood, e as barras mostram o líquido de cada dia, não o bruto.
- **Regras novas:** a meta é opcional e fica na conta (não no perfil copiado para o turno, porque não muda a conta de um turno); o "cerca de N horas" divide o que falta pelo R$/hora líquido da semana e arredonda para cima; a semana mostrada continua sendo a do turno mais recente (D23), e as outras se escolhem pelas setas ou pela lista.
- **Critérios:** CA11.1 a CA11.5 e CA12.1 a CA12.4.
- **Testes mudados de propósito:** os que enviavam o perfil inteiro num só formulário passaram a usar a tela de cada parte; os que editavam a lista inteira de manutenção numa só tela passaram a usar a tela do item; o histórico só lista a semana escolhida.
- **Aceita pela Franciele** em 17/12/2026. O roteiro da apresentação e o teste de clique foram refeitos para as telas em lista (`71f5965`).

#### D26 — Ajustes do redesenho depois de usar (16/12)

- **Pedido (Gustavo, 16/12), ainda com o iFood como referência:**
  - no topo, só o ponto de interrogação no lugar de "Como usar";
  - na Manutenção, a explicação recolhida (abre com uma seta) e a lista só com o nome das peças; o custo fica na tela da peça;
  - sem o fundo preto nos painéis, em todas as telas, deixando só o botão "Ver relatório" colorido;
  - tirar do Histórico a lista de dias e turnos, porque o relatório já mostra isso;
  - no relatório, km rodados e horas junto de corridas, bruto e líquido, e o R$/hora e o R$/km atrás de um toque.
- **O que o Claude acrescentou, para não perder função:** a lista de turnos era o caminho para abrir um turno (editar e apagar, D24) e a página do dia (apagar o dia). Ela foi para o relatório, embaixo do detalhe, em Dia, Semana e Mês, com o total do dia como antes. O CA6.1 e o CA6.5 passaram a falar do relatório.
- **O botão do topo** continua com o nome "Como usar" para leitor de tela (`aria-label`), só sem o texto visível.
- **Testes mudados de propósito:** os que procuravam a lista de turnos e o total do dia no histórico passaram a procurá-los no relatório; os que procuravam o custo de cada peça na lista da manutenção passaram a procurá-lo na tela da peça.
- **Aceita pela Franciele** em 17/12/2026.

#### D27 — Telas centralizadas no computador (17/12)

- **Pedido (Gustavo, 17/12):** no celular está bom e não muda; no computador, as informações ficavam descentralizadas.
- **Causa:** acima de 900 px, o menu ficava colado à esquerda e o conteúdo parava em 760 px, então numa tela de 1440 px sobrava um vazio de uns 440 px só à direita.
- **Correção:** o menu (240 px) e o conteúdo (até 760 px) viraram um bloco só, centralizado, com a mesma sobra dos dois lados; o topo alinha a marca e o "?" com esse bloco. Só CSS dentro da regra de computador (`min-width: 900px`); nada muda no celular.
- **Botões da peça (Gustavo, 17/12):** na tela de uma peça da manutenção, no computador, "Remover este item" ficava embaixo de "Salvar". Agora os dois ficam lado a lado, centralizados. Os dois formulários continuam separados (salvar e remover são ações diferentes) e, no celular, tudo continua igual: "Salvar" na barra de baixo e "Remover" logo abaixo do cartão.
- **Todos os botões (Gustavo, 17/12):** no computador, os outros botões tinham tamanhos diferentes (uns esticados na largura ou na altura, outros pequenos) e ficavam encostados à esquerda. Agora todo botão de ação tem o mesmo tamanho (220 px de largura, 54 px de altura) e fica centralizado; quando há dois ou três juntos, ficam lado a lado no centro. A exceção é "Outro aplicativo", na tela de fechar turno, que continua na largura da lista porque é a linha que acrescenta um item nela. No celular, nada muda.
- **Escopo:** não é função nova. É o mesmo critério da navegação (CA1.10, S6.1), agora dizendo como o computador deve ficar. Veio com spec e teste antes, como pede o "nada novo sem estar na spec".
- **Franciele:** *a confirmar.*

### O que a IA errou e como corrigimos

1. **Dublê diferente da função real.** Enquanto `para_horario` não existia, os testes de rota usavam um dublê com a mensagem "Início: informe um horário, como 18:00". A função real diz "Início: informe o horário como 18:30". Como nenhum teste conferia essa mensagem, a diferença passaria despercebida. Corrigido no `refactor(rotas)` (`e57e0f8`): o dublê saiu e o teste de turno inválido ganhou os casos de horário e data com as mensagens reais, conferidos por mutação.
2. **Captura de tela "de celular" que não tinha 375 px.** Para conferir o visual, o Claude tirou capturas com o Chrome em modo headless e uma janela de 375 px. As telas pareciam cortadas à direita, antes e depois das mudanças. O Claude percebeu que o Windows não deixa a janela ficar tão estreita e que a página estava sendo desenhada mais larga. Corrigido pondo cada página dentro de um `iframe` de 375 px; só a partir daí as capturas serviram de evidência. A conferência final foi feita pela Franciele no DevTools.
3. **Contraste do protótipo abaixo do AA.** O protótipo, feito com o Claude, usava texto branco no botão laranja (3,05:1), um link do guia que ficava ilegível no tema escuro (3,5:1) e bordas de campo quase invisíveis (1,4:1). Ninguém tinha medido. Corrigido medindo cada par de cores nos dois temas antes de mudar (`b14488d`; decisão D9).
4. **Previsão errada no plano.** O plano marcava o C3 (guia de consumo) com ⚠, "deve passar de primeira". O teste falhou, porque o guia não estava no `perfil.html`. Mantivemos o ciclo normal, teste falhando e depois implementação.
5. **Testes que passaram de primeira.** D7, D8, E3 e E4 passaram logo ao serem escritos, porque a implementação de um passo anterior já cobria o caso. Para não ficar com teste que não prova nada, cada um foi conferido por mutação: o Claude mudou de propósito a linha protegida, mostrou o teste falhando e desfez a mudança. Isso está anotado na mensagem de cada commit.
6. **Testes de tela que passariam "no vazio".** No D5 (0 km sem veredito de km) e no D7 (sem meta, sem veredito de hora), um teste que só checasse a ausência do selo passaria mesmo sem nenhum veredito implementado. Os testes também conferem que o **outro** veredito aparece.
7. **Telefone com +55 recusado.** No N2, o Claude decidiu aceitar só DDD e número e escreveu um teste exigindo erro para "+55 11 91234-5678". No uso real, o preenchimento automático do Chrome colocou "+5511985893420", e o cadastro mostrou "Telefone: informe com DDD". Corrigido em 16/12: `para_telefone` aceita "+55" ou "55" na frente e guarda só DDD e número. Com "+" de outro país, continua dando erro. O "55" só sai quando o número tem 12 ou 13 dígitos, porque 55 também é o DDD de Santa Maria (RS). O teste antigo mudou de propósito: o caso com "+55" passou para a lista de telefones válidos.
8. **App do perfil em branco travava o turno.** A tela de fechar turno já traz uma linha para cada aplicativo do perfil (D18), mas a validação só ignorava a linha toda vazia. No uso real, o Gustavo preencheu só o iFood, e a linha do outro app, com o nome e sem ganho, deu "Aplicativo 2: Ganho: informe um número". Corrigido em 16/12: linha sem ganho e sem corridas é ignorada, mesmo com o nome. Com corridas e sem ganho, continua dando erro, porque aí a pessoa esqueceu o valor.

## Evidência

```
$ python -m pytest -q
...
519 passed in 17.45s
```

Saída de 17/12/2026, no branch `aluno/gustavo-e-franciele`, depois do commit `2b99f55 feat(layout): Salvar e Remover lado a lado na tela da peça, no computador (D27)`, num clone do branch no ambiente do Claude. Na apresentação, vale a saída ao vivo no computador da dupla.

Saída anterior no computador da Franciele, no branch `aluno/gustavo-e-franciele`, depois do commit `51cb0a3 style(estilo): passos do Como usar com número em destaque e exemplo separado` (14/12/2026). Os testes do front-end (`test_rotas.py`, `test_como_usar.py` e `test_topo.py`) somam 89. A saída anterior, de 191 testes, era do back-end, no computador do Gustavo, depois de `feat(log)`.

Conferência manual: jornadas J1 a J5 da spec no navegador (DevTools), em 375 px, nos temas claro e escuro, feita pela Franciele em 14/12/2026. Tudo certo.
