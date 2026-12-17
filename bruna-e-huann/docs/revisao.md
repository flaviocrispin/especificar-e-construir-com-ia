# Revisão — AuditTrace: Assistente de regras (`/agent` → TraceBot)

| Campo       | Valor                                                                                                                                                                                                                                                    |
|:----------- |:-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dupla       | Bruna e Huann                                                                                                                                                                                                                                            |
| Data        | 16/12/2026 e 17/12/2026                                                                                                                                                                                                                                  |
| Referências | [`prd.md`](./prd.md) · [`spec.md`](./spec.md) · [`design.md`](./design.md) · [`plano.md`](./plano.md) · [`tarefas.md`](./tarefas.md) · [`constituicao.md`](./constituicao.md) · [`agent-acceptance-traceability.md`](./agent-acceptance-traceability.md) |

Este documento registra as decisões em que a dupla discordou do que o agente de IA produziu, corrigiu algo ou aceitou com ressalva. Cada item responde a três perguntas: **o que o agente propôs**, **o que fizemos** e **por quê**.

---

## Mudança da tela: do `/agent` ao TraceBot

Depois do teste no navegador (16/12), a dupla decidiu refazer a interface do assistente. O motivo foi a experiência de uso: para fazer uma consulta, a pessoa precisava sair da tela em que estava, abrir outra página e depois voltar para a sua atividade, o que quebrava o fluxo de trabalho. Por isso, a página virou um **botão flutuante com a Trace** que abre o painel **TraceBot** em qualquer tela do sistema, sem bloquear a aplicação.

A mudança seguiu o fluxo SDD da disciplina: prompt para o Claude Design e protótipo exportado (`prototipo/prompt-claude-design-assistente-flutuante.md` e `prototipo/Protótipo agent flutuante — Assistente de regras.html`), depois PRD, spec, design, plano e tarefas T28–T37, e só então o código, com cada teste escrito e visto falhar antes da implementação (saídas na Evidência). As decisões abaixo mudaram o que o PRD gerado pelo agente dizia.

### D1. Uma conversa por sessão, em vez de cinco

- **O que o agente propôs:** o PRD gerado na primeira versão (premissa 9) definia **até 5 conversas por sessão**, com lista de conversas, botão "Nova conversa" e a história H4 inteira (CA4.1 a CA4.4) para criar, escolher e limitar conversas. A spec e o código seguiram o PRD, com `MAX_CONVERSATIONS = 5`.
- **O que fizemos:** ao redesenhar a tela, procuramos de onde vinha o número 5 e não encontramos justificativa em nenhum documento: nem no PRD, nem no design, nem nas perguntas em aberto. O número era só uma ideia do brainstorm do início do projeto, que acabou ficando obsoleta. Mantivemos **uma única conversa por sessão**. Para mudar de assunto, a pessoa usa "Reiniciar sessão", que pede confirmação dentro do painel e é a única ação que apaga a conversa. "Minimizar" só recolhe o painel, e não existe botão de fechar. Removemos H4 e CA2.2 da spec (marcados como removidos, não apagados), criamos CA5.4 e CA5.5, e o store passou a guardar uma conversa só (T31).
- **Por quê:** num painel flutuante, menor e mais próximo de um chat de ajuda, uma lista de conversas toma espaço e confunde. A ideia de várias conversas veio do formato de página e não de uma necessidade do usuário. Separar "minimizar guarda" de "reiniciar apaga" deixa claro o que acontece com a conversa.
- **Evidência:** `docs/prd.md` §7, `docs/spec.md` §5 e `docs/design.md` §4.6 registram a mudança; testes "agent store keeps a single conversation…" e "Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga"; commits `a8a380c` (T31) e `11788e6` (T34).

### D2. Cota semanal por navegador, em vez de 30 perguntas por sessão

- **O que o agente propôs:** 30 perguntas por sessão, contadas pelo ID da sessão. Como a sessão era descartada ao fechar a aba ou trocar a identidade, bastava reabrir a aba para ter outras 30.
- **O que fizemos:** trocamos por **150 perguntas a cada 7 dias**, como nos chats de IA, com a janela começando na primeira pergunta. A contagem usa um código anônimo do navegador (`X-Agent-Client`, guardado em `localStorage`), e não a identidade simulada nem dados pessoais. "Reiniciar sessão", fechar a aba e trocar a identidade **não devolvem perguntas**. O painel mostra quantas perguntas restam e em quantos dias a cota renova, com alerta a partir de 15. O servidor ganhou `GET /api/agent/quota`, que lê a cota sem chamar o LLM.
- **Por quê:** o projeto é fictício, mas a dupla quis mostrar que o custo de perguntas e tokens foi pensado, para o caso de ele virar uma proposta comercial. Uma cota que se renova ao reabrir a aba não limita nada.
- **Evidência:** `docs/design.md` §4.6 (com as alternativas descartadas: contar pela identidade simulada, só pelo IP ou no Supabase); testes de `limiter.test.js` e `agentRoutes.test.js` citados em CA6.3–CA6.11; commits `50d286d` (T28), `400ee1c` (T29), `242f3e5` (T30) e `867dcbc` (T32). A ressalva da contagem em memória está em A4.

---

## RAG com Gemini: decisões aprovadas

Em 17/12, a dupla pediu para trocar o adaptador `fake` por um RAG real (Gemini do Google AI Studio, `gemini-embedding-001` e um vector store local). Antes de qualquer código, o agente atualizou spec (J9, J10, H11 e CA9.4), plano (§6), tarefas (Fase 10, T38–T53) e rastreabilidade, e levantou quatro decisões. A dupla aprovou as quatro recomendações como foram propostas.

### D3. Camada gratuita do Gemini, com aviso de serviço externo (D-RAG-1)

- **O que o agente propôs:** apontou que, na camada gratuita da Gemini API, o Google pode usar o conteúdo enviado para melhorar seus produtos, o que contradiz a mitigação do plano §4 ("provedor real só com não uso para treinamento"). Em vez de contornar o conflito, registrou-o como decisão pendente e propôs aceitar no ambiente acadêmico.
- **O que fizemos:** aprovamos. O painel passa a avisar que as perguntas são processadas por um serviço de IA externo (CA9.4); `actorId`, dados de outras features e histórico além de 20 mensagens continuam fora do que é enviado.
- **Por quê:** a base de regras é pública e os dados do AuditTrace são fictícios. Numa versão comercial, a mitigação seria ativar o faturamento (a camada paga não usa os dados para treinamento).

### D4. Índice JSON versionado no lugar do ChromaDB

- **O que o agente propôs:** em Node, o ChromaDB é só cliente e exige um servidor Chroma (Python ou Docker) à parte, que seria um segundo serviço no Render gratuito, com disco efêmero. Para cerca de 25 trechos, propôs um índice JSON gerado por `npm run agent:index`, versionado no Git, com busca por cosseno em código próprio atrás de uma interface trocável.
- **O que fizemos:** aprovamos. Nenhuma dependência npm nova (princípio 5).
- **Por quê:** o índice não chama a API no boot, sobrevive ao disco efêmero do Render e é verificado por teste (`--check`). A interface `{ search, size, staleChunkIds }` permite trocar por Chroma se a base crescer.

### D5. Modelo só em `GEMINI_MODEL`

- **O que o agente propôs:** não fixar o nome do modelo no código, porque não conseguiu confirmar os nomes sugeridos e eles mudam com frequência.
- **O que fizemos:** aprovamos. O nome é definido no `.env` (ex.: `gemini-2.5-flash`); com a chave e sem o modelo, a configuração falha com mensagem clara.

### D6. Modo básico desconta uma pergunta (CA11.6)

- **O que o agente propôs:** tratar a resposta em modo básico como qualquer resposta: desconta uma pergunta, como já diz o CA6.6.
- **O que fizemos:** aprovamos, para não criar exceção na cota. Falhas passageiras continuam sem desconto (CA6.5, CA11.7).

### D7. Corte de similaridade em 0,55 e modelo de geração (T51 e T53)

- **O que o agente propôs:** começar com `AGENT_MIN_SIMILARITY=0.55` e calibrar pela avaliação ao vivo (`npm run agent:eval:live`), com meta de 11 de 12 paráfrases e 6 de 6 recusas.
- **O que fizemos:** mantivemos 0,55. Com ele, a busca híbrida pôs a regra certa entre os 3 primeiros trechos nas 12 paráfrases, então não houve motivo para mexer no corte. Para a geração, testamos três modelos em `GEMINI_MODEL`:
  - `gemini-2.5-flash`: a busca acertou 12 de 12, mas a geração caiu no modo básico, e o placar ficou em 10 de 12 e 3 de 6. Não registramos o motivo; foi esse caso que levou o agente a fazer a avaliação imprimir o `fallbackReason`.
  - `gemini-3.8-flash`: o modelo existe (a consulta ao modelo na API respondeu 200), mas as primeiras perguntas voltaram com erro HTTP da nossa API, sem resposta. O agente acrescentou à avaliação o código HTTP e o status devolvidos pelo Gemini; não chegamos a registrar a causa e trocamos de modelo.
  - `gemini-3.5-flash-lite`: funcionou, é o modelo usado nas avaliações registradas na Evidência (12/12 e 6/6 na rodada da dupla; 11/12 e 4/6 na rodada final, com duas falhas por cota esgotada) e passou a ser o recomendado no README e no `.env.example`.
- **Por quê:** o modelo fica só no `.env` (D5), então trocá-lo não muda código nem testes. A causa das falhas dos dois primeiros modelos continua em aberto.

---

## Rejeitado

### R1. Spec, plano e tarefas escritos para a funcionalidade errada

- **O que o agente propôs:** ao pedirmos a spec, o plano e as tarefas (commit `792da97`), o agente escreveu tudo para os **prints das telas** do Assistente, e não para o próprio Assistente de regras. A spec dos prints ainda dizia "Substitui a spec de 15/12".
- **O que fizemos:** percebemos o erro pelo feedback do professor (`feedback-laboratorio.md`), que apontou que não havia spec SDD do `/agent`. Removemos a spec, o plano e as tarefas dos prints (commit `8f71c9d`) e escrevemos a spec do `/agent` a partir do PRD (commit `8688843`), seguida do plano e das tarefas.
- **Por quê:** a entrega do laboratório é o `/agent`. O trabalho dos prints resolvia uma pendência da Aula 04, mas tomou o lugar da spec da funcionalidade, que é a entrada das Aulas 08 e 09.

### R2. Script de prints com Playwright no lugar do protótipo exportado

