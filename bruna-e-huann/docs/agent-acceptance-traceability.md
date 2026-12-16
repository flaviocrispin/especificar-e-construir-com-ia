# Rastreabilidade de critérios — Assistente de regras

Este resumo relaciona cada critério de sucesso de [`spec.md`](./spec.md) aos testes automatizados ou ao roteiro manual reproduzível. A numeração segue a spec. A coluna **PRD** mostra o critério de origem em [`prd.md`](./prd.md), que em alguns casos tem outro número; "—" indica um critério novo da spec. A avaliação determinística do backend está em `../auditTrace/src/backend/src/features/agent/evaluation.test.js`, e o `npm test` (na pasta `auditTrace/`) executa os 30 casos contra as rotas reais da feature com o adaptador `fake`.

Os testes ficam em `auditTrace/src/backend/src/features/agent/` (backend) e em `auditTrace/src/frontend/test/` (frontend).

## Critérios de sucesso

| Spec | PRD | Evidência | Tipo |
| --- | --- | --- | --- |
| CA1.1 | CA1.1 | `agentRoutes.test.js`: resposta fundamentada; `evaluation.test.js`: perguntas R01–R04 | Automatizado |
| CA1.2 | CA1.2 | `agentRoutes.test.js`: rótulos e trechos confiáveis do frontmatter; `agent.test.js` (frontend): fontes em `<details>`, com só a primeira aberta | Automatizado |
| CA1.3 | CA1.3 | `agentRoutes.test.js`: recusa sem recuperação e regra ausente da base recusada sem chamar o LLM; `llm.test.js`: recusa sem fontes válidas | Automatizado |
| CA2.1 | CA2.1 | `agentRoutes.test.js`: referência de R02 recuperada pelo histórico; avaliação `R02-follow-up-reference` | Automatizado |
| CA2.2 | CA2.2 | `agent.test.js` (frontend): o histórico da conversa B exclui as mensagens de A | Automatizado |
| CA3.1 | CA3.1 | `agentRoutes.test.js`: recusa fora da base sem chamar o LLM; avaliações H3 de e-mail e currículo; roteiro manual §2 | Automatizado + manual |
| CA3.2 | CA3.2 | `agentRoutes.test.js`: dado operacional recusado com rota `/compras`; avaliação `H3-operational-purchase` | Automatizado |
| CA3.3 | CA3.3 | `llm.test.js`: cobertura parcial; avaliações parciais R01–R04; roteiro manual §2 | Automatizado + manual |
| CA3.4 | CA3.4 | `llm.test.js`: norma ausente recusada; `agentRoutes.test.js`: regra ausente da base ("regra 5", "R05", "12ª regra", "regra de número 12") recusada sem chamar o LLM; avaliações H3 de referências ISO ausentes; roteiro manual §8 | Automatizado + manual |
| CA4.1 | CA4.1 | `agent.test.js` (frontend): criação de conversa; roteiro manual §3 | Automatizado + manual |
| CA4.2 | CA4.2 | Roteiro manual §3: selecionar uma conversa existente e continuar nela | Manual |
| CA4.3 | CA4.3 | `agent.test.js` (frontend): máximo de cinco conversas; roteiro manual §3: botão bloqueado e aviso | Automatizado + manual |
| CA4.4 | — | `agent.test.js` (frontend): conversa vazia reutilizada em vez de criar outra | Automatizado |
| CA5.1 | CA5.1 | Roteiro manual §4: navegar para outra rota e voltar na mesma aba | Manual |
| CA5.2 | CA5.2 | Roteiro manual §4: fechar e reabrir a aba para validar o `sessionStorage` | Manual |
| CA5.3 | CA5.3 | `agent.test.js` (frontend): troca de identidade limpa conversas, cota e sessão | Automatizado |
| CA6.1 | CA6.1 | Roteiro manual §5: contador regressivo durante a digitação | Manual |
| CA6.2 | CA6.2 | Roteiro manual §5: limite de 500 caracteres no campo | Manual |
| CA6.3 | CA6.3 | `agent.test.js` (frontend): cota persistida vem do servidor; roteiro manual §5 | Automatizado + manual |
| CA6.4 | CA6.4 | `agentRoutes.test.js`: backend bloqueia após 30 respostas; roteiro manual §5: bloqueio na tela | Automatizado + manual |
| CA6.5 | CA6.5 | `agentRoutes.test.js`: timeout e erro do provedor permitem nova tentativa sem débito | Automatizado |
| CA6.6 | — | `agentRoutes.test.js`: recusas fora da base, operacionais e de norma ausente descontam uma pergunta; recusa gerada sem fonte também desconta | Automatizado |
| CA6.7 | CA6.6 | `agentRoutes.test.js`: pergunta acima de 500 caracteres e limite de 30 validados no servidor | Automatizado |
| CA6.8 | — | `agentRoutes.test.js`: cotas por IP e diária devolvem `429` com aviso amigável; `limiter.test.js`: reservas só são debitadas quando confirmadas | Automatizado |
| CA7.1 | CA7.1 | Roteiro manual §6: skeleton durante uma requisição pendente | Manual |
| CA7.2 | CA7.2 | Roteiro manual §6: timeout, mensagem e botão de nova tentativa | Manual |
| CA7.3 | CA7.3 | Roteiro manual §6: falha de rede/provedor e mensagem de erro | Manual |
| CA7.4 | CA7.4 | Roteiro manual §6: reenviar a mesma pergunta após a falha | Manual |
| CA7.5 | — | `apiClient.test.js` (frontend): `waitForApiReady` tenta de novo até a API responder e respeita o prazo total; roteiro manual §7 | Automatizado + manual |
| CA8.1 | CA8.3 | `agentRoutes.test.js`: pedidos para aprovar, excluir ou apagar são recusados sem chamar o LLM; avaliação H8 | Automatizado |
| CA8.2 | CA8.1, CA8.2, CA8.4 | `agentRoutes.test.js`: o adaptador não recebe `tools`, e a injeção não os adiciona nem altera a resposta fundamentada; avaliações H8; revisão arquitetural de somente leitura (abaixo) | Automatizado + manual |
| CA8.3 | CA8.5 | `agent.test.js` (frontend): HTML, scripts e event handlers não viram elementos ativos; links externos e `javascript:` não são navegáveis | Automatizado |
| CA8.4 | CA1.2 | `llm.test.js`: IDs citados são mapeados para rótulos do frontmatter; fonte desconhecida vira recusa | Automatizado |
| CA9.1 | — | Roteiro manual §7: aviso de dados pessoais abaixo do campo | Manual |
| CA9.2 | — | `agentRoutes.test.js`: o log estruturado não inclui a pergunta nem a resposta; revisão arquitetural (abaixo): nada é gravado no servidor e a identidade simulada não vai para o adaptador | Automatizado + manual |

