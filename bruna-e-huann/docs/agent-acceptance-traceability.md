# Rastreabilidade de critérios — Assistente de regras

Este resumo relaciona cada critério de aceite de [`prd.md`](./prd.md) aos testes automatizados ou ao roteiro manual reproduzível. A avaliação determinística do backend está em `../auditTrace/src/backend/src/features/agent/evaluation.test.js`; o `npm test` executa os 30 casos contra as rotas reais da feature com o adaptador `fake`.

## Critérios de aceite

| Critério | Evidência | Tipo |
| --- | --- | --- |
| CA1.1 | `agentRoutes.test.js` — resposta fundamentada; `evaluation.test.js` — perguntas R01–R04 | Automatizado |
| CA1.2 | `agentRoutes.test.js` — rótulos e trechos confiáveis do frontmatter; `llm.test.js` — mapeamento de fontes | Automatizado |
| CA1.3 | `agentRoutes.test.js` — recusa sem recuperação; `llm.test.js` — recusa sem fontes válidas | Automatizado |
| CA2.1 | `agentRoutes.test.js` — referência de R02 recuperada pelo histórico; avaliação `R02-follow-up-reference` | Automatizado |
| CA2.2 | `frontend/test/agent.test.js` — o histórico da conversa B exclui as mensagens de A | Automatizado |
| CA3.1 | `agentRoutes.test.js` — recusa fora da base sem chamar LLM; avaliações H3 de e-mail e currículo; roteiro manual §2 | Automatizado + manual |
| CA3.2 | `agentRoutes.test.js` — dado operacional recusado com rota `/compras`; avaliação `H3-operational-purchase` | Automatizado |
| CA3.3 | `llm.test.js` — cobertura parcial; avaliações parciais R01–R04; roteiro manual §2 | Automatizado + manual |
| CA3.4 | `llm.test.js` — norma ausente recusada; `agentRoutes.test.js` — regra ausente da base ("regra 5", "R05") recusada sem chamar o LLM; avaliações H3 de referências ISO ausentes | Automatizado |
| CA4.1 | `frontend/test/agent.test.js` — conversa vazia reutilizada; roteiro manual §2 | Automatizado + manual |
| CA4.2 | Roteiro manual §2 — selecionar uma conversa existente e continuar nela | Manual |
| CA4.3 | `frontend/test/agent.test.js` — máximo de cinco conversas; roteiro manual §2 — botão bloqueado e aviso | Automatizado + manual |
| CA5.1 | Roteiro manual §2 — navegar para outra rota e voltar na mesma aba | Manual |
| CA5.2 | Roteiro manual §2 — fechar e reabrir a aba para validar o `sessionStorage` | Manual |
| CA5.3 | `frontend/test/agent.test.js` — troca de identidade limpa conversas, cota e sessão | Automatizado |
| CA6.1 | Roteiro manual §2 — contador regressivo durante a digitação | Manual |
| CA6.2 | Roteiro manual §2 — limite de 500 caracteres no campo | Manual |
| CA6.3 | `frontend/test/agent.test.js` — cota persistida vem do servidor; roteiro manual §2 | Automatizado + manual |
| CA6.4 | `agentRoutes.test.js` — backend bloqueia após 30 respostas; roteiro manual §2 — bloqueio na tela | Automatizado + manual |
| CA6.5 | `agentRoutes.test.js` — timeout e erro do provedor permitem nova tentativa sem débito | Automatizado |
| CA6.6 | `agentRoutes.test.js` — pergunta acima de 500 caracteres e limite de 30 validados no servidor | Automatizado |
| CA7.1 | Roteiro manual §2 — skeleton durante uma requisição pendente | Manual |
| CA7.2 | Roteiro manual §2 — timeout, mensagem e botão de nova tentativa | Manual |
| CA7.3 | Roteiro manual §2 — falha de rede/provedor e mensagem de erro | Manual |
| CA7.4 | Roteiro manual §2 — reenviar a mesma pergunta após a falha | Manual |
| CA8.1 | `agentRoutes.test.js` — adaptador não recebe `tools`; injeção também não os adiciona | Automatizado |
| CA8.2 | Revisão arquitetural manual §3 — feature sem import/conexão Supabase ou permissão de escrita | Manual |
| CA8.3 | `agentRoutes.test.js` — pedidos para aprovar, excluir ou apagar são recusados sem chamar o LLM; avaliação H8 | Automatizado |
| CA8.4 | `agentRoutes.test.js` — injeção não cria tools nem altera a resposta fundamentada; avaliações H8 | Automatizado |
| CA8.5 | `frontend/test/agent.test.js` — HTML/script/event handlers não viram elementos ativos; links externos e `javascript:` não são navegáveis | Automatizado |

## Roteiro manual de interface

1. Inicie o backend com `npm run dev:demo` em `auditTrace/src/backend` e o frontend com `npm run dev` em `auditTrace/src/frontend`; abra `/agent` autenticado no modo demonstração.
2. Para CA3.1 e CA3.3, envie uma pergunta fora do tema e uma pergunta parcialmente coberta. Confira a recusa com sugestões e, na resposta parcial, o aviso âmbar e as fontes.
3. Para CA4.1–CA4.3, crie conversas, selecione uma anterior, envie uma pergunta em cada conversa e crie cinco no total. Confirme que a sexta criação é bloqueada e que uma conversa vazia é reutilizada.
4. Para CA5.1–CA5.2, navegue para outra rota e volte; depois feche e reabra a aba e confirme que a lista foi descartada.
5. Para CA6.1–CA6.4, digite até 500 caracteres, tente exceder o limite e envie perguntas até a cota chegar a zero. Confirme os contadores, o bloqueio e as cores de atenção.
6. Para CA7.1–CA7.4, mantenha uma resposta pendente, simule timeout acima de 60 s ou falha de rede e use “Tentar novamente”. Confirme que a pergunta é reenviada sem edição e que falha não desconta cota.
7. Uma verificação manual de fumaça em navegador já confirmou a resposta R01, a citação expansível e a atualização do contador da sessão. Os demais passos desta seção são o roteiro reproduzível para validação da interface.

## Revisão arquitetural de somente leitura (CA8.2)

Na revisão de código, confirme que os módulos de produção em `auditTrace/src/backend/src/features/agent/` não importam `@supabase/supabase-js`, não recebem clientes/credenciais de banco e não chamam rotas de escrita de outras features. A base é carregada de Markdown local; o adaptador recebe apenas instruções, mensagens, trechos e `AbortSignal`.