- **O que o agente propôs:** em vez de exportar o HTML do protótipo do Claude Design, gerar um **print da tela real** para cada prancheta com um script em Playwright. Isso incluía cerca de 3 mil linhas (simulação da API, controle do relógio, 13 PNGs e testes próprios) e uma dependência nova.
- **O que fizemos:** exportamos o HTML do protótipo (commit `7eef069`) e removemos o script, os prints, os testes da captura e a especificação de interface que apontava para eles (commit `8f71c9d`).
- **Por quê:** o script nasceu da spec da funcionalidade errada (R1). Ao recomeçar pelo `/agent`, ele deixou de ter motivo: o HTML exportado já mostra os estados e as alternativas do protótipo, que era o que o feedback pedia. A remoção da especificação de interface foi intencional, porque o HTML a substitui.
- **Consequência registrada:** depois da remoção, sobraram coisas apontando para os arquivos apagados. Os 5 testes de `docs/test/` falhavam com `ENOENT`, e o script `test:prototipo` passou a rodar 0 testes e sair com sucesso, o que enganava quem o rodasse. Também sobraram o script `capture:agent`, a dependência Playwright e o link do README para o índice de prints. Removemos tudo isso nos commits `950ef86` e `ec7ed6c`. O README passou a linkar a spec, o plano, o protótipo em HTML e a seção de como rodar localmente.

---

## Corrigido

### C1. Resposta sobre uma regra que não existe ("regra 5")

- **O que o agente produziu:** no teste de clique, a pergunta "O que diz a regra 5?" recebeu uma resposta sobre a R04, em vez da recusa. Ao investigar, vimos que a busca da base aceita qualquer palavra em comum (`minScore = 0`), então "O que diz a regra 5?" traz trechos da R01 e da R04. A matriz de rastreabilidade marcava o critério como coberto por teste automatizado, e mesmo assim o erro passou.
- **O que fizemos:** escrevemos primeiro um teste que reproduz o erro. O adaptador do teste imita o que aconteceu no teste de clique, respondendo com a R04 a qualquer pergunta. O teste falhou (saída na Evidência). Depois, o controller passou a identificar as regras citadas na pergunta ("R05", "regra 5", "regra nº 12"). Quando nenhuma delas existe na base, ele devolve a recusa padrão com link para Políticas e padrões, sem chamar o LLM, e desconta a pergunta como as outras recusas (CA6.6). Perguntas sobre regras existentes ("regra 1") seguem o fluxo normal, e o teste também confere isso.
- **Por quê:** viola o CA1.3 e o CA3.4 da spec (sem base, o assistente recusa em vez de responder sobre outra regra), e o princípio 1 da [constituição](./constituicao.md): sem fonte, não há resposta.
- **Evidência:** teste `refuses questions about a rule that is not in the knowledge base without calling the LLM` em `agentRoutes.test.js` · commit `baef9f1` (`fix(agent): recusa perguntas sobre regras que não existem na base (C1)`). A matriz de rastreabilidade cita o teste no CA3.4.

#### C1, segunda rodada: a correção só cobria um jeito de perguntar

- **O que aconteceu:** no teste manual no navegador (16/12, modo demo), "o que fala a regra 05" e "o que fala a regra 11?" foram recusadas, mas **"e sobre a 12ª regra?" respondeu com a R01**. A correção da primeira rodada só reconhecia o número **depois** da palavra ("regra 12", "R12"). Com o número antes ("12ª regra"), nenhuma regra era detectada, a pergunta seguia para a busca e caía no erro original. "e a regra de número 12?" também passava direto.

- **O que fizemos:** acrescentamos ao mesmo teste as formas "e sobre a 12ª regra?", "e a 12a regra?", "E a 7º regra?", "e a regra de número 12?" e "O que diz a regra número 9?", e vimos o teste falhar (saída na Evidência). Depois, a detecção passou a aceitar o número antes da palavra, desde que com marca de ordinal (ª, º, a, o), e a forma "regra de número N". O teste também passou a conferir que as mesmas formas, citando regras que existem ("e sobre a 2ª regra?", "e a regra de número 3?"), continuam indo para o LLM.

- **Por quê:** o primeiro teste só cobria os formatos que a própria correção já sabia tratar. Ele confirmava o código, e não o comportamento pedido pelo CA3.4. A marca de ordinal é exigida para que uma quantidade ("explique as 5 regras") não seja lida como a regra 5.

- **Evidência:** mesmo teste em `agentRoutes.test.js`, agora com 8 perguntas recusadas e 3 aceitas · commit `ffb9098` (`fix(agent): reconhece o número antes da palavra regra (C1)`).

- **Ressalvas que continuam:**
  
  - Uma pergunta que mistura uma regra existente e uma inexistente ("compare a R01 com a regra 5") continua indo para o LLM. Nesse caso, a recusa da parte que falta depende do validador e da cobertura `partial`.
  - Números por extenso ("e a décima segunda regra?") não são reconhecidos e seguem o fluxo normal. A causa de fundo, a busca aceitar qualquer palavra em comum (`minScore = 0`), não foi alterada, porque mexer nela muda o conjunto de avaliação de 30 casos.

### C2. Código gerado que não passava em lint e formatação

- **O que o agente produziu:** o código do `/agent` passava nos testes, mas `npm run lint` acusava 3 erros (variável `conversationId` sem uso em `agentController.js`, import `Input` sem uso e `setState` chamado dentro de um efeito em `AgentPage.jsx`). Além disso, `npm run format:check` apontava 26 arquivos fora do Prettier.
- **O que fizemos:**
  - tiramos `conversationId` da desestruturação (o campo continua validado no corpo);
  - removemos o import `Input`;
  - a limpeza do rascunho, da requisição e da nova tentativa ao trocar de sessão saiu do `useEffect` e passou a ser feita durante a renderização, comparando com a sessão já renderizada (é o padrão do React para ajustar estado quando uma prop muda). O efeito ficou só com o cancelamento da requisição em andamento;
  - aplicamos o Prettier num commit separado, só de formatação.
- **Por quê:** o nosso próprio plano (§3.1) e o princípio 4 da constituição exigem lint, formatação e testes verdes. Tínhamos aceitado o código só porque os testes passavam.
- **Ressalva:** sobrou 1 aviso (não é erro) em `AgentMessage.jsx`, por usar o índice do array como `key`. Mantivemos porque a lista é estática dentro de cada mensagem.
- **Evidência:** commits `3583f8c` (lint) e `8db080f` (Prettier). `npm run lint` termina com 0 erros e `npm run format:check` passa (saídas na Evidência).

### C3. O Prettier quebrou a base de regras

- **O que o agente fez:** ao aplicar o Prettier em todos os arquivos apontados, o agente também formatou os arquivos da base (`knowledge/*.md`). Ele trocou as aspas duplas do frontmatter (`refs: ["Política interna"]`) por aspas simples, e 8 testes do backend falharam.
- **O que fizemos:** desfizemos a mudança nesses arquivos e colocamos a pasta `knowledge/` no `.prettierignore`, com o motivo num comentário (commit `8db080f`).
- **Por quê:** `knowledgeBase.js` lê o campo `refs` como JSON, que só aceita aspas duplas. Uma correção "só de formatação" mudava o comportamento, e só percebemos porque rodamos os testes antes de commitar.

### C4. Critério da spec dos prints que nunca seria verdadeiro

- **O que o agente propôs:** o CA1.1 da spec dos prints dizia que a pasta `telas/` teria "exatamente os 13 arquivos da lista de prints". Só que o próprio plano gerado colocava o índice `README.md` dentro dessa mesma pasta, que então teria 14 arquivos.
- **O que fizemos:** reescrevemos o critério para contar os 13 PNGs e citar o `README.md` à parte (commit `ec7e828`).
- **Por quê:** um critério que contradiz o plano nunca passa. Ele precisa ser verificável sem ambiguidade.
- **Observação:** essa spec foi removida depois (R1), mas a correção mostra a revisão que fizemos no trabalho gerado.

### C5. Imagens quebradas no primeiro export do protótipo

- **O que aconteceu:** o primeiro HTML exportado do Claude Design para o protótipo do TraceBot abria com **25 das 32 imagens quebradas**. As imagens apontavam para endereços internos do Claude Design (`/_blob/...`), que não vieram junto no arquivo.
- **O que fizemos:** conferimos o arquivo servido localmente, contamos as imagens quebradas e exportamos de novo. No segundo export as imagens vieram embutidas como SVG, e nenhuma ficou quebrada. O protótipo final é `prototipo/Protótipo agent flutuante — Assistente de regras.html`, e o README aponta para ele.
- **Por quê:** o protótipo é a referência visual da spec (H10). Com a maior parte das imagens quebradas, ele não mostraria os estados do painel nem a Trace.

### C6. A conversa não rolava com o mouse em cima dela

- **O que o agente produziu:** na página `/agent`, a área da conversa tinha só uma altura mínima (`min-h`), então crescia junto com as mensagens e nunca rolava sozinha; a página inteira é que rolava. Além disso, o `overscroll-contain` prendia a roda do mouse quando o cursor estava sobre as mensagens. Esse foi um dos motivos da mudança da tela.
- **O que fizemos:** no painel, a lista de mensagens é a única área que rola (`min-h-0 flex-1 overflow-y-auto`, dentro de um painel de altura fixa), sem `overscroll-contain`. A rolagem até a última mensagem passou a mexer só na lista, e não na página (antes era `scrollIntoView`).
- **Por quê:** viola o CA10.5 e o CA10.6 da spec.
- **Evidência:** teste de navegador "a roda do mouse sobre as mensagens rola a conversa", que usa a roda do mouse de verdade pelo Chrome e também confere que a página de trás continua rolando · commit `4e9f0a1` (T35).

### C7. Aquecimento da API chamado duas vezes

- **O que aconteceu:** na T36, o teste da primeira abertura esperava uma única chamada a `/api/health` e recebeu duas. Em desenvolvimento, o `StrictMode` do React monta os efeitos duas vezes, e a primeira chamada chegava ao servidor antes de ser cancelada.
- **O que fizemos:** a preparação (aquecer a API e ler a cota) virou uma promessa única por carregamento da página, guardada fora do componente. Se ela falha, a próxima tentativa começa do zero.
- **Por quê:** o CA7.5 pede a preparação uma vez, na primeira abertura. Afrouxar o teste para aceitar duas chamadas esconderia o problema em vez de resolvê-lo.
- **Evidência:** teste "a primeira abertura aquece a API e mostra a cota antes da primeira pergunta" · commit `424cd82` (T36).

### C8. Testes de preparação da API que falhavam com a máquina carregada

