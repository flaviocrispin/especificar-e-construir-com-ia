# Constituição — Assistente de regras (`/agent`)

| Campo | Valor |
| :--- | :--- |
| Versão | 1.2.0 |
| Data | 17/12/2026 |
| Autores | Bruna e Huann |
| Vale para | [`spec.md`](./spec.md), [`plano.md`](./plano.md), [`tarefas.md`](./tarefas.md) e todo o código de `features/agent/`, escrito por pessoas ou gerado por IA |

Estes são os princípios que nenhuma spec, plano, tarefa ou código do Assistente pode violar. Um agente de IA que gere código para o `/agent` deve receber este documento como contexto e recusar o que for contra ele, apontando o conflito em vez de contorná-lo.

Este documento substituiu a constituição longa do AuditTrace (`constitution.md`, removida no commit `dd29b3d`). As decisões técnicas que ela detalhava (stack, contrato da API, convenções e riscos) estão no [`plano.md`](./plano.md). Quando um documento do projeto cita "princípio N", refere-se à lista abaixo.

## Princípios

### 1. O assistente só responde com base nas regras cadastradas e sempre cita a fonte

Sem fonte na base, não há resposta: o assistente devolve a recusa padrão em vez de usar conhecimento geral do modelo ou falar de outra regra.

- **Como verificar:** o servidor só aceita fontes que estejam entre os trechos enviados ao modelo, e uma resposta sem fonte válida vira recusa. Os testes de `llm.test.js` e `agentRoutes.test.js` cobrem isso, incluindo a pergunta sobre a "regra 5", que não existe (CA1.3, CA3.4 e CA8.4 da spec).

### 2. Na interface, o assistente só consulta: não altera nenhum dado

O assistente explica regras. Ele não aprova, não apaga e não edita nada, e não consulta compras, alertas, fornecedores nem a auditoria, mesmo que alguém peça ou tente enganá-lo.

- **Como verificar:** o módulo `agent` não importa banco, repositórios nem serviços de outras features, e o modelo não recebe tools. Pedidos de ação são recusados antes de chamar o modelo. Isso é coberto pelos testes de ação e de prompt injection em `agentRoutes.test.js` e pela revisão arquitetural da [rastreabilidade](./agent-acceptance-traceability.md) (CA8.1 e CA8.2).

### 3. As conversas ficam só na sessão do navegador

Nenhuma pergunta ou resposta é gravada no servidor, e a identidade simulada não é enviada ao modelo. Fechar a aba, trocar de identidade, sair ou usar "Reiniciar sessão" descarta a conversa.

**Única exceção:** para contar a cota semanal, o navegador guarda um código anônimo no `localStorage`, que sobrevive a essas ações de propósito (senão bastaria reabrir a aba para zerar a cota). Esse código não tem a identidade simulada nem dados pessoais, e o servidor só guarda, em memória, quantas perguntas ele fez e quando a janela de 7 dias termina.

- **Como verificar:** o log do servidor não contém o texto da pergunta nem da resposta, e o store do frontend usa `sessionStorage` e é limpo ao trocar de identidade. O código do navegador é um UUID aleatório (`crypto.randomUUID`), e os testes conferem que ele é criado uma vez e sobrevive à troca de identidade e ao reinício da sessão. Os testes de `agentRoutes.test.js`, `limiter.test.js` e do frontend cobrem isso (CA5.2, CA5.3, CA9.2 e CA9.3).

### 4. Toda regra de negócio tem teste, e nada entra sem os testes verdes

Cada critério da spec aponta para um teste automatizado ou para um passo do roteiro manual. Nenhum commit entra com teste, lint ou formatação falhando.

- **Como verificar:** a [matriz de rastreabilidade](./agent-acceptance-traceability.md) liga cada critério ao seu teste. Antes de cada commit, `npm test`, `npm run lint` e `npm run format:check` passam na pasta `auditTrace/`. Uma correção de bug começa por um teste que falha.

### 5. Nenhuma dependência nova sem justificativa no plano

Antes de entrar no projeto, uma biblioteca ou serviço novo precisa estar justificado no plano: por que é necessário, quais alternativas foram comparadas (incluindo não adicionar nada) e como continua funcionando no modo demonstrativo, sem chave nem custo.

- **Como verificar:** cada dependência nova do `package.json` e cada serviço externo têm justificativa no [`plano.md`](./plano.md) (§1.7 e §6.8). O Assistente não adicionou nenhuma biblioteca: a busca BM25, a busca vetorial por cosseno e o cliente HTTP do Gemini são código próprio, e o `react-markdown` já era aprovado. O único serviço novo é a Gemini API do Google AI Studio (revisão de 17/12), justificado no plano §6 e nas decisões D3 a D5 de [`revisao.md`](./revisao.md#rag-com-gemini-decisões-aprovadas). Sem `GEMINI_API_KEY`, o modo demonstrativo continua funcionando sem rede, sem chave e sem custo, no modo básico (CA11.4), e nenhum teste automatizado usa a rede.

> **Versão 1.2.0 (17/12/2026):** o "Como verificar" do princípio 5 passou a citar serviços externos, além das dependências do `package.json`, porque o RAG com Gemini trouxe um serviço sem trazer biblioteca. O texto do princípio não mudou.

## Aprovação

| Pessoa | Aprovou | Data |
| :--- | :--- | :--- |
| Bruna | Sim (versão 1.2.0) | 17/12/2026 |
| Huann | Sim (versão 1.2.0) | 17/12/2026 |
