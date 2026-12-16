# Prints das telas do Assistente de regras

Os prints representam a tela real do AuditTrace em cada estado. Todos são PNGs de 1440 × 900. A especificação de interface detalha as pranchetas e suas interações.

| # | Print | Descrição |
| --- | --- | --- |
| 1 | [01-vazio.png](./01-vazio.png) | Estado inicial sem conversa, com explicação do escopo e sugestões. |
| 2 | [02-carregando.png](./02-carregando.png) | Pergunta enviada e indicador de carregamento visível. |
| 3 | [03-resposta-r01.png](./03-resposta-r01.png) | Resposta sobre R01 com sua fonte aberta. |
| 4 | [04-acompanhamento.png](./04-acompanhamento.png) | Pergunta de acompanhamento sobre a R01. |
| 5 | [05-erro.png](./05-erro.png) | Erro com opção de tentar novamente. |
| 6 | [06-timeout.png](./06-timeout.png) | Timeout com opção de reenviar a mesma pergunta. |
| 7 | [07-fora-da-base.png](./07-fora-da-base.png) | Recusas para pergunta fora do tema e dado operacional. |
| 8 | [08-limite-500.png](./08-limite-500.png) | Limite de 500 caracteres atingido. |
| 9 | [09-limite-30.png](./09-limite-30.png) | Limite de 30 perguntas da sessão atingido. |
| 10 | [10-parcial-e-norma-ausente.png](./10-parcial-e-norma-ausente.png) | Norma ausente e resposta parcial com aviso. |
| 11 | [11-cold-start.png](./11-cold-start.png) | Assistente aguardando a primeira resposta do serviço. |
| A | [A-fonte-rodape.png](./A-fonte-rodape.png) | Alternativa A do formato de citação, conforme o protótipo. |
| B | [B-trecho-expansivel.png](./B-trecho-expansivel.png) | Alternativa B escolhida, com trecho da fonte expansível. |

[Voltar à especificação de interface do Assistente de regras](../../../especificacao-interface-agent.md).