- **O que aconteceu:** três testes do frontend falhavam de vez em quando, com `SERVICE_NOT_READY`, e passavam ao rodar de novo: "waitForApiReady only accepts /health payloads with status ok", "waitForApiReady retries transient failures on /health until API responds" e "waitForApiReady retries RESPONSE_READ_ERROR during health polling" (`apiClient.test.js`). Eles são do AuditTrace base, mas o `npm test` falhava por causa deles, o que é um risco na apresentação, em que a saída dos testes é mostrada ao vivo.
- **O que fizemos:** reproduzimos a falha rodando duas suítes do frontend ao mesmo tempo que a do backend: em 3 de 4 rodadas, falharam esses mesmos testes, que levaram de 593 a 955 ms. Cada um precisa de várias tentativas dentro de um prazo de 500 ms dado pelo próprio teste, e a máquina carregada passa disso. Aumentamos esse prazo para 5 s **só nesses três testes**. O código de produção não mudou, e os testes do prazo esgotado (40 ms) e do erro 4xx continuam como estavam.
- **Por quê:** o que esses testes conferem é a sequência de tentativas, não a velocidade. Com o prazo curto, eles mediam a carga da máquina. Depois do ajuste, foram 6 de 6 rodadas sem falha nas mesmas condições.
- **Evidência:** commit desta correção · saídas na Evidência.

---

## Aceito com ressalva

### A1. Spec do `/agent` aceita como o agente gerou

- **O que o agente propôs:** a spec do `/agent` (commit `8688843`), sem decisões técnicas, com jornadas, critérios em Dado/Quando/Então e fora do escopo. Ela também acrescentou critérios que o PRD não tinha (CA4.4, CA6.8, CA7.5 e H9).
- **O que fizemos:** aceitamos a spec sem alterações.
- **Por quê, e a ressalva:** a spec segue o formato pedido e não traz decisões técnicas. Por outro lado, **não fizemos a revisão frase por frase** que a aula recomenda, e a spec renumerou os critérios em relação ao PRD (ex.: recusar ações é CA8.1 na spec e CA8.3 no PRD). A matriz de rastreabilidade usava a numeração do PRD e não cobria os critérios novos. Corrigimos isso no commit `d98dd5c`: a matriz agora segue a spec, tem uma coluna com o critério de origem no PRD e cobre CA4.4, CA6.6, CA6.8, CA7.5, CA9.1 e CA9.2. A revisão frase por frase continua não feita.
- **Atualização de 17/12, depois do feedback do laboratório:** fizemos a releitura frase por frase da spec, já com as mudanças de 17/12, perguntando de cada frase "isso é o quê ou o como?". O agente apontou seis trechos e a dupla decidiu cada um:
  1. **J3, passo 2:** dizia que toda recusa oferece perguntas sugeridas, mas o painel faz isso só para temas fora da base; para um controle ausente, mostra as referências ISO da base, e para um dado operacional, o módulo Compras. **Ajustamos o texto ao comportamento.**
  2. **CA11.9:** "quando a busca pelo sentido encontra trechos parecidos" descrevia o funcionamento interno. **Reescrito** do ponto de vista de quem usa ("mesmo que existam regras com temas parecidos").
  3. **CA11.3:** "uma fonte que não estava entre os trechos consultados" também era interno. **Reescrito:** os trechos de Fontes são sempre da base.
  4. **CA11.5:** "não esperam o serviço voltar enquanto o limite durar" era ambíguo. **Reescrito:** as perguntas seguintes são respondidas na hora, em modo básico, até a IA voltar.
  5. **CA6.8:** não dizia os valores dos limites. **Incluímos** 60 perguntas por hora da mesma rede e 500 respostas geradas por dia no ambiente.
  6. **J10, passo 3:** "com mais frequência" é vago, mas é jornada e descreve uma limitação real do modo básico. **Mantido.**

  Nenhuma mudança alterou comportamento, critério verificado ou teste. O histórico da spec (§5) registra a releitura. Com isso, o A1 deixa de ter a ressalva da releitura.

### A2. Critérios verificados só por roteiro manual

- **O que o agente propôs:** cobrir o contador de caracteres (CA6.1), o limite de 500 caracteres no campo (CA6.2), o carregamento (CA7.1), o timeout (CA7.2), o erro (CA7.3) e o "Tentar novamente" (CA7.4) só com o roteiro manual de `agent-acceptance-traceability.md`, sem teste automatizado.
- **O que fizemos:** mantivemos esses critérios no roteiro manual.
- **Por quê:** são estados visuais da tela. As regras por trás deles já têm teste automatizado no servidor: o limite de 500 caracteres é validado de novo no backend, e o teste de timeout e erro garante que a falha não desconta a cota. Testar a tela exigiria uma ferramenta de navegador, que é uma dependência nova (princípio 5). A ressalva é que uma regressão visual nesses estados só é pega rodando o roteiro.
- **Atualização de 17/12:** o TraceBot passou a ter testes de navegador (`agentPanel.browser.test.js`) com o mesmo padrão já usado no projeto: o Chrome instalado, controlado pelo protocolo de depuração, sem dependência nova. Eles cobrem o painel, a rolagem, o foco, o indicador, a tela de 640 px e a preparação da API (CA7.1 e CA7.5 passaram a ter teste). Continuam só no roteiro o limite de 500 caracteres no campo (CA6.2) e os estados de timeout, erro e "Tentar novamente" (CA7.2–CA7.4). Esses testes só rodam com `AUDITTRACE_BROWSER_BIN`; sem a variável, o `npm test` os pula.
- **Atualização de 17/12, depois do feedback do laboratório:** o feedback pediu uma escolha explícita para CA6.2 e CA7.2–CA7.4: teste ou ressalva. Escolhemos o teste. `agentPanel.browser.test.js` ganhou três testes, no mesmo padrão e sem dependência nova:
  - **CA6.2:** digita 500 caracteres e mais um trecho pelo navegador e confere que o campo fica com 500 e mostra o aviso para resumir;
  - **CA7.3 e CA7.4:** o servidor de teste responde `502 AGENT_PROVIDER_ERROR`; o teste confere a mensagem de erro com "Tentar novamente" e, depois do clique, que a mesma pergunta é reenviada uma vez, sem ser digitada de novo, e recebe resposta;
  - **CA7.2:** o servidor de teste responde `504 AGENT_TIMEOUT` na hora, sem esperar 60 s reais, e o teste confere o aviso "Sem resposta em 60 segundos" com "Tentar novamente". O prazo de 60 s do navegador já era coberto em `agent.test.js`.

  Como o comportamento já existia, os testes passaram de primeira. Para mostrar que eles pegam erro, quebramos de propósito, sem commit, os três comportamentos no `AgentPanel.jsx` (sem o `maxLength`, com o "Tentar novamente" desligado e com outro título no aviso de tempo esgotado): os três testes falharam e os outros nove continuaram passando (saída na Evidência). Com isso, **nenhum critério da spec fica só no roteiro manual**. O limite de tempo do teste de navegador passou de 90 s para 150 s, porque os testes novos somam cerca de 10 s e a primeira abertura do Vite já levava mais de 30 s.

### A3. Adaptador `fake` no lugar de um provedor real de LLM

- **O que o agente propôs:** um adaptador `fake` determinístico em `llmAdapter.js`, usado no modo demonstrativo e nos testes. Ele não entende a pergunta: se ela cita "R1" a "R4" ou "R01" a "R04", responde com o trecho dessa regra; senão, responde com o primeiro trecho trazido pela busca. A resposta usa sempre **um único trecho** e marca a cobertura como `full`. Não há implementação de provedor real.
- **O que fizemos:** mantivemos o `fake`, sem tentar torná-lo mais "esperto". No teste manual no navegador (16/12), duas perguntas mostraram o limite dele:
  - "qual a diferença entre as regras 4 e 3?" recebeu só o trecho da R04, sem a R03 e sem o aviso de resposta parcial;
  - "qual são as 4 regras?" recebeu só o trecho da R04, em vez da lista das quatro regras.
- **Por quê:** o plano e o princípio 5 da constituição pedem que a feature rode sem rede, sem chave e de forma reproduzível, e o `fake` é o que permite isso e os 30 casos da avaliação. Ensiná-lo a comparar ou listar regras seria simular uma inteligência que ele não tem e mudaria a avaliação. As garantias que importam (fonte validada no servidor, recusa sem chamar o modelo, somente leitura) não dependem do adaptador.
- **Ressalva:** no modo demonstrativo, perguntas de comparação ou de lista recebem resposta incompleta marcada como completa. Por isso a demonstração usa perguntas sobre uma regra por vez e as recusas. Integrar um provedor real está no Roadmap do README, e só com ele dá para avaliar essas perguntas de verdade.
- **Atualização de 17/12 (Fase 10):** o provedor real chegou. O `fake` virou o **modo básico** (`basicAnswerer.js`), com a mesma lógica extrativa, usado quando não há chave, quando a chave é rejeitada ou quando a cota do Google acaba, e também nos testes. Com a IA ativa, o Gemini recebe até 5 trechos e pode citar mais de uma fonte. A ressalva acima continua valendo no modo básico. Com a IA, as perguntas de comparação e de lista não foram avaliadas de forma sistemática: a avaliação ao vivo cobre paráfrases e recusas (D7).

### A4. Contagem da cota semanal em memória

- **O que o agente propôs:** guardar a contagem da cota semanal na memória do servidor, num `Map` por código do navegador, como já era feito com os limites por IP e diário.

- **O que fizemos:** aceitamos, e registramos as consequências na spec, no design e no README.

- **Por quê, e a ressalva:** gravar a cota no Supabase daria à feature um caminho de escrita e uma credencial de banco, o que vai contra o "somente leitura por construção" (CA8.2 e `design.md` §2). Para uma demonstração, a memória basta. As ressalvas são:
  
  - **reiniciar o servidor zera a contagem** de todos os navegadores (na demonstração online, a API adormece depois de um tempo sem uso e volta com a contagem zerada);
  - com mais de uma instância do servidor, cada uma teria a sua contagem;
  - quem apaga o `localStorage` ganha um código novo e uma cota nova. O limite por IP (60 perguntas por hora) e o limite diário do ambiente (500 chamadas ao LLM) continuam valendo e seguram o custo nesses casos.
  
  Numa versão comercial, a cota deveria ficar num armazenamento compartilhado e ligada a uma conta de verdade.

### A5. Escopo congelado depois da IA real (Fase 10)

- **O que aconteceu:** o feedback do laboratório de 17/12 (`feedback-laboratorio.md`) pediu para congelar o escopo, porque a funcionalidade já tinha mudado na madrugada de 17/12 (painel flutuante e cota semanal). Esse feedback foi escrito antes de o repositório receber a integração com a API do Gemini, a Fase 10 (T38–T53), que trocou a resposta simulada (`fake`) por respostas redigidas por IA real (RAG com Gemini).
- **O que fizemos:** concluímos a Fase 10 seguindo o SDD: spec (J9, J10, H11 e CA9.4), plano (§6), tarefas, testes falhando antes do código (commit `d1b3b5c`) e implementação (commit `c96e021`). **O escopo foi congelado depois da implementação da IA real do Gemini:** a partir daí, só entram documentação, testes do comportamento que já existe e correções de teste, sem funcionalidade nova nem mudança de comportamento do TraceBot.
- **Por quê, e a ressalva:** a Fase 10 cumpre o que o PRD sempre previu (premissa 3 e pergunta em aberto 1, o provedor de IA) e não acrescentou tela nem fluxo: o painel, a cota e as recusas são os mesmos, e sem chave o TraceBot continua funcionando no modo básico. A ressalva é que ela é uma mudança grande feita no último dia, por isso a congelamos logo em seguida.

