# Especificação de interface do Assistente de regras (/agent)

14/12/2026 · Huann Almeida

## Visão geral

O protótipo da rota `/agent` mostra, em 13 pranchetas de desktop (1440 × 900), como o Assistente de regras responde dúvidas sobre as regras R01 a R04 sem nenhuma ação de escrita no sistema. Ele cobre o fluxo pedido na Aula 04, os sete estados exigidos, dois estados acrescentados depois e a escolha entre duas alternativas para uma pergunta em aberto do [PRD](../prd.md).

- **Design:** [Protótipo /agent — Assistente de regras](https://claude.ai/artifact/JtyZuFP7Nb2qgQ2XFPKCxB) (referência secundária)
- **Prints versionados:** [Índice das telas reais](script/capturas/telas/README.md). O protótipo do Claude Design é uma referência secundária; os links abaixo apontam para as telas reais quando os prints forem gerados.
- **Visual:** usa a identidade real do AuditTrace (azul `#140C87`, ciano e lima; Manrope nos títulos e Inter no texto), o cabeçalho, o menu lateral e a mascote Trace.
- **Componentes de referência:** Button, Badge, Card, Input, Skeleton, EmptyState e PageHeader, de `src/frontend/src/shared/components`, redesenhados com os mesmos estilos.

| Linha da tela | Pranchetas | Interação |
| --- | --- | --- |
| Fluxo principal | 1 a 4 | A prancheta 1 é clicável do início ao fim; as outras mostram cada etapa parada |
| Estados de carregamento, falha e limite | 5 a 11 | Cada uma abre já no estado; os botões de nova tentativa funcionam |
| Formato da citação | Alternativas A e B | Comparação que levou à escolha da B, usada no resto do protótipo |

Para ver erro ou timeout dentro do fluxo clicável, mude a opção **falha** nos Tweaks da prancheta 1. A nova tentativa sempre funciona.

### Prints das pranchetas

| Prancheta | Print da tela real |
| --- | --- |
| Nenhuma conversa ainda | [01-vazio.png](script/capturas/telas/01-vazio.png) |
| Carregando resposta | [02-carregando.png](script/capturas/telas/02-carregando.png) |
| Resposta sobre R01 com fonte | [03-resposta-r01.png](script/capturas/telas/03-resposta-r01.png) |
| Pergunta de acompanhamento | [04-acompanhamento.png](script/capturas/telas/04-acompanhamento.png) |
| Erro e nova tentativa | [05-erro.png](script/capturas/telas/05-erro.png) |
| Timeout de 60 s | [06-timeout.png](script/capturas/telas/06-timeout.png) |
| Pergunta fora da base | [07-fora-da-base.png](script/capturas/telas/07-fora-da-base.png) |
| Limite de 500 caracteres | [08-limite-500.png](script/capturas/telas/08-limite-500.png) |
| Limite de 30 perguntas | [09-limite-30.png](script/capturas/telas/09-limite-30.png) |
| Resposta parcial e norma ausente | [10-parcial-e-norma-ausente.png](script/capturas/telas/10-parcial-e-norma-ausente.png) |
| Cold start | [11-cold-start.png](script/capturas/telas/11-cold-start.png) |
| Alternativa A: fonte no rodapé | [A-fonte-rodape.png](script/capturas/telas/A-fonte-rodape.png) |
| Alternativa B: trecho expansível | [B-trecho-expansivel.png](script/capturas/telas/B-trecho-expansivel.png) |

> **Comparação visual:** pendente até Huann gerar os 13 arquivos (C12). Depois, registrar nesta especificação as diferenças encontradas em cada prancheta ou declarar que não há diferenças.

## Estrutura da tela

A tela fica dentro do layout logado do AuditTrace e se divide em quatro regiões, da esquerda para a direita e de cima para baixo.

1. **Shell do AuditTrace:** cabeçalho com logo, notificações e identidade demonstrativa (Rafael Almeida, Aprovador, USR-003). O menu lateral ganha o item **Assistente de regras**, ativo, dentro do grupo Governança e riscos.
2. **Cabeçalho da página:** trilha "Governança e riscos › Assistente de regras", título, uma linha de descrição e dois selos: **Somente leitura** e **Base: regras R01 a R04 e ISO/IEC 27001:2022**.
3. **Painel de conversas (280 px):** título com contador "N de 5", botão **Nova conversa**, lista das conversas da sessão (a mais recente no topo, com o número de perguntas) e o aviso de que as conversas são descartadas ao fechar a aba ou trocar de identidade.
4. **Conversa atual:** cabeçalho com o título da conversa; área de mensagens com rolagem, que desce sozinha para a última mensagem; e o campo de pergunta fixo no rodapé.

O campo de pergunta reúne a caixa de texto (3 linhas, até 500 caracteres), o botão **Enviar**, o aviso para não digitar dados pessoais e os dois contadores: caracteres restantes e perguntas restantes na sessão.

### Mensagens

| Tipo | Aparência |
| --- | --- |
| Pergunta da pessoa | Balão azul `#140C87` alinhado à direita, texto branco |
| Resposta | Cartão branco à esquerda, com o símbolo do AuditTrace, parágrafos, lista com rótulos em negrito e bloco de fontes |
| Carregando | Cartão com aviso de até 60 s e linhas de skeleton no lugar do texto e da fonte |
| Erro | Cartão vermelho-claro com ícone de alerta e botão **Tentar novamente** |
| Timeout | Cartão amarelo-claro com ícone de relógio e botão **Tentar novamente** |
| Recusa | Cartão branco com ícone de ajuda, explicação e sugestões de pergunta ou link para o módulo certo |
| Resposta parcial | Cartão de resposta com aviso âmbar "Parte da pergunta está fora da base" entre o texto e a fonte |

## Fluxo principal

O fluxo vai de uma conversa vazia a uma resposta sobre a R01 com a fonte citada e, depois, a uma pergunta de acompanhamento que usa o contexto da conversa (pranchetas 1 a 4).

1. **Nenhuma conversa ainda (prancheta 1).** A área de mensagens mostra a Trace, o título "Pergunte sobre as regras de auditoria", o que o assistente faz e não faz e quatro perguntas sugeridas: "O que é R01 e quando ela é disparada?", "O que é a R02?", "Quando um fornecedor aparece na R03?" e "Como a R04 encontra riscos indiretos?".
2. **Pergunta sobre a R01.** A pessoa clica na sugestão ou digita e clica em **Enviar**. A pergunta vira um balão, a conversa ganha esse título no painel e o campo de texto é limpo.
3. **Carregando (prancheta 2).** Aparece o cartão com skeleton e o aviso "Pode levar até 60 s". O envio fica bloqueado até a resposta chegar.
4. **Resposta com fonte (prancheta 3).** A resposta explica o que a R01 faz, quando dispara, o que acontece e que o histórico é mantido. Abaixo vem a fonte **R01: Alteração de valor após aprovação, em cartão aberto com o trecho da base de regras,** e a sugestão de acompanhamento. O contador passa a "29 de 30 perguntas restantes".
5. **Acompanhamento (prancheta 4).** A pessoa pergunta "E a aprovação anterior some do histórico?" sem repetir a regra. O assistente entende que se trata da R01, responde que a aprovação continua registrada e cita a mesma fonte. O contador vai a 28.

No protótipo clicável, a resposta depende do texto: uma pergunta que cita R01 a R04 recebe a explicação daquela regra; uma pergunta sem regra recebe o acompanhamento da última regra discutida; pedidos fora do tema ou sobre dados operacionais recebem a recusa.

## Estados da interface

Os sete estados pedidos e dois acrescentados depois aparecem cada um em sua prancheta; em todos eles, falhas não descontam perguntas do limite.

| Estado | Prancheta | O que a pessoa vê | Ação disponível |
| --- | --- | --- | --- |
| Nenhuma conversa ainda | 1 | Trace, explicação curta do escopo e quatro perguntas sugeridas | Clicar numa sugestão ou digitar |
| Carregando resposta | 2 | Skeleton no lugar do texto e da fonte, com "Pode levar até 60 s" | Nenhuma; envio bloqueado |
| Erro e nova tentativa | 5 | "Não foi possível gerar a resposta", aviso de que a pergunta não foi descontada | **Tentar novamente**, que reenvia a mesma pergunta |
| Timeout de 60 s | 6 | "Sem resposta em 60 segundos", possível inicialização do ambiente, pergunta não descontada e o texto que será reenviado | **Tentar novamente** |
| Pergunta fora da base | 7 | Duas recusas: fora do tema ("Me ajuda a escrever um e-mail..."), com três sugestões; e dado operacional ("Qual o status da compra #12?"), com link para Compras | Clicar numa sugestão ou abrir o módulo Compras |
| Limite de 500 caracteres | 8 | Campo com borda vermelha, "0 caracteres restantes" e "Você chegou ao limite de 500 caracteres. Resuma a pergunta para continuar." | Editar o texto; o campo não aceita mais caracteres |
| Limite de 30 perguntas | 9 | Faixa "Você usou as 30 perguntas desta sessão", campo desabilitado, "0 de 30 perguntas restantes" em vermelho | Ler as três conversas da sessão; envio bloqueado |
| Resposta parcial e norma fora da base | 10 | "O que diz o controle A.8.24 da ISO?" recebe "Esse conteúdo não está na base de regras", com os controles que a base cita. Depois, uma pergunta sobre faixa de valor e aprovador substituto na R02 recebe só o que a base sustenta, o aviso "Parte da pergunta está fora da base" e a fonte R02 | Abrir o trecho da fonte ou clicar numa sugestão |
| Espera de cold start | 11 | Trace, "Preparando o assistente", aviso de até 75 s na primeira visita e barra de progresso; campo desabilitado com "Aguarde o assistente ficar pronto" | Nenhuma; o campo é liberado quando a API responde |

No estado de timeout, o protótipo simula os 60 s com cerca de 3 s de espera, para não travar a demonstração.

## Limites e contadores

Os três limites do PRD ficam visíveis o tempo todo e mudam de cor perto do fim.

| Limite | Onde aparece | Normal | Atenção | Atingido |
| --- | --- | --- | --- | --- |
| 500 caracteres por pergunta | Abaixo do campo: "N caracteres restantes" | Cinza | Âmbar a partir de 50 restantes | Vermelho, borda do campo vermelha e mensagem de limite |
| 30 perguntas por sessão | Abaixo do campo: "N de 30 perguntas restantes" | Cinza | Âmbar a partir de 5 restantes | Vermelho, faixa de bloqueio e campo desabilitado |
| 5 conversas por sessão | Painel de conversas: "N de 5" | Selo neutro | — | Botão **Nova conversa** desabilitado e aviso "Limite de 5 conversas por sessão atingido" |

Só respostas e recusas descontam uma pergunta, porque a recusa também chega ao backend e pode acionar o LLM. Erro e timeout não descontam, e o texto do cartão diz isso à pessoa. Se já existe uma conversa vazia, **Nova conversa** apenas a seleciona, em vez de criar outra.

## Formato da citação: alternativa B

A dupla escolheu a **alternativa B, trecho expansível**: a pessoa confere a resposta sem sair da conversa, o que atende ao objetivo de respostas verificáveis do PRD.

O design compara duas respostas à pergunta 5 do PRD, que pergunta se a fonte aparece como texto ao final da resposta, como link para Políticas e padrões ou como trecho expansível do documento. As duas usam a mesma conversa sobre a R02, em que a última resposta tem duas fontes: a regra R02 e as referências da ISO/IEC 27001:2022.

|  | Alternativa A: fonte no rodapé | Alternativa B: trecho expansível (escolhida) |
| --- | --- | --- |
| Como aparece | Rótulo "Fonte" e um selo por fonte ("R02 · ISO A.5.3"), mais o link "Ver em Políticas e padrões" | Um cartão por fonte com nome, selo e seta; aberto, mostra o "Trecho da base de regras" entre aspas e o link "Abrir em Políticas e padrões" |
| Estado inicial | Sempre visível | A primeira fonte da última resposta vem aberta; as outras, fechadas |
| Espaço na conversa | Uma linha por resposta | Uma linha por fonte fechada; várias linhas por fonte aberta |
| Como conferir a resposta | Sai da conversa e abre Políticas e padrões | Lê o trecho exato sem sair da conversa |
| Ligação com o design doc | Usa só `sources[{id, title, route}]` | Precisa também do texto do trecho em `sources[]` |

As pranchetas 1 a 11 usam a alternativa B. A opção **citation** nos Tweaks da prancheta 1 volta para a A, se for preciso comparar de novo.

## Somente leitura na interface

Nenhuma tela tem ação que altere dados do AuditTrace; os únicos controles enviam perguntas, repetem uma pergunta, trocam de conversa ou navegam para outro módulo.

**Controles que existem**

- Enviar pergunta, clicar numa sugestão e **Tentar novamente**.
- **Nova conversa** e seleção de conversa, que só mudam o estado local da sessão.
- Links de navegação: **Ver em Políticas e padrões**, **Abrir em Políticas e padrões** e **Abrir o módulo Compras**.

**Deixados de fora de propósito**

- Aprovar, rejeitar, editar ou excluir qualquer registro, mesmo quando a pessoa pede isso ao assistente.
- Avaliar resposta (polegar para cima ou para baixo), que geraria um registro no servidor.
- Excluir conversa: as conversas somem sozinhas ao fim da sessão.
- Exibir dados operacionais na resposta. O pedido "Qual o status da compra #12?" recebe uma recusa e um link para Compras.

A tela reforça o limite em três pontos: o selo **Somente leitura** no cabeçalho, a linha "Não consulto compras, alertas, fornecedores nem a trilha de auditoria" no estado vazio e o aviso "O assistente só lê a base de regras e não altera nada no sistema" abaixo do campo.

## Rastreabilidade com o PRD

Seis das oito histórias do PRD estão cobertas pelas pranchetas; H5 está parcial, e H8 depende sobretudo de garantias técnicas que não aparecem na tela.

| História | Critérios na tela | Pranchetas | Cobertura | Observação |
| --- | --- | --- | --- | --- |
| H1 Perguntar sobre uma regra | CA1.1, CA1.2 | 3, 4 | Coberto | CA1.3 (não afirmar nada sem fonte) é validação no servidor |
| H2 Perguntas de acompanhamento | CA2.1, CA2.2 | 4, 9, A e B | Coberto | As alternativas usam o exemplo do PRD: "E qual a referência ISO dela?" responde A.5.3 |
| H3 Pergunta fora da base | CA3.1 a CA3.4 | 7, 10 | Coberto | CA3.3 e CA3.4 aparecem na prancheta 10 |
| H4 Várias conversas | CA4.1, CA4.2, CA4.3 | 1, 9 | Coberto | O limite de 5 conversas só aparece no fluxo clicável |
| H5 Histórico restrito à sessão | CA5.1, CA5.2, CA5.3 | Todas | Parcial | A tela só mostra o aviso; o descarte é comportamento, não estado visual |
| H6 Limites visíveis | CA6.1 a CA6.5 | 5, 6, 8, 9 | Coberto | CA6.6 (validação no backend) fica fora da interface |
| H7 Carregamento, falha e nova tentativa | CA7.1 a CA7.4 | 2, 5, 6, 11 | Coberto | Inclui a espera de cold start; timeout simulado com cerca de 3 s |
| H8 Garantia de somente leitura | CA8.3, CA8.5 | 7 e todas | Garantia técnica | CA8.1, CA8.2 e CA8.4 dependem da arquitetura; a tela não oferece escrita |

## Decisões de interface

Os pontos de interface estão fechados: a dupla confirmou o formato da citação e a regra das recusas em 14/12/2026, e as demais decisões foram assumidas no protótipo.

**Decisões**

- **Formato da citação:** alternativa B, trecho expansível (confirmada pela dupla). Era a pergunta 5 do PRD, a que mais muda a tela.
- **Lugar no menu:** item "Assistente de regras" no grupo Governança e riscos, só na área logada. Isso responde em parte à pergunta 9.
- **Recusas contam como pergunta:** cada recusa desconta do limite de 30 (confirmado pela dupla), porque também chega ao backend e pode acionar o LLM; falhas não descontam.
- **Perguntas sugeridas fixas:** quatro sugestões no estado vazio, uma por regra, e três nas recusas.
- **Tempos simulados:** a resposta chega em cerca de 1,6 s e o timeout aparece em cerca de 3 s, no lugar dos 60 s; a espera de cold start aparece parada, sem contagem real.
- **Componentes:** redesenhados com os estilos do código do AuditTrace, não importados do React.
- **Resposta parcial e norma ausente:** o aviso âmbar fica dentro da resposta, antes da fonte, e cita só o trecho que a base sustenta; uma norma fora da base vira recusa que lista os controles da base, sem resposta de conhecimento geral.
- **Cold start:** a tela "Preparando o assistente" ocupa o lugar do estado vazio, com o campo bloqueado e o aviso de até 75 s. O design doc prevê reaproveitar `apiReadiness.js`; se a espera passar do prazo, valem os botões que o AuditTrace já usa (Tentar novamente e Abrir modo demonstração).

Não há pontos de interface em aberto. As perguntas 1 a 4, 6 e 7 do PRD são técnicas e continuam no design doc.

## Teste de clique

**Participantes:** [PERGUNTA: nomes das pessoas da outra dupla que fizeram o teste de clique].

**Data:** [PERGUNTA: data do teste de clique].

O fluxo principal do Assistente foi relatado como concluído sem travar na interface. No teste, a pergunta sobre a “regra 5” recebeu uma resposta sobre R04. Como a regra 5 não existe na base, o comportamento esperado pelo **CA3.4** é informar que o conteúdo não está na base, sem responder sobre outra regra.

**Status: Pendente.** Confirmar os participantes e a data do teste e corrigir ou validar a resposta sobre a regra 5 antes de encerrar este item.
