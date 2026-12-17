# Roteiro da apresentação — TraceBot (Aula 10)

| Campo | Valor |
| :--- | :--- |
| Tempo | 4 minutos de apresentação + 1 minuto de perguntas |
| Bruna | **LLM**: problema, IA (RAG com Gemini), modo básico e as decisões sobre a IA |
| Huann | **Interface/UI**: painel flutuante, cota, testes e a lição do processo |
| Base | Roteiro sugerido no [`feedback-laboratorio.md`](../feedback-laboratorio.md) |

## 1. Antes da aula (checklist)

Façam tudo isto **antes** de entrar na sala, na máquina que vai projetar.

- [ ] `auditTrace/.env` com `GEMINI_API_KEY` e `GEMINI_MODEL=gemini-3.5-flash-lite`.
- [ ] Na pasta `auditTrace/`: `npm install` e `npm run agent:index:check` (deve dizer "Índice vetorial em dia").
- [ ] **Terminal 1, backend:** `node --env-file=.env src/backend/src/server.js --demo`.
- [ ] **Terminal 2, frontend:** `npm run dev --workspace=@audittrace/frontend`.
- [ ] **Terminal 3, testes:** aberto na pasta `auditTrace/`, com `npm test` digitado e **sem apertar Enter**.
- [ ] Abas do navegador, nesta ordem:
  1. o protótipo (`docs/prototipo/Protótipo agent flutuante — Assistente de regras.html`);
  2. `http://localhost:5173/dashboard`, já com o acesso demonstrativo feito;
  3. `http://localhost:3000/api/agent/health`, que deve mostrar `"mode": "ai"` e `"retrieval": "hybrid"`.
- [ ] Faça **uma** pergunta de aquecimento e depois clique em **Reiniciar sessão**, para o painel começar vazio.
- [ ] **Não rodem `npm run agent:eval:live` no dia:** ele gasta a cota gratuita do Google, e com a cota esgotada o TraceBot cai no modo básico.
- [ ] Ensaiem com cronômetro pelo menos duas vezes.

## 2. Roteiro cronometrado

| Tempo | Quem | Bloco do professor | O que mostrar |
| :--- | :--- | :--- | :--- |
| 0:00–0:30 | Bruna | 1. Problema e funcionalidade | Aba do protótipo |
| 0:30–1:00 | Huann | 2. Demonstração: o painel | Aplicação: painel, minimizar, troca de tela e cota |
| 1:00–1:50 | Bruna | 2. Demonstração: a IA | Pergunta com paráfrase, recusa e `/health` |
| 1:50–2:20 | Huann | 3. Testes ao vivo | Terminal 3 com o resultado do `npm test` |
| 2:20–3:20 | Huann e Bruna | 4. Decisões em que discordamos do agente | R1 (Huann), C1 e D4 (Bruna) |
| 3:20–3:50 | Huann | 5. O que faríamos diferente | — |
| 3:50–4:00 | Bruna | Encerramento | — |

## 3. Falas e ações

As falas são sugestões: digam com as próprias palavras, mantendo o tempo.

### 0:00–0:30 · Bruna — Problema e funcionalidade

**Mostrar:** a aba do protótipo.

> "O AuditTrace aplica regras de auditoria em compras, como a R01 e a R02, inspiradas na ISO 27001. Para entender uma regra, a pessoa precisava procurar em Políticas e padrões ou na documentação. No laboratório, nós especificamos e construímos o TraceBot: um assistente que explica essas regras em linguagem natural, sempre citando a fonte, e que só consulta, nunca altera nada. Este é o protótipo que fizemos antes do código."

### 0:30–1:00 · Huann — O painel

**Fazer, nesta ordem:**

1. **Primeiro**, no Terminal 3, apertar Enter no `npm test`. Ele leva cerca de 1 minuto, e o resultado vai ser mostrado às 1:50.
2. Na aplicação, clicar na Trace, no canto inferior direito.
3. Mostrar o contador "150 de 150 perguntas restantes nesta semana" e o aviso de privacidade.
4. Trocar de tela pelo menu (ex.: Compras) com o painel aberto, e depois **Minimizar**.

> "O TraceBot é um botão flutuante em todas as telas. O painel não bloqueia a aplicação: eu troco de tela e a conversa continua. Cada navegador tem 150 perguntas por semana, contadas no servidor, e o aviso lembra que as perguntas vão para um serviço de IA externo."

### 1:00–1:50 · Bruna — A IA

**Fazer:**

1. Reabrir o painel e perguntar: **"O que acontece quando o valor de uma compra já aprovada muda?"**
   - A pergunta não cita "R01". Mostrar a resposta redigida pela IA, a fonte **R01** em **Fontes** e que **não** aparece o aviso de modo básico.
2. Perguntar: **"O que diz o A.8.24?"** e mostrar a recusa ("Esse controle não está na base").
3. Se sobrar tempo, mostrar a aba do `/health` com `"mode": "ai"` e `"retrieval": "hybrid"`.