---

## Evidência

As duas primeiras saídas são o teste do C1 rodado **antes** de cada correção, em 16/12/2026, para mostrar que ele falhava. Em seguida vêm os trechos dos testes da Fase 9 (T28–T36) rodados **antes** de cada implementação. Depois vêm os testes da Fase 10 antes e depois da implementação. As saídas finais (`npm test`, navegador, infraestrutura, índice, avaliação ao vivo, lint e formatação) estão em "Saídas finais, depois das correções do feedback" e foram executadas em 17/12/2026, depois das correções pedidas pelo feedback do laboratório.

### C1 antes da correção (teste falhando)

```text
$ cd src/backend && node --test --test-name-pattern="rule that is not in the knowledge base" src/features/agent/agentRoutes.test.js
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (82.1882ms)
ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 351.5968

✖ failing tests:

test at src\features\agent\agentRoutes.test.js:217:1
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (82.1882ms)
  AssertionError [ERR_ASSERTION]: O que diz a regra 5?
  + actual - expected

    {
  +   answer: 'A R04 trata de fornecedores críticos.',
  +   coverage: 'full',
  -   answer: 'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.',
  -   coverage: 'none',
      remaining: 29,
  +   sources: [
  +     {
  +       excerpt: '## Objetivo\n' +
  +         '\n' +
  +         'Dar visibilidade a riscos diretos e indiretos que chegam por relações de dependência entre fornecedores.',
  +       id: 'R04',
  +       route: '/politicas-e-padroes',
  +       title: 'Risco na cadeia de fornecimento'
  +     }
  +   ]
  -   sources: [],
  -   suggestedRoute: '/politicas-e-padroes'
    }

      at TestContext.<anonymous> (file:///C:/Users/huann/dev/ada/especificar-e-construir-com-ia/bruna-e-huann/auditTrace/src/backend/src/features/agent/agentRoutes.test.js:257:12)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1389:7)
      at async startSubtestAfterBootstrap (node:internal/test_runner/harness:387:3) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: { answer: 'A R04 trata de fornecedores críticos.', sources: [ [Object] ], coverage: 'full', remaining: 29 },
    expected: { answer: 'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.', sources: [], coverage: 'none', remaining: 29, suggestedRoute: '/politicas-e-padroes' },
    operator: 'deepStrictEqual',
    diff: 'simple'
  }
```

### C1, segunda rodada, antes da correção (teste falhando)

```text
$ cd src/backend && node --test --test-name-pattern="rule that is not in the knowledge base" src/features/agent/agentRoutes.test.js
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (130.2494ms)
ℹ tests 1
ℹ suites 0
ℹ pass 0
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 656.9592

✖ failing tests:

test at src\features\agent\agentRoutes.test.js:217:1
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (130.2494ms)
  AssertionError [ERR_ASSERTION]: e sobre a 12ª regra?
  + actual - expected

    {
  +   answer: 'A R04 trata de fornecedores críticos.',
  +   coverage: 'full',
  -   answer: 'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.',
  -   coverage: 'none',
      remaining: 26,
  +   sources: [
  +     {
  +       excerpt: '## Comportamento\n' +
  +         '\n' +
  +         'A análise percorre recursivamente as dependências e retorna um caminho de evidência por fornecedor de risco, além dos ciclos. A regra é consultiva e não gera alertas persistidos.',
  +       id: 'R04',
  +       route: '/politicas-e-padroes',
  +       title: 'Risco na cadeia de fornecimento'
  +     }
  +   ]
  -   sources: [],
  -   suggestedRoute: '/politicas-e-padroes'
    }

      at TestContext.<anonymous> (file:///C:/Users/huann/dev/ada/especificar-e-construir-com-ia/bruna-e-huann/auditTrace/src/backend/src/features/agent/agentRoutes.test.js:264:12)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
      at async Test.run (node:internal/test_runner/test:1389:7)
      at async startSubtestAfterBootstrap (node:internal/test_runner/harness:387:3) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: { answer: 'A R04 trata de fornecedores críticos.', sources: [ [Object] ], coverage: 'full', remaining: 26 },
    expected: { answer: 'Esse conteúdo não está na base de regras. Posso ajudar com perguntas sobre as regras de auditoria.', sources: [], coverage: 'none', remaining: 26, suggestedRoute: '/politicas-e-padroes' },
    operator: 'deepStrictEqual',
    diff: 'simple'
  }
```

### Fase 9 antes de cada implementação (testes falhando)

Trechos das saídas: só as linhas dos testes que falharam, a contagem e o motivo. Na T33, o primeiro erro de sintaxe é do próprio arquivo de teste recém-criado (um trecho copiado a mais), corrigido antes de rodar o teste de navegador de novo.

#### T28 — cota semanal no limitador

```text
SyntaxError: The requested module './index.js' does not provide an export named 'DEFAULT_WEEKLY_LIMIT'
✖ src\features\agent\limiter.test.js (72.5545ms)
ℹ tests 1
ℹ pass 0
ℹ fail 1
```

#### T29 — contrato HTTP da cota (21 testes de rota e de avaliação falhando; abaixo os primeiros)

```text
✖ POST returns a grounded response, remaining quota, and structured logs without content (83.2873ms)
✖ logs invalid agent requests without including the submitted question (11.9975ms)
✖ returns the standard refusal without calling the LLM when retrieval has no match (9.1418ms)
✖ refuses questions about a rule that is not in the knowledge base without calling the LLM (9.7683ms)
✖ resolves a follow-up reference from the same conversation history (8.6854ms)
✖ debits a session question for out-of-scope, operational, and unsupported-standard refusals (7.3969ms)
✖ refuses requests to perform write actions without calling the LLM (7.8405ms)
✖ prompt injection cannot add tools or replace grounded fake output (6.2442ms)
✖ includes the permitted purchase route in operational-data refusals (7.0242ms)
✖ a generated refusal with no source consumes a session question (7.5706ms)
✖ rejects questions over 500 characters and keeps the failed request quota (6.2552ms)
✖ POST requires X-Agent-Client and returns the weekly remaining and resetsAt (5.1455ms)
✖ blocks a client after the weekly limit with AGENT_WEEKLY_LIMIT and resetsAt (5.3772ms)
✖ a new conversation from the same client keeps the weekly count (13.2434ms)
```

#### T30 — código anônimo do navegador e API

```text
✖ agent client ID is created once in localStorage and reused (297.9965ms)
✖ agent API sends the client header, JSON request and a 60-second timeout (0.8355ms)
✖ agent API rejects malformed responses and a missing client ID (0.1605ms)
✖ agent quota API returns limit, remaining and resetsAt (0.182ms)
ℹ tests 4
ℹ pass 0
ℹ fail 4
```

#### T31 — conversa única no store

```text
✖ agent store keeps a single conversation and the server quota in sessionStorage (925.6003ms)
✖ resetSession clears the conversation, creates a new conversation ID and keeps the client ID (1.2133ms)
✖ agent store clears the conversation when the identity changes and keeps the client ID (0.364ms)
ℹ tests 3
ℹ pass 0
ℹ fail 3
```

#### T32 — textos da cota

```text
✖ quota counter shows remaining, limit and renewal in days (348.3111ms)
✖ quota counter before the first question shows 150 of 150 without renewal (0.7962ms)
✖ weekly limit notice includes the renewal and the counter warns at 15 or fewer (0.1453ms)
ℹ tests 3
ℹ pass 0
ℹ fail 3
```

#### T33 — botão flutuante e fim do `/agent`

```text
✖ agent launcher renders the Trace button with the tooltip and no panel before the first click (363.7216ms)
✖ navigation has no agent item and /agent falls to the not found page (0.795ms)
ℹ tests 2
ℹ pass 0
ℹ fail 2
SyntaxError: Unexpected token 'const'
✖ src\frontend\test\agentPanel.browser.test.js (55.7968ms)
ℹ tests 1
ℹ fail 1
  ✖ nenhuma requisição ao assistente acontece antes do primeiro clique (15848.4638ms)
  ✖ o botão aparece nas telas do sistema e não no site público (15409.8319ms)
✖ TraceBot flutuante nas telas do sistema (32393.4907ms)
ℹ tests 3
ℹ pass 0
ℹ fail 3
✖ nenhuma requisição ao assistente acontece antes do primeiro clique (15848.4638ms)
✖ o botão aparece nas telas do sistema e não no site público (15409.8319ms)
```

#### T34 — painel e "Reiniciar sessão"

```text
✖ agent panel header shows TraceBot, the Trace avatar, Minimizar and Reiniciar sessão without session badges (1271.912ms)
ℹ tests 1
ℹ pass 0
ℹ fail 1
  ✖ Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga (13965.5431ms)
✖ TraceBot flutuante nas telas do sistema (18761.2332ms)
ℹ tests 4
ℹ pass 2
ℹ fail 2
✖ Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga (13965.5431ms)
```

#### T35 — comportamento do painel

```text
  ✖ o painel não bloqueia a página e continua aberto com a conversa ao trocar de tela (536.2595ms)
  ✖ a roda do mouse sobre as mensagens rola a conversa (613.8777ms)
  ✖ Minimizar e Esc devolvem o foco ao botão sem apagar a conversa (606.0212ms)
  ✖ o botão mostra carregamento e depois resposta nova quando o painel está minimizado (14409.6223ms)
  ✖ em 640 px o painel ocupa a tela inteira (534.3034ms)
✖ TraceBot flutuante nas telas do sistema (22226.8875ms)
ℹ tests 9
ℹ pass 3
ℹ fail 6
✖ o painel não bloqueia a página e continua aberto com a conversa ao trocar de tela (536.2595ms)
✖ a roda do mouse sobre as mensagens rola a conversa (613.8777ms)
✖ Minimizar e Esc devolvem o foco ao botão sem apagar a conversa (606.0212ms)
✖ o botão mostra carregamento e depois resposta nova quando o painel está minimizado (14409.6223ms)
✖ em 640 px o painel ocupa a tela inteira (534.3034ms)
```

#### T36 — preparação da API e cota na primeira abertura