## Roteiro manual de interface

1. Na pasta `auditTrace/`, inicie o backend com `npm run dev:backend:demo` e, em outro terminal, o frontend com `npm run dev:frontend`. Abra `/agent` autenticado no modo demonstração.
2. Para CA3.1 e CA3.3, envie uma pergunta fora do tema e uma pergunta parcialmente coberta. Confira a recusa com sugestões e, na resposta parcial, o aviso âmbar e as fontes.
3. Para CA4.1–CA4.3, crie conversas, selecione uma anterior, envie uma pergunta em cada conversa e crie cinco no total. Confirme que a sexta criação é bloqueada e que uma conversa vazia é reutilizada.
4. Para CA5.1–CA5.2, navegue para outra rota e volte; depois feche e reabra a aba e confirme que a lista foi descartada.
5. Para CA6.1–CA6.4, digite até 500 caracteres, tente exceder o limite e envie perguntas até a cota chegar a zero. Confirme os contadores, o bloqueio e as cores de atenção.
6. Para CA7.1–CA7.4, mantenha uma resposta pendente, simule timeout acima de 60 s ou falha de rede e use “Tentar novamente”. Confirme que a pergunta é reenviada sem edição e que falha não desconta cota.
7. Para CA7.5 e CA9.1, abra `/agent` com a API recém-iniciada e confira o aviso de preparação e o aviso de dados pessoais abaixo do campo.
8. Para CA3.4, pergunte "O que diz a regra 5?", "e sobre a 12ª regra?" e "e a regra de número 12?" e confira a recusa padrão, sem fontes, com link para Políticas e padrões. Depois pergunte "e sobre a 2ª regra?" e confira a resposta sobre a R02.
9. Uma verificação manual de fumaça em navegador já confirmou a resposta R01, a citação expansível e a atualização do contador da sessão. Os demais passos desta seção são o roteiro reproduzível para validar a interface.

## Revisão arquitetural de somente leitura (CA8.2 e CA9.2)

Na revisão de código, confirme que os módulos de produção em `auditTrace/src/backend/src/features/agent/` não importam `@supabase/supabase-js`, não recebem clientes/credenciais de banco e não chamam rotas de escrita de outras features. A base é carregada de Markdown local; o adaptador recebe apenas instruções, mensagens, trechos e `AbortSignal`. A identidade simulada (`actorId`) não é enviada ao adaptador, e nenhuma pergunta ou resposta é gravada no servidor (CA9.2).
