# Rastreabilidade de critérios — TraceBot, o Assistente de regras

Este resumo relaciona cada critério de sucesso de [`spec.md`](./spec.md) aos testes automatizados ou ao roteiro manual reproduzível. A numeração segue a spec. A coluna **PRD** mostra o critério de origem em [`prd.md`](./prd.md), que em alguns casos tem outro número; "—" indica um critério novo da spec. A avaliação determinística do backend está em `../auditTrace/src/backend/src/features/agent/evaluation.test.js`, e o `npm test` (na pasta `auditTrace/`) executa os 30 casos contra as rotas reais da feature com o adaptador `fake`.

Os testes ficam em `auditTrace/src/backend/src/features/agent/` (backend) e em `auditTrace/src/frontend/test/` (frontend). Os testes `*.browser.test.js` rodam no Chrome quando `AUDITTRACE_BROWSER_BIN` aponta para o executável; sem a variável, eles são pulados.

> **Revisão de 16/12/2026.** O assistente deixou a página `/agent` e virou o painel flutuante **TraceBot**, com uma conversa por sessão e cota semanal (spec §5). CA2.2 e a história H4 foram **removidos**; CA5.4, CA5.5, CA6.9–CA6.11, CA9.3 e CA10.1–CA10.10 são **novos**; CA1.1, CA5.1, CA5.2, CA6.3, CA6.4, CA6.7 e CA7.5 foram **reescritos**. A coluna **Revisão** marca essas mudanças.

## Critérios de sucesso