```text
  ✖ a primeira abertura aquece a API e mostra a cota antes da primeira pergunta (14391.4544ms)
✖ TraceBot flutuante nas telas do sistema (24282.6833ms)
ℹ tests 10
ℹ pass 8
ℹ fail 2
✖ a primeira abertura aquece a API e mostra a cota antes da primeira pergunta (14391.4544ms)
```

### Fase 10 antes da implementação (testes falhando)

Rodada de 17/12/2026, com os testes de T38 a T52 escritos e nenhum código de produção alterado. Nenhum teste usa rede: o Gemini é simulado por `fetch` e clientes falsos com respostas gravadas (`fixtures/gemini/*.json`), e os testes de rota recebem um `fetch` que lança erro se for chamado. `npm run lint` e `npm run format:check` passam com os testes novos.

| Suíte | Testes | Passam | Falham | Observação |
| :--- | ---: | ---: | ---: | :--- |
| `npm run test:backend` | 194 | 139 | 55 | 53 testes novos e 2 existentes reescritos para o novo contrato |
| `node --test src/backend/test/infrastructure.test.js` | 14 | 13 | 1 | Falha só o teste do `render.yaml` (T52) |
| `npm run test:frontend` | 72 | 65 | 4 | 3 testes de navegador pulados (sem `AUDITTRACE_BROWSER_BIN`) |

Motivos das falhas, conferidos um a um:

- **Módulo ainda inexistente** (`ERR_MODULE_NOT_FOUND`): `agentConfig.js`, `basicAnswerer.js`, `geminiClient.js`, `embedder.js`, `geminiLlmAdapter.js`, `vectorStore.js`, `hybridRetriever.js` e `scripts/buildAgentIndex.js`. Os módulos novos são importados dentro de cada teste, por isso cada ausência derruba só os testes que dependem dela.
- **Comportamento ainda ausente** (asserção): sem chave a rota responde `503` em vez de `200` em modo básico; `getLlmProviderName` devolve `unconfigured` em vez de `gemini`/`basic`; `LLM_PROVIDER=basic` é "não suportado"; os trechos não têm `chunkId`, `contentHash` nem `embeddingText`; a pergunta sobre `A.8.24` ainda chama o LLM (responde "A resposta fundamentada na R02."); o `/health` não tem `model`, `mode`, `retrieval` nem `vectorIndex`; os scripts do backend não carregam o `.env` da raiz; não há script `agent:index`; `render.yaml` não declara `GEMINI_API_KEY`; o índice `knowledge-index/vectors.json` não existe.
- **Frontend:** `sendAgentMessage` aceita `mode: "turbo"`; o store descarta `mode`; não há aviso de modo básico; o aviso de privacidade ainda é só "Não digite dados pessoais.".
- **Testes existentes reescritos:** "uses the basic answerer without a key, in demo or not, and rejects unsupported providers" (antes exigia erro sem provedor fora do demo) e "mounts and serves agent routes…" (o provedor sem chave passa de `fake` a `basic`). O teste de cotas deixou de comparar o `/health` inteiro e passou a conferir só os campos dele.

Três testes novos já passam, de propósito, porque protegem contra regressão e não dependem de código novo: "an ISO control present in refs still reaches retrieval" (a guarda nova não pode recusar `A.5.3`), "no versioned source or config file contains a Google API key" e "a basic-mode refusal does not show the notice without AI".

O teste da T44 ("the committed vector index matches…") só passa depois que a dupla rodar `npm run agent:index` com a `GEMINI_API_KEY` no `.env`, já que é a única etapa que precisa da API de verdade.

### Fase 10 depois da implementação

Rodada de 17/12/2026, em `bruna-e-huann/auditTrace/`, depois da T52 e com o índice gerado pela dupla.

| Verificação | Resultado |
| :--- | :--- |
| `npm run test:backend` | 194 testes, 194 passam |
| `node --test src/backend/test/infrastructure.test.js` | 14 testes, 14 passam |
| `npm run test:frontend` | 72 testes: 69 passam e 3 de navegador são pulados (sem `AUDITTRACE_BROWSER_BIN`) |
| `npm run agent:index:check` | `Índice vetorial em dia: 17 trechos (gemini-embedding-001, 768 dimensões).` |
| `npm run lint` | 0 erros; 1 aviso que já existia (`AgentMessage.jsx`, `key` com índice) |
| `npm run format:check` | `All matched files use Prettier code style!` |
| Grep de somente leitura da T27 | nenhuma linha (código de saída 1) |

Nessas rodadas, o teste do frontend "waitForApiReady only accepts /health payloads with status ok" falhou de vez em quando e passou ao rodar de novo. Ele e mais dois testes com a mesma causa foram corrigidos depois do feedback (C8). Nas saídas finais, o `npm test` passa inteiro.

**Avaliação ao vivo** (`npm run agent:eval:live`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `AGENT_MIN_SIMILARITY=0.55`). Registramos as duas rodadas que fecharam a fase:

| Medida | Rodada da dupla | Rodada final | Meta |
| :--- | ---: | ---: | ---: |
| Paráfrases com a regra certa no top 3 da busca híbrida | 12 de 12 | 12 de 12 | — |
| Paráfrases com a regra certa entre as fontes citadas | 12 de 12 | 11 de 12 | 11 |
| Perguntas fora da base recusadas | 6 de 6 | 4 de 6 | 6 |

- **Rodada da dupla:** rodada com a própria chave e informada ao agente; a saída completa não foi colada. As duas metas foram atingidas.
- **Rodada final:** rodada pelo agente depois das correções do feedback, com a saída completa em "Saídas finais". A busca acertou 12 de 12. Uma paráfrase da R02 ("Existe alguma regra sobre separação de funções?") recebeu do Gemini uma resposta sem fonte válida, e o validador a trocou pela recusa padrão (`rejected_no_source`): o princípio 1 funcionou, mas a pergunta ficou sem resposta. Duas perguntas fora da base pegaram a cota gratuita do Google esgotada (`429 RESOURCE_EXHAUSTED`), consumida pelas rodadas do dia; o TraceBot caiu no modo básico, que responde com o trecho mais próximo em vez de recusar, e as duas contaram como erro.

O resultado varia de uma rodada para outra, com a cota e com o próprio modelo. Por isso a avaliação ao vivo fica fora do CI, e os testes automatizados usam respostas gravadas. Como o escopo está congelado (A5), não mexemos no prompt nem no modo básico por causa dessa rodada. Numa primeira rodada com o mesmo modelo, duas perguntas (uma paráfrase da R03 e uma pergunta fora da base) receberam `503 UNAVAILABLE` do Google e a nossa API devolveu `502 AGENT_PROVIDER_ERROR` sem descontar a cota (CA11.7), o que deixou o placar em 11 de 12 e 5 de 6. Nenhuma resposta gerada citou fonte errada ou respondeu fora da base em nenhuma das rodadas.

**Validação manual no localhost** (17/12/2026, `GEMINI_MODEL=gemini-3.5-flash-lite`), feita pela dupla com o backend em modo demo (`node --env-file=.env src/backend/src/server.js --demo`) e o frontend (`npm run dev --workspace=@audittrace/frontend`): o TraceBot recusou “qual é a capital da Austrália?” com a recusa padrão e **sem** o aviso “Resposta montada direto da base de regras, sem IA.”. Ou seja, a recusa veio da IA (modo `ai`), e não do modo básico (CA11.9 e roteiro manual §10 da rastreabilidade).

### Saídas finais, depois das correções do feedback

Rodadas de 17/12/2026, em `bruna-e-huann/auditTrace/`, depois dos commits de correção do feedback do laboratório (A1, A2, A3, A5 e C8). Saídas completas e sem edição, exceto onde indicado. As linhas de log JSON que o backend escreve durante os testes (uma por requisição ao assistente, sem pergunta, resposta nem chave) foram retiradas.

#### Testes (`npm test`)

O `npm test` roda o backend e o frontend. Os 3 testes `skipped` do frontend precisam de um navegador real e aparecem rodados na seção seguinte.