> "Por trás há um RAG com o Gemini. A busca é híbrida: palavras exatas, como 'R03', e também o sentido da pergunta, com embeddings. O Gemini só recebe trechos da nossa base, e o servidor confere se a fonte citada estava entre eles; se não estiver, a resposta vira recusa. Perguntas sobre o que não existe na base, como o A.8.24, são recusadas antes de chegar à IA. E sem chave ou sem cota, o TraceBot não quebra: responde em modo básico, com o trecho da base e um aviso."

### 1:50–2:20 · Huann — Testes ao vivo

**Mostrar:** o Terminal 3, com o `npm test` já terminado.

> "São 194 testes no backend e 69 no frontend, todos passando, e nenhum usa a internet: o Gemini é simulado com respostas gravadas. Os testes foram escritos antes do código, e as saídas com os testes falhando estão na revisão. Depois do feedback, criamos testes de navegador para o limite de 500 caracteres, o timeout e o 'Tentar novamente', que só eram verificados à mão."

### 2:20–3:20 · Decisões em que discordamos do agente

**Huann, R1 (cerca de 20 s):**

> "No começo, pedimos ao agente a spec, o plano e as tarefas, e ele escreveu tudo para os prints das telas, e não para o assistente. Percebemos pelo feedback, apagamos e recomeçamos pela spec do TraceBot."

**Bruna, C1 (cerca de 20 s):**

> "No teste de clique, perguntamos 'O que diz a regra 5?', que não existe, e o assistente respondeu sobre a R04. Escrevemos primeiro um teste que reproduzia o erro e, depois, uma guarda que recusa regras inexistentes antes de chamar a IA."

**Bruna, D4 (cerca de 20 s):**

> "Pedimos o ChromaDB como banco de vetores. O agente mostrou que, em Node, ele exige um servidor separado, que seria um segundo serviço no Render. Como a base tem 17 trechos, ficamos com um índice JSON versionado no Git, com a mesma interface: se a base crescer, dá para trocar."

### 3:20–3:50 · Huann — O que faríamos diferente

> "Começaríamos pela spec. No início, implementamos antes de especificar, e o feedback da Aula 07 nos fez voltar: escrever a spec, a constituição e o plano depois do código custou retrabalho. Quando invertemos a ordem, com spec, testes falhando e só então o código, as mudanças seguintes, como a IA real, entraram sem quebrar nada."

### 3:50–4:00 · Bruna — Encerramento

> "Tudo está na pasta da dupla, com o README nas 4 formas e a revisão. Obrigada!"

## 4. Se algo der errado (plano B)

| Problema | O que fazer |
| :--- | :--- |
| A resposta vem com o aviso "Resposta montada direto da base de regras, sem IA." | Provavelmente a cota do Google acabou. Bruna transforma isso em demonstração: "esse é o modo básico; sem cota, o TraceBot continua respondendo, com o trecho da base". |
| Aparece "Não foi possível gerar a resposta" | O Google devolveu um erro passageiro (503). Clicar em **Tentar novamente**: é o CA7.4 funcionando, e a pergunta não foi descontada. |
| O `/health` mostra `"mode": "basic"` antes da aula | O `.env` não foi lido: conferir se o backend foi iniciado com `--env-file=.env` na pasta `auditTrace/`. |
| O `npm test` falhar ou demorar | Mostrar a saída registrada em [`revisao.md`](./revisao.md#saídas-finais-depois-das-correções-do-feedback) e rodar de novo depois da apresentação. |
| A aplicação não abrir | Seguir com o protótipo e a saída dos testes na revisão. |

## 5. Perguntas prováveis (1 minuto)

Quem responde é quem cuida do assunto.

**Bruna (LLM)**

- **Como vocês evitam alucinação?** O Gemini só recebe trechos da base; o servidor aceita apenas fontes que estavam entre esses trechos, senão a resposta vira recusa. Regras e controles que não existem são recusados antes da IA.
- **E a privacidade, na camada gratuita?** Na camada gratuita, o Google pode usar o conteúdo enviado. Aceitamos no ambiente acadêmico (decisão D3), porque a base é pública e os dados são fictícios; o painel avisa para não digitar dados pessoais, e a identidade simulada nunca é enviada.
- **O que acontece quando a cota acaba?** O TraceBot cai no modo básico e espera o tempo indicado pelo Google antes de tentar a IA de novo.
- **Qual foi o resultado da avaliação ao vivo?** A busca acertou 12 de 12 paráfrases nas duas rodadas registradas. A fonte citada e as recusas variaram com a cota: 12/12 e 6/6 numa rodada, 11/12 e 4/6 na outra, com as falhas por cota esgotada e uma resposta barrada pelo validador.

**Huann (interface/UI)**

- **Por que um botão flutuante, e não uma página?** Para consultar uma regra sem sair da tela de trabalho. A página `/agent` foi removida.
- **Como a cota é contada sem login?** Por um código anônimo do navegador, guardado no `localStorage`, sem a identidade nem dados pessoais. A contagem fica na memória do servidor (ressalva A4).
- **Como vocês testaram a interface?** Com testes de navegador no Chrome real, sem dependência nova, cobrindo o painel, a rolagem, o foco, a cota, o limite de 500 caracteres, o timeout e o "Tentar novamente".
- **Por que o escopo mudou no fim?** A IA real cumpria o que o PRD já previa e não acrescentou tela nem fluxo. Depois dela, congelamos o escopo (ressalva A5).