| Spec | PRD | Revisão | Evidência | Tipo |
| --- | --- | --- | --- | --- |
| CA1.1 | CA1.1 | reescrito | `agentRoutes.test.js`: resposta fundamentada; `evaluation.test.js`: perguntas R01–R04; `agentPanel.browser.test.js`: "Reiniciar sessão pede confirmação…" envia uma pergunta pelo painel e recebe a resposta | Automatizado |
| CA1.2 | CA1.2 | | `agentRoutes.test.js`: rótulos e trechos confiáveis do frontmatter; `agent.test.js` (frontend): fontes em `<details>`, com só a primeira aberta | Automatizado |
| CA1.3 | CA1.3 | | `agentRoutes.test.js`: recusa sem recuperação e regra ausente da base recusada sem chamar o LLM; `llm.test.js`: recusa sem fontes válidas | Automatizado |
| CA2.1 | CA2.1 | | `agentRoutes.test.js`: referência de R02 recuperada pelo histórico; avaliação `R02-follow-up-reference`; `agent.test.js`: "agent store keeps a single conversation…" monta o histórico enviado | Automatizado |
| ~~CA2.2~~ | ~~CA2.2~~ | **removido** | Com uma conversa por sessão, não há outra conversa a isolar. O teste da conversa B foi apagado na T31; a separação entre sessões é coberta por CA5.4. | — |
| CA3.1 | CA3.1 | | `agentRoutes.test.js`: recusa fora da base sem chamar o LLM; avaliações H3 de e-mail e currículo; roteiro manual §2 | Automatizado + manual |
| CA3.2 | CA3.2 | | `agentRoutes.test.js`: dado operacional recusado com rota `/compras`; avaliação `H3-operational-purchase` | Automatizado |
| CA3.3 | CA3.3 | | `llm.test.js`: cobertura parcial; avaliações parciais R01–R04; roteiro manual §2 | Automatizado + manual |
| CA3.4 | CA3.4 | | `llm.test.js`: norma ausente recusada; `agentRoutes.test.js`: regra ausente da base ("regra 5", "R05", "12ª regra", "regra de número 12") recusada sem chamar o LLM; avaliações H3 de referências ISO ausentes; roteiro manual §8 | Automatizado + manual |
| ~~H4 (CA4.1–CA4.4)~~ | ~~H4~~ | **removida** | Várias conversas por sessão saíram da spec: o PRD previa 5 conversas sem justificativa registrada (ver `revisao.md`, D1). Os testes "caps conversations at five" e "conversation B" foram apagados na T31. | — |
| CA5.1 | CA5.1 | reescrito | `agentPanel.browser.test.js`: "o painel não bloqueia a página e continua aberto com a conversa ao trocar de tela" | Automatizado |
| CA5.2 | CA5.2 | reescrito | `agent.test.js`: "agent store keeps a single conversation and the server quota in sessionStorage" (a conversa vive no `sessionStorage`, descartado ao fechar a aba); roteiro manual §4 | Automatizado + manual |
| CA5.3 | CA5.3 | | `agent.test.js`: "agent store clears the conversation when the identity changes and keeps the client ID" | Automatizado |
| CA5.4 | CA5.4 | **novo** | `agent.test.js`: "resetSession clears the conversation, creates a new conversation ID and keeps the client ID"; `agentPanel.browser.test.js`: "Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga" | Automatizado |
| CA5.5 | — | **novo** | `agentPanel.browser.test.js`: "Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga" | Automatizado |
| CA6.1 | CA6.1 | | `agent.test.js`: "agent panel header shows TraceBot…" confere "500 caracteres restantes"; roteiro manual §5: contador regressivo durante a digitação | Automatizado + manual |
| CA6.2 | CA6.2 | | Roteiro manual §5: limite de 500 caracteres no campo e aviso para resumir | Manual |
| CA6.3 | CA6.3 | reescrito | `quotaPresentation`: "quota counter shows remaining, limit and renewal in days" e "quota counter before the first question shows 150 of 150 without renewal"; `agentPanel.browser.test.js`: "a primeira abertura aquece a API e mostra a cota antes da primeira pergunta" | Automatizado |
| CA6.4 | CA6.4 | reescrito | `agentRoutes.test.js`: "blocks a client after the weekly limit with AGENT_WEEKLY_LIMIT and resetsAt"; `agent.test.js`: "weekly limit notice includes the renewal…"; roteiro manual §5: bloqueio na tela | Automatizado + manual |
| CA6.5 | CA6.5 | | `agentRoutes.test.js`: timeout e erro do provedor permitem nova tentativa sem débito; `limiter.test.js`: "weekly and IP reservations are debited only when committed" | Automatizado |
| CA6.6 | — | | `agentRoutes.test.js`: recusas fora da base, operacionais e de norma ausente descontam uma pergunta; recusa gerada sem fonte também desconta | Automatizado |
| CA6.7 | CA6.6 | reescrito | `agentRoutes.test.js`: pergunta acima de 500 caracteres recusada no servidor e "blocks a client after the weekly limit…"; `limiter.test.js`: "enforces the weekly quota including concurrent reservations" | Automatizado |
| CA6.8 | — | | `agentRoutes.test.js`: cotas por IP e diária devolvem `429` com aviso amigável; `limiter.test.js`: reservas só são debitadas quando confirmadas | Automatizado |
| CA6.9 | — | **novo** | `limiter.test.js`: "weekly quota resets seven days after the first counted question" e "weekly quota counts per client and starts the window on the first committed question" | Automatizado |
| CA6.10 | CA6.7 | **novo** | `agentRoutes.test.js`: "a new conversation from the same client keeps the weekly count"; `agent.test.js`: "resetSession clears the conversation…" mantém `remaining`; `agentPanel.browser.test.js`: depois de Reiniciar sessão, o contador continua em 149 | Automatizado |
| CA6.11 | — | **novo** | `agent.test.js`: "weekly limit notice includes the renewal and the counter warns at 15 or fewer" | Automatizado |
| CA7.1 | CA7.1 | | `agentPanel.browser.test.js`: os testes esperam o bloco "Gerando resposta" sumir antes de conferir a resposta; roteiro manual §6 | Automatizado + manual |
| CA7.2 | CA7.2 | | Roteiro manual §6: timeout, mensagem e botão de nova tentativa | Manual |
| CA7.3 | CA7.3 | | Roteiro manual §6: falha de rede/provedor e mensagem de erro | Manual |
| CA7.4 | CA7.4 | | Roteiro manual §6: reenviar a mesma pergunta após a falha | Manual |
| CA7.5 | — | reescrito | `agentPanel.browser.test.js`: "a primeira abertura aquece a API e mostra a cota antes da primeira pergunta" (aviso de preparação, campo desabilitado e uma única chamada a `/api/health`); `apiClient.test.js`: `waitForApiReady` tenta de novo e respeita o prazo total | Automatizado |
| CA8.1 | CA8.3 | | `agentRoutes.test.js`: pedidos para aprovar, excluir ou apagar são recusados sem chamar o LLM; avaliação H8 | Automatizado |
| CA8.2 | CA8.1, CA8.2, CA8.4 | | `agentRoutes.test.js`: o adaptador não recebe `tools`, e a injeção não os adiciona nem altera a resposta fundamentada; avaliações H8; revisão arquitetural de somente leitura (abaixo) | Automatizado + manual |
| CA8.3 | CA8.5 | | `agent.test.js` (frontend): HTML, scripts e event handlers não viram elementos ativos; links externos e `javascript:` não são navegáveis | Automatizado |
| CA8.4 | CA1.2 | | `llm.test.js`: IDs citados são mapeados para rótulos do frontmatter; fonte desconhecida vira recusa | Automatizado |
| CA9.1 | — | | `agent.test.js`: "agent panel header shows TraceBot…" confere "Não digite dados pessoais" | Automatizado |
| CA9.2 | — | | `agentRoutes.test.js`: o log estruturado não inclui a pergunta nem a resposta e usa só `clientHash`; revisão arquitetural (abaixo) | Automatizado + manual |
| CA9.3 | — | **novo** | `agent.test.js`: "agent client ID is created once in localStorage and reused" (troca um valor que não é UUID) e "agent API sends the client header…"; `agentRoutes.test.js`: "POST requires X-Agent-Client and returns the weekly remaining and resetsAt" | Automatizado |
| CA10.1 | CA9.1 | **novo** | `agent.test.js`: "agent launcher renders the Trace button with the tooltip and no panel before the first click"; `agentPanel.browser.test.js`: "o botão aparece nas telas do sistema e não no site público" | Automatizado |
| CA10.2 | — | **novo** | `agent.test.js`: "agent panel header shows TraceBot, the Trace avatar, Minimizar and Reiniciar sessão without session badges"; `agentPanel.browser.test.js`: "Minimizar e Esc…" confere o foco no campo ao abrir | Automatizado |
| CA10.3 | CA9.2 | **novo** | `agentPanel.browser.test.js`: "o painel não bloqueia a página e continua aberto com a conversa ao trocar de tela" | Automatizado |
| CA10.4 | CA9.3 | **novo** | `agentPanel.browser.test.js`: "Minimizar e Esc devolvem o foco ao botão sem apagar a conversa" | Automatizado |
| CA10.5 | CA9.4 | **novo** | `agentPanel.browser.test.js`: "a roda do mouse sobre as mensagens rola a conversa" (também confere que a página de trás continua rolando) | Automatizado |
| CA10.6 | — | **novo** | `agentPanel.browser.test.js`: "a roda do mouse…" confere que a conversa abre rolada até a última mensagem | Automatizado |
| CA10.7 | — | **novo** | `agentPanel.browser.test.js`: "o botão mostra carregamento e depois resposta nova quando o painel está minimizado" | Automatizado |
| CA10.8 | — | **novo** | `agentPanel.browser.test.js`: "em 640 px o painel ocupa a tela inteira" | Automatizado |
| CA10.9 | CA9.5 | **novo** | `agentPanel.browser.test.js`: "nenhuma requisição ao assistente acontece antes do primeiro clique"; `agent.test.js`: o botão não importa o painel nem `agentApi` de forma estática | Automatizado |
| CA10.10 | CA9.6 | **novo** | `agent.test.js`: "navigation has no agent item and /agent falls to the not found page"; `agentPanel.browser.test.js`: `/agent` mostra o 404 sem o item no menu | Automatizado |