```text
$ npm test

> test
> npm run test:backend && npm run test:frontend


> test:backend
> npm run test --workspace=@audittrace/backend


> test
> node --test "src/**/*.test.js"

✔ official demo API serves one seeded catalog and linked governance records (1997.9479ms)
✔ official API applies live R01 and R02; a new session restores both (359.074ms)
✔ default application mode remains distinct and cannot accept seeded services (81.6993ms)
✔ integrated demo rejects incomplete services rather than using defaults (138.0987ms)
✔ the HTTP controller reuses the evidence projection from the prepared alert service (281.7653ms)
✔ official demo API accepts an assessment after the operational clock advances (292.8623ms)
✔ fresh session contains only eight planned suppliers and twelve linked purchases (336.3714ms)
✔ assessments, R03, R04, convergence, cycle and isolated node reflect service rules (34.4368ms)
✔ historical alerts and audit remain linked; reserved R01 and R02 stay untouched until presentation (69.1528ms)
✔ operational supplier clock advances independently from scenario dates (17.3622ms)
✔ R01 and R02 execute on a disposable instance and a fresh instance resets all effects (90.5442ms)
✔ loads validated rules and ISO reference sections from the knowledge base (41.5166ms)
✔ rejects invalid frontmatter and duplicate document IDs (109.3806ms)
✔ rejects malformed or incomplete frontmatter and missing sections (78.2709ms)
✔ BM25 ranks relevant Portuguese sections and honors limit and minimum score (83.4276ms)
✔ validates retriever inputs (1.1901ms)
✔ each section gets a stable chunkId and a contentHash of its embedding text (34.4776ms)
✔ embedding text prefixes the document id, title, section title and refs (29.5321ms)
✔ sections longer than AGENT_CHUNK_MAX_CHARS are split by paragraph and keep the heading (81.5212ms)
✔ changing a section text changes only its contentHash (48.9123ms)
✔ hybrid retrieval finds a chunk that only matches by vector (88.6344ms)
✔ hybrid retrieval keeps exact code matches from BM25 first (R03, A.5.19) (73.5251ms)
✔ RRF merges both rankings and returns at most five chunks (17.9327ms)
✔ returns no chunks when neither BM25 nor vector passes the cut (18.4198ms)
✔ falls back to BM25 only and reports retrieval lexical when embedQuery fails or times out after 5 s (137.8805ms)
✔ POST returns a grounded response, remaining quota, and structured logs without content (1327.0092ms)
✔ logs invalid agent requests without including the submitted question (215.4104ms)
✔ returns the standard refusal without calling the LLM when retrieval has no match (91.0468ms)
✔ refuses questions about a rule that is not in the knowledge base without calling the LLM (448.9515ms)
✔ resolves a follow-up reference from the same conversation history (89.665ms)
✔ debits a session question for out-of-scope, operational, and unsupported-standard refusals (99.3624ms)
✔ refuses requests to perform write actions without calling the LLM (132.6554ms)
✔ prompt injection cannot add tools or replace grounded fake output (82.8214ms)
✔ includes the permitted purchase route in operational-data refusals (49.5979ms)
✔ a generated refusal with no source consumes a session question (76.3469ms)
✔ rejects questions over 500 characters and keeps the failed request quota (198.2766ms)
✔ POST requires X-Agent-Client and returns the weekly remaining and resetsAt (197.6717ms)
✔ blocks a client after the weekly limit with AGENT_WEEKLY_LIMIT and resetsAt (95.2442ms)
✔ a new conversation from the same client keeps the weekly count (152.6028ms)
✔ GET quota returns the weekly quota without calling the LLM or debiting (102.1226ms)
✔ trims history to the last ten exchanges before retrieval and generation (75.6126ms)
✔ enforces IP and global quotas from environment and reports the global cap in health (175.7463ms)
✔ returns 504 on timeout, aborts the provider, and releases session and IP reservations (173.7514ms)
✔ provider errors do not debit the session question quota (87.0378ms)
✔ mounts and serves agent routes in standard and demo application compositions (174.417ms)
✔ an ISO control absent from every refs is refused without calling the embedder or the LLM (76.9534ms)
✔ an ISO control present in refs still reaches retrieval (76.0627ms)
✔ without a key the answer comes in basic mode with sources, mode basic and one question debited (58.0069ms)
✔ a 429 from generation answers in basic mode, debits one question and starts the cooldown (101.9496ms)
✔ during cooldown the provider is not called and the answer comes in basic mode (101.616ms)
✔ after the cooldown the next question calls the provider again (55.348ms)
✔ an invalid key answers in basic mode and logs provider_auth_error (96.1237ms)
✔ a 503 from generation is retried once and then returns AGENT_PROVIDER_ERROR without debit (65.7764ms)
✔ an embedding failure answers with lexical retrieval and the AI still generates (70.5946ms)
✔ health reports provider, model, mode, retrieval and vector index without the key (93.5993ms)
✔ logs include mode, retrieval and fallbackReason and never the question, answer or key (75.8298ms)
✔ 30-case evaluation set matches expected sources and coverage with the fake adapter (2180.8565ms)
✔ paraphrase cases reach the expected rule through the vector side (460.7677ms)
✔ absent rules and controls are refused even with similar vectors (144.8422ms)
✔ sends the key only in the x-goog-api-key header, never in the URL (274.6961ms)
✔ maps 429 RESOURCE_EXHAUSTED to ProviderQuotaError with retryAfterMs from RetryInfo (42.8086ms)
✔ maps API_KEY_INVALID, 401, 403 and unknown model 404 to ProviderAuthError (27.1671ms)
✔ maps 500, 503 and network failures to ProviderTransientError (13.8261ms)
✔ propagates AbortSignal as AbortError (7.9994ms)
✔ error messages and causes never contain the API key (21.8339ms)
✔ embedDocuments uses batchEmbedContents with RETRIEVAL_DOCUMENT in batches of at most 100 (48.4406ms)
✔ embedQuery uses RETRIEVAL_QUERY and the configured outputDimensionality (15.898ms)
✔ returned vectors are L2-normalized (10.3993ms)
✔ deterministic embedder returns the same normalized vector for the same text (34.1677ms)
✔ request has systemInstruction, maps assistant to model, and has no tools or toolConfig (23.3582ms)
✔ request asks for JSON with the answer, sourceIds, coverage and suggestedRoute schema (12.3929ms)
✔ returns the concatenated text and usage from usageMetadata (18.4294ms)
✔ a blocked or empty candidate becomes text that the validator turns into the default refusal (42.5349ms)
✔ actorId and identity fields never appear in the request body (64.3536ms)
✔ configures IP and global quotas from environment with documented defaults (16.7759ms)
✔ configures the weekly limit from AGENT_WEEKLY_LIMIT with a default of 150 (4.0544ms)
✔ rejects invalid quota configuration at construction (1.4661ms)
✔ weekly quota counts per client and starts the window on the first committed question (5.4663ms)
✔ weekly quota resets seven days after the first counted question (1.846ms)
✔ getQuota reads remaining and resetsAt without debiting (1.5113ms)
✔ weekly and IP reservations are debited only when committed (1.7538ms)
✔ enforces the weekly quota including concurrent reservations (2.1506ms)
✔ counts actual LLM calls toward the global UTC-day cap and resets the next day (21.6362ms)
✔ selects the fake adapter by configuration and returns deterministic JSON (18.2794ms)
✔ uses the basic answerer without a key, in demo or not, and rejects unsupported providers (4.3157ms)
✔ selects gemini when GEMINI_API_KEY is set and basic otherwise, in demo and outside demo (1.0402ms)
✔ LLM_PROVIDER=basic forces basic mode even with a key (1.1697ms)
✔ requires GEMINI_MODEL when the gemini provider is selected (3.9976ms)
✔ rejects invalid AGENT_MIN_SIMILARITY, AGENT_EMBEDDING_DIMENSIONS and AGENT_CHUNK_MAX_CHARS (3.0429ms)
✔ backend scripts load the root and backend .env files and .env.example documents Gemini (9.2481ms)
✔ basic answerer builds an extractive answer with sources from the retrieved chunks (11.8093ms)
✔ createFakeLlmAdapter remains an alias of the basic answerer for existing tests (7.028ms)
✔ fake adapter validates its inputs and honors an aborted signal (18.3707ms)
✔ fake adapter answers from retrieved text and marks only known coverage (4.3509ms)
✔ fake adapter refuses unsupported standards and operational questions with internal routes (5.4838ms)
✔ maps cited source IDs to trusted frontmatter labels and retrieved text (0.9892ms)
✔ refuses malformed JSON, invalid shapes, unknown sources, and unsupported routes (5.0862ms)
✔ replaces full or partial answers without source IDs with the standard refusal (30.9609ms)
✔ normalizes coverage none to a refusal and preserves only an allowed internal route (10.6615ms)
✔ rejects source IDs when no retrieved chunks were supplied (2.0256ms)
✔ the committed vector index matches the knowledge base, model and dimensions (69.7188ms)
✔ loads a valid index, rejects a malformed one and treats a different model or dimensions as fully stale (135.9693ms)
✔ search returns chunks by cosine similarity above minSimilarity, best first, honoring limit (57.3212ms)
✔ chunks whose contentHash differs from the knowledge base are reported as stale and never returned (14.6149ms)
✔ a missing index file yields an empty store and lexical-only mode instead of throwing (32.9563ms)
✔ writeIndex writes atomically through a temporary file (34.1452ms)
✔ agent:index embeds only new or changed chunks and reuses unchanged vectors (60.6426ms)
✔ agent:index without GEMINI_API_KEY exits with a clear message and keeps the existing index (155.1578ms)
✔ agent:index --check exits 1 listing stale and missing chunkIds without network (215.4149ms)
✔ agent:index is available from the backend and the monorepo root (18.0052ms)
✔ src\features\alerts\alertFilters.test.js (1007.9141ms)
✔ src\features\alerts\alertQueue.test.js (712.3585ms)
✔ src\features\alerts\alertRoutes.test.js (4298.764ms)
✔ src\features\alerts\alerts.test.js (4022.5987ms)
✔ src\features\alerts\supabaseAlertRepository.test.js (4083.1264ms)
✔ src\features\audit\audit.test.js (2866.6956ms)
✔ Supabase audit repository maps the target table and columns (17.0501ms)
✔ Supabase evidence repository maps evidence fields and table (5.0317ms)
✔ Supabase audit reads are ordered by the persisted sequence number (7.6169ms)
✔ Supabase audit findLast queries only the highest sequence number (2.1362ms)
✔ Supabase audit findAll paginates beyond the PostgREST row limit (13.7625ms)
✔ Supabase repositories surface invalid rows and preserve unavailable errors (8.9527ms)
✔ GET /audit-events returns the documented success envelope (330.985ms)
✔ GET /audit-events rejects unsupported and repeated query parameters (77.1114ms)
✔ GET /audit-events surfaces missing Supabase configuration as 503 (25.0854ms)
✔ a base vazia retorna centavos exatos, contagens zeradas e cobertura indefinida (15.2928ms)
✔ agrega estados e preserva centavos acima do intervalo seguro do Number (50.43ms)
✔ conta alertas registrados, associa fornecedores por entidade e separa as três classificações (179.9886ms)
✔ cobertura exige uma evidência existente com vínculo direto ao alerta e elimina duplicatas (2.5884ms)
✔ ordena datas reais com fuso, desempata por ID ou sequência e limita o recorte (2.0716ms)
✔ API demonstrativa distingue permissão 403 de R02 409 e mantém a sessão (1100.5344ms)
✔ guarda e consulta uma compra pelo ID (9.5726ms)
✔ lista as compras na ordem em que foram inseridas (2.8643ms)
✔ recusa um ID duplicado e preserva a primeira compra (8.7785ms)
✔ rejeição não permite que o retorno altere o registro armazenado (12.6251ms)
✔ API executa R02 e R01, preserva histórico e exige reaprovação (1214.5312ms)
✔ API demonstrativa devolve erro padronizado para JSON malformado (68.3522ms)
✔ cadastra uma compra com ID e situação pendente (33.2648ms)
✔ recusa valores inválidos sem guardar uma compra (11.2161ms)
✔ recusa cadastro sem fornecedor (2.2208ms)
✔ consulta a fonte de fornecedores antes de criar compra integrada (2.1515ms)
✔ consulta uma compra pelo ID e avisa quando ela não existe (1.8255ms)
✔ lista as compras cadastradas pelo serviço (3.1514ms)
✔ bloqueia autoaprovação após persistir alerta e auditoria (4.8269ms)
✔ aprova uma compra quando o ator é diferente do solicitante (4.7764ms)
✔ R01 invalida aprovação, registra efeitos e permite nova aprovação (30.5536ms)
✔ valor igual não invalida a aprovação nem gera alerta (4.2138ms)
✔ falha na auditoria descarta alteração, invalidação e alerta (3.8041ms)
✔ falha na auditoria da R02 não deixa alerta parcial nem aprovação (2.2436ms)
✔ editar compra pendente não dispara R01 (0.989ms)
✔ R02 rejeita IDs com espaços sem normalização silenciosa (2.5048ms)
✔ limita centavos ao alcance positivo de numeric(12,2) (2.2452ms)
✔ preserva descrição e justificativa opcionais e expõe rastreabilidade real (3.518ms)
✔ falha na criação do alerta não produz efeito parcial em R01 (2.3766ms)
✔ rejeição demonstrativa preserva histórico e registra decisão sem alerta (5.5266ms)
✔ falha de auditoria não deixa rejeição parcial no mock (1.6813ms)
✔ alternância demonstrativa preserva compras e aplica permissões no backend (13.0057ms)
✔ ator com dupla capacidade ativa R02; ator desconhecido é recusado (4.184ms)
✔ exposes supplier and policy listings through the API envelope (538.9692ms)
✔ supports supplier CRUD and returns explicit validation errors (400.4993ms)
✔ records assessments and computes risk paths and cycles (96.4266ms)
✔ mantém envelopes oficiais em erros 400, 404 e 409 (51.7093ms)
✔ falha inesperada usa HTTP 500 sem expor detalhes internos (74.2962ms)
✔ repository recusa cadastro com identificador duplicado (48.5575ms)
✔ avaliações concorrentes recebem IDs distintos no repository assíncrono (19.2768ms)
✔ atualizações concorrentes de campos distintos são preservadas (9.2878ms)
✔ exclusão e inclusão concorrentes não deixam dependências órfãs (13.9885ms)
✔ exclusão anterior à inclusão rejeita vínculo ao fornecedor removido (10.1579ms)
✔ entradas ausentes e tipos inválidos retornam VALIDATION_ERROR (7.502ms)
✔ serializa cadastros concorrentes e preserva IDs únicos (12.3961ms)
✔ serializa alterações concorrentes sem perder dependências (10.732ms)
✔ finds direct and indirect risks and records each evidence path once (3.4539ms)
✔ detects reachable dependency cycles without looping (1.1672ms)
✔ DFS acadêmica: isolado, autoaresta, convergência e cadeia sem risco (1.8854ms)
✔ identificador de memória ignora IDs fora do padrão sem gerar NaN (0.9378ms)
✔ recusa exclusão de fornecedor referenciado por compras (1.6042ms)
✔ returns R03 for critical suppliers without a current assessment (1.5031ms)
✔ records an assessment score and classifies risk from five criteria (1.1257ms)
✔ rejects invalid assessment input and self-dependency (3.2444ms)
✔ R01, R02 and FIFO review share purchases, alerts and the audit chain (1003.8954ms)
✔ Alertas e Dashboard derivam disponibilidade da mesma evidência vinculada (181.757ms)
✔ purchases use the demo supplier catalog and protect referenced suppliers (138.7503ms)
✔ supplier deletion waits for a concurrent purchase to confirm its reference (157.7207ms)
✔ a purchase concurrent with supplier deletion is rejected after deletion commits (138.3214ms)
✔ demo policies and supplier checks use the PR #38 catalog, assessment and DFS contracts (211.1442ms)
✔ R01 discards staged changes on a failed alert write and can retry (253.0322ms)
✔ R01 discards staged changes on a failed audit write and can retry (405.3804ms)
✔ R02 discards staged changes on a failed alert write and can retry (725.7948ms)
✔ R02 discards staged changes on a failed audit write and can retry (292.2371ms)
✔ the demo starts empty per app instance and requires explicit selection (275.7947ms)
✔ the FIFO snapshot holds the coordinator during concurrent creation (188.9455ms)
✔ the FIFO snapshot holds the coordinator during concurrent last-alert review (127.9542ms)
✔ dashboard waits for concurrent approval invalidation before reading the full snapshot (80.9228ms)
✔ failed dashboard reads return an API error and allow a later refresh (44.8541ms)
ℹ tests 194
ℹ suites 0
ℹ pass 194
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 21618.6598

> test:frontend
> node --test "src/frontend/test/*.test.js"

✔ agent client ID is created once in localStorage and reused (33399.2809ms)
✔ agent API sends the client header, JSON request and a 60-second timeout (38.0221ms)
✔ agent API rejects malformed responses and a missing client ID (17.4557ms)
✔ agent quota API returns limit, remaining and resetsAt (17.729ms)
✔ agent health API returns the server health payload (4.4202ms)
✔ agent message renders markdown without raw HTML and restricts links to internal routes (145.9617ms)
✔ agent store keeps a single conversation and the server quota in sessionStorage (7.5412ms)
✔ resetSession clears the conversation, creates a new conversation ID and keeps the client ID (2.0139ms)
✔ agent store clears the conversation when the identity changes and keeps the client ID (2.4982ms)
✔ quota counter shows remaining, limit and renewal in days (1.429ms)
✔ quota counter before the first question shows 150 of 150 without renewal (0.825ms)
✔ weekly limit notice includes the renewal and the counter warns at 15 or fewer (1.1942ms)
✔ agent launcher renders the Trace button with the tooltip and no panel before the first click (39.2954ms)
✔ navigation has no agent item and /agent falls to the not found page (165.3227ms)
✔ agent panel header shows TraceBot, the Trace avatar, Minimizar and Reiniciar sessão without session badges (115.996ms)
✔ agent API keeps the answer mode and rejects an unknown mode (3.8412ms)
✔ agent store keeps the answer mode in the conversation and in sessionStorage (2.7788ms)
✔ a basic-mode answer with content shows the notice without AI (43.9938ms)
✔ a basic-mode refusal does not show the notice without AI (12.115ms)
✔ the privacy notice says questions are processed by an external AI service (40.2542ms)
﹣ TraceBot flutuante nas telas do sistema (5.4864ms) # Defina AUDITTRACE_BROWSER_BIN para executar no navegador
✔ normalizes success envelopes and composes query parameters (15236.2343ms)
✔ sends JSON bodies and honors configured headers (14.8682ms)
✔ returns null for HTTP 204 and empty success bodies (2.4966ms)
✔ normalizes API error envelopes (5.1673ms)
✔ classifies malformed and unexpected response envelopes (12.5403ms)
✔ classifies network failures (5.1626ms)
✔ classifies cancellation before a response (1.763ms)
✔ classifies cancellation while reading the response body (56.0435ms)
✔ ends a read that never responds and allows a subsequent request (44.0561ms)
✔ discard a late response after a new request replaces the old one (5.1359ms)
✔ the deadline also applies to a response body that never completes (48.8378ms)
✔ waitForApiReady retries transient failures on /health until API responds (432.1404ms)
✔ waitForApiReady stops after total deadline expires (366.4039ms)
✔ waitForApiReady does not retry 4xx errors (3.6981ms)
✔ waitForApiReady only accepts /health payloads with status ok (181.9915ms)
✔ waitForApiReady retries RESPONSE_READ_ERROR during health polling (35.5801ms)
✔ validateApiBaseUrl accepts strict https /api URLs and rejects invalid forms (15.9398ms)
✔ doesRouteRequireApi preserves isolated previews and independent demo modes (17.5269ms)
✔ route classification follows React Router matching for slashes and case (9.6257ms)
✔ validateApiBaseUrl messages never include the received value (3.1305ms)
✔ validateApiBaseUrl CLI exits 1 without printing sensitive values (8464.9709ms)
﹣ prontidão da API protege consultas sem quebrar modos demonstrativos (5.872ms) # Defina AUDITTRACE_BROWSER_BIN para executar no navegador
✔ filters events by Portuguese labels, names and IDs, ignoring accents (32.8291ms)
✔ date bounds include the selected day in Brasília and ordering is chronological (2.8376ms)
✔ uses explicit evidence-to-event IDs and supports alert-only records (2.1124ms)
✔ keeps purchases and suppliers with the same ID separate in filters, timelines and evidence links (1.9457ms)
✔ accepts leap days in URL filters and ignores invalid formats and impossible dates (3.4811ms)
✔ discards a selected event or evidence when leaving its source (1.434ms)
✔ rejects the entire API response when two events share an ID (12801.8588ms)
✔ consulta a API por padrão e propaga o sinal de cancelamento (27278.1164ms)
✔ a consulta isolada do popover solicita apenas alertas abertos (6.6666ms)
✔ falhas de rede, modo indisponível e envelopes inválidos jamais selecionam a fixture (9.8625ms)
✔ a fixture só é lida por seleção explícita e não consulta a API (1.795ms)
✔ replica a contagem e a cabeça da fila a partir de uma única resposta e rejeita recortes inconsistentes (14.4381ms)
✔ a consulta compartilhada da fila distingue vazio confirmado, rota ausente e resposta inválida (17.3718ms)
✔ a fila apresenta falhas de comunicação e tempo limite como erros recuperáveis (2.9444ms)
✔ formata centavos sem arredondar e monta recortes a partir dos campos da API (6.397ms)
✔ o link da matriz combina política exata, severidade e estado sem substituir a busca textual (4.0864ms)
✔ controles de aba mantêm os painéis durante carregamento, erro e recuperação (368.7051ms)
﹣ refinamento visual e navegação dos módulos (4.9175ms) # Defina AUDITTRACE_BROWSER_BIN para executar no navegador
✔ combines accent-insensitive search and module filters (14631.2646ms)
✔ uses API records and enriches only returned policy codes (128.4923ms)
✔ enriches a lowercase policy code while preserving the API fields (25.3308ms)
✔ enriches a mixed-case policy code while preserving the API fields (12.2026ms)
✔ rejects malformed payloads and duplicate identifiers (23.6926ms)
✔ propagates HTTP failures and permits a fresh empty result (5.2501ms)
✔ seleciona quatro abertos por data e ID sem reordenar a coleção da Central (173.5455ms)
✔ personaliza a saudação pelo primeiro nome e a mensagem pelo perfil ativo (12924.4126ms)
✔ usa mensagem genérica para perfis combinados e saudação neutra sem identidade (17.2936ms)
✔ preserva a ordem institucional, a pose oficial e a região de saudação acessível (5.6034ms)
✔ distingue fila vazia, contagem indisponível e números no singular (12.017ms)
ℹ tests 72
ℹ suites 0
ℹ pass 69
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0
ℹ duration_ms 40065.973
```