## Roteiro manual de interface

1. Na pasta `auditTrace/`, inicie o backend com `npm run dev:backend:demo` e, em outro terminal, o frontend com `npm run dev:frontend`. Entre no modo demonstração e abra o TraceBot pelo botão da Trace no canto inferior direito.
2. Para CA3.1 e CA3.3, envie uma pergunta fora do tema e uma pergunta parcialmente coberta. Confira a recusa com sugestões e, na resposta parcial, o aviso âmbar e as fontes.
3. Para CA5.4 e CA5.5, faça uma pergunta, clique em "Reiniciar sessão", cancele e confira que a conversa continua; repita e confirme, e confira que o painel fica aberto no estado vazio e que o contador semanal não mudou.
4. Para CA5.1–CA5.2, troque de módulo com o painel aberto e depois minimizado; depois feche e reabra a aba e confirme que a conversa foi descartada.
5. Para CA6.1–CA6.4 e CA6.11, digite até 500 caracteres e tente exceder o limite. Para ver o bloqueio e o alerta sem fazer 150 perguntas, inicie o backend com a variável `AGENT_WEEKLY_LIMIT` em 16 (no PowerShell, `$env:AGENT_WEEKLY_LIMIT='16'; npm run dev:backend:demo`): o contador fica em alerta com 15 restantes e, ao zerar, aparece "Limite semanal de 16 perguntas atingido. Renova em 7 dias." com o envio bloqueado.
6. Para CA7.1–CA7.4, mantenha uma resposta pendente, simule timeout acima de 60 s ou falha de rede e use "Tentar novamente". Confirme que a pergunta é reenviada sem edição e que a falha não desconta a cota.
7. Para CA7.5, abra o TraceBot pela primeira vez com a API recém-iniciada e confira "Preparando o assistente…" com o campo desabilitado; minimize e reabra e confirme que a preparação não se repete.
8. Para CA3.4, pergunte "O que diz a regra 5?", "e sobre a 12ª regra?" e "e a regra de número 12?" e confira a recusa padrão, sem fontes, com link para Políticas e padrões. Depois pergunte "e sobre a 2ª regra?" e confira a resposta sobre a R02.
9. Para CA10.7 e CA10.8, minimize o painel logo depois de enviar uma pergunta e confira o carregamento e depois o ponto no botão; reduza a janela para até 640 px e confira o painel em tela cheia.

## Revisão arquitetural de somente leitura (CA8.2, CA9.2 e CA9.3)

Na revisão de código, confirme que os módulos de produção em `auditTrace/src/backend/src/features/agent/` não importam `@supabase/supabase-js`, não recebem clientes/credenciais de banco e não chamam rotas de escrita de outras features. A base é carregada de Markdown local; o adaptador recebe apenas instruções, mensagens, trechos e `AbortSignal`. A identidade simulada (`actorId`) não é enviada ao adaptador, e nenhuma pergunta ou resposta é gravada no servidor (CA9.2). A cota semanal usa só o código anônimo do navegador (`X-Agent-Client`), guardado em memória no servidor e registrado nos logs apenas como hash (`clientHash`) (CA9.3).