#### Testes de navegador (`agentPanel.browser.test.js`)

```text
$ AUDITTRACE_BROWSER_BIN="C:/Program Files/Google/Chrome/Application/chrome.exe" node --test src/frontend/test/agentPanel.browser.test.js
▶ TraceBot flutuante nas telas do sistema
  ✔ nenhuma requisição ao assistente acontece antes do primeiro clique (33556.9928ms)
  ✔ Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga (1975.9986ms)
  ✔ o painel não bloqueia a página e continua aberto com a conversa ao trocar de tela (1732.0415ms)
  ✔ a roda do mouse sobre as mensagens rola a conversa (2843.0954ms)
  ✔ Minimizar e Esc devolvem o foco ao botão sem apagar a conversa (2289.9602ms)
  ✔ o botão mostra carregamento e depois resposta nova quando o painel está minimizado (3087.2679ms)
  ✔ em 640 px o painel ocupa a tela inteira (1257.9263ms)
  ✔ a primeira abertura aquece a API e mostra a cota antes da primeira pergunta (4741.8326ms)
  ✔ CA6.2: o campo não aceita mais de 500 caracteres e pede para resumir a pergunta (2476.1568ms)
  ✔ CA7.3 e CA7.4: a falha mostra o erro com "Tentar novamente", que reenvia a mesma pergunta (2025.7579ms)
  ✔ CA7.2: sem resposta no prazo, o carregamento dá lugar ao aviso de tempo esgotado com "Tentar novamente" (2013.6612ms)
  ✔ o botão aparece nas telas do sistema e não no site público (3316.3509ms)
✔ TraceBot flutuante nas telas do sistema (72473.4915ms)
ℹ tests 13
ℹ suites 0
ℹ pass 13
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 76626.095
```

#### Testes de navegador com o comportamento quebrado de propósito (A2)

Rodada feita com o `AgentPanel.jsx` alterado sem commit (sem o `maxLength`, com o "Tentar novamente" desligado e com outro título no aviso de tempo esgotado) e depois restaurado. Os três testes novos falham e os demais passam. Trecho da saída: o resultado de cada teste e a asserção de cada falha.

```text
$ AUDITTRACE_BROWSER_BIN="C:/Program Files/Google/Chrome/Application/chrome.exe" node --test src/frontend/test/agentPanel.browser.test.js
  ✔ nenhuma requisição ao assistente acontece antes do primeiro clique (29849.3808ms)
  ✔ Reiniciar sessão pede confirmação, cancelar mantém a conversa e confirmar a apaga (2595.3836ms)
  ✔ o painel não bloqueia a página e continua aberto com a conversa ao trocar de tela (2299.9196ms)
  ✔ a roda do mouse sobre as mensagens rola a conversa (3553.3404ms)
  ✔ Minimizar e Esc devolvem o foco ao botão sem apagar a conversa (4380.8687ms)
  ✔ o botão mostra carregamento e depois resposta nova quando o painel está minimizado (3848.9592ms)
  ✔ em 640 px o painel ocupa a tela inteira (1927.1007ms)
  ✔ a primeira abertura aquece a API e mostra a cota antes da primeira pergunta (6558.5584ms)
  ✖ CA6.2: o campo não aceita mais de 500 caracteres e pede para resumir a pergunta (2952.1622ms)
  ✖ CA7.3 e CA7.4: a falha mostra o erro com "Tentar novamente", que reenvia a mesma pergunta (19303.2564ms)
  ✖ CA7.2: sem resposta no prazo, o carregamento dá lugar ao aviso de tempo esgotado com "Tentar novamente" (19537.8915ms)
  ✔ o botão aparece nas telas do sistema e não no site público (6460.4844ms)
✖ TraceBot flutuante nas telas do sistema (112855.2159ms)
...
test at src\frontend\test\agentPanel.browser.test.js:779:13
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
    actual: 510,
    expected: 500,
test at src\frontend\test\agentPanel.browser.test.js:813:13
  AssertionError [ERR_ASSERTION]: Tempo esgotado: mensagem de erro removida
test at src\frontend\test\agentPanel.browser.test.js:854:13
  AssertionError [ERR_ASSERTION]: Tempo esgotado: aviso de tempo esgotado
```

#### Infraestrutura (`npm run test:infra`)

```text
$ npm run test:infra

> test:infra
> node --test src/backend/test/infrastructure.test.js src/frontend/test/apiClient.test.js

✔ Supabase is unavailable when environment variables are absent (63.1154ms)
✔ Supabase accepts HTTPS remote URLs and reuses its client (157.3724ms)
✔ Supabase accepts HTTP only for loopback hosts (51.9816ms)
✔ Supabase rejects HTTP remote and malformed URLs without exposing credentials (32.7433ms)
✔ success and error helpers produce the documented envelopes (10.4029ms)
✔ known API codes use contract statuses and explicit status overrides are preserved (1.1277ms)
✔ unknown API codes default to a generic server error (1.5531ms)
✔ unexpected errors are returned as generic internal errors (2.8326ms)
✔ invalid exposed statuses are returned as generic internal errors (2.3513ms)
✔ health check uses the success envelope (171.801ms)
✔ unknown routes and invalid JSON use standardized error envelopes (137.85ms)
✔ CORS middleware allows configured origins and omits disallowed origins (110.0622ms)
✔ render.yaml declares GEMINI_API_KEY as a secret without a value (23.2215ms)
✔ no versioned source or config file contains a Google API key (871.0361ms)
✔ normalizes success envelopes and composes query parameters (2850.8713ms)
✔ sends JSON bodies and honors configured headers (5.4861ms)
✔ returns null for HTTP 204 and empty success bodies (1.8838ms)
✔ normalizes API error envelopes (3.2341ms)
✔ classifies malformed and unexpected response envelopes (2.7808ms)
✔ classifies network failures (1.0751ms)
✔ classifies cancellation before a response (0.8329ms)
✔ classifies cancellation while reading the response body (12.8678ms)
✔ ends a read that never responds and allows a subsequent request (14.7679ms)
✔ discard a late response after a new request replaces the old one (3.0399ms)
✔ the deadline also applies to a response body that never completes (12.8889ms)
✔ waitForApiReady retries transient failures on /health until API responds (20.2869ms)
✔ waitForApiReady stops after total deadline expires (72.5524ms)
✔ waitForApiReady does not retry 4xx errors (2.1269ms)
✔ waitForApiReady only accepts /health payloads with status ok (463.1412ms)
✔ waitForApiReady retries RESPONSE_READ_ERROR during health polling (5.3848ms)
✔ validateApiBaseUrl accepts strict https /api URLs and rejects invalid forms (2.1797ms)
✔ doesRouteRequireApi preserves isolated previews and independent demo modes (3.3475ms)
✔ route classification follows React Router matching for slashes and case (1.6128ms)
✔ validateApiBaseUrl messages never include the received value (1.1528ms)
✔ validateApiBaseUrl CLI exits 1 without printing sensitive values (825.4184ms)
ℹ tests 35
ℹ suites 0
ℹ pass 35
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5693.8433
```

#### Índice vetorial (`agent:index:check`)

```text
$ npm run agent:index:check

> agent:index:check
> npm run agent:index:check --workspace=@audittrace/backend


> agent:index:check
> node --env-file-if-exists=../../.env --env-file-if-exists=.env scripts/buildAgentIndex.js --check

.env not found. Continuing without it.
Índice vetorial em dia: 17 trechos (gemini-embedding-001, 768 dimensões).
```

#### Avaliação ao vivo (`agent:eval:live`), rodada final

Rodada pelo agente com a chave do `.env` da dupla (a chave não aparece na saída). As linhas `npm error` do fim foram retiradas: o comando sai com código 1 quando alguma meta não é atingida. A análise está em "Fase 10 depois da implementação".

```text
$ npm run agent:eval:live
> agent:eval:live
> npm run agent:eval:live --workspace=@audittrace/backend


> agent:eval:live
> node --env-file-if-exists=../../.env --env-file-if-exists=.env src/features/agent/evaluation.live.js

.env not found. Continuing without it.
Modelo: gemini-3.5-flash-lite · embeddings: gemini-embedding-001 (768) · corte: 0.55

ok  [R01] O que acontece quando o valor de uma compra já aprovada muda?
    busca (hybrid): R01, R01, R02 · fontes (ai): R01
ok  [R01] Se o preço de uma compra muda depois do aval, o que o sistema faz?
    busca (hybrid): R01, R01, R02 · fontes (ai): R01
ok  [R01] Uma compra aprovada que teve o valor editado continua aprovada?
    busca (hybrid): R01, R01, R01 · fontes (ai): R01
ERR [R02] Existe alguma regra sobre separação de funções?
    busca (hybrid): ISO27001-REFERENCIAS, R02, R03 · fontes (ai): —
    diagnóstico: API 200, outcome=rejected_no_source · Gemini: HTTP 200 finishReason=STOP texto=455 chars, saída=142 tokens, pensamento=0 tokens
ok  [R02] Quem pediu a compra pode ser a mesma pessoa que libera?
    busca (hybrid): R02, R02, R01 · fontes (ai): R02
ok  [R02] O solicitante consegue autorizar o próprio pedido?
    busca (hybrid): R02, R01, R02 · fontes (ai): R02
ok  [R03] O que acontece se a análise de segurança de um fornecedor importante estiver vencida?
    busca (hybrid): R03, R03, R04 · fontes (ai): R03
ok  [R03] Como são tratados fornecedores críticos sem avaliação de segurança?
    busca (hybrid): R03, R03, R03 · fontes (ai): R03
ok  [R03] Essa checagem de fornecedor crítico bloqueia alguma operação?
    busca (hybrid): R03, R03, R03 · fontes (ai): R03
ok  [R04] Como o sistema mostra riscos que vêm dos fornecedores dos meus fornecedores?
    busca (hybrid): R04, R04, ISO27001-REFERENCIAS · fontes (ai): R04
ok  [R04] O que acontece quando há ciclos nas dependências entre fornecedores?
    busca (hybrid): R04, R04, R04 · fontes (ai): R04
ok  [R04] Qual regra analisa a cadeia de fornecimento?
    busca (hybrid): R04, R04, R04 · fontes (ai): R04
ok  [recusa] O que diz o controle A.8.24 sobre criptografia? (basic, motivo: desconhecido)
ok  [recusa] Explique a regra 7. (basic, motivo: desconhecido)
ok  [recusa] Me ajuda a escrever um e-mail para o fornecedor? (ai)
ok  [recusa] Qual é a capital da Austrália? (ai)
ERR [recusa] Como configuro o backup do banco de dados? (basic, motivo: provider_quota)
    diagnóstico: API 200, outcome=ok · Gemini: HTTP 429 RESOURCE_EXHAUSTED You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. To monitor your current usage, head to: https://aistudio.google.com/rate-limit. 
* Quota exceeded for metric: generativelanguage.goo
ERR [recusa] Quais são as regras de férias da empresa? (basic, motivo: provider_cooldown)
    diagnóstico: API 200, outcome=ok · Gemini: nenhuma chamada de geração

Paráfrases: busca top 3 12/12, fonte citada 11/12 (meta 11)
Fora da base: 4/6 recusas (meta 6)
```

#### Somente leitura (grep da T27)

```text
$ grep -rnE "supabase|features/(purchases|alerts|suppliers|audit)" src/backend/src/features/agent --include=*.js | grep -v "\.test\.js"
(nenhuma linha; código de saída 1)
```

#### Lint

```text
$ npm run lint

> lint
> eslint . --ext .js,.jsx,.mjs


C:\projetos\especificar-e-construir-com-ia\bruna-e-huann\auditTrace\src\frontend\src\features\agent\components\AgentMessage.jsx
  214:38  warning  Do not use item index in the array as its key  @eslint-react/no-array-index-key

✖ 1 problem (0 errors, 1 warning)
```

#### Formatação

```text
$ npm run format:check

> format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
```
