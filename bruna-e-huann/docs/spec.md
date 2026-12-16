# Spec: prints das telas do Assistente de regras

| Campo | Valor |
| :--- | :--- |
| Data | 16/12/2026 |
| Autores | Bruna e Huann |
| Origem | [PRD](./prd.md) · [Design doc](./design.md) · [Especificação de interface](./prototipo/especificacao-interface-agent.md) · [Feedback da Aula 04](../feedback-aula-04.md) |
| Constituição | [v1.0.0](./constitution.md) |
| Substitui | A spec de 15/12/2026 |

## Por quê

O feedback de 15/12/2026 deixou duas pendências na entrega da Aula 04, e as duas também são exigidas pela Constituição (Artigo 6.1, item 3):

1. **O protótipo só existe como link privado do claude.ai.** O professor e outros revisores precisam conferir cada tela direto no GitHub.
2. **Não há registro do teste de clique.** A entrega precisa dizer como foi o teste com a outra dupla e o que mudou por causa dele.

A tela `/agent` já está implementada no AuditTrace. Por isso, em vez de exportar o HTML do protótipo, cada prancheta passa a ter um **print da tela real** no mesmo estado, versionado no repositório.

O trabalho é dividido em duas frentes, com arquivos que não se sobrepõem:

| Frente | Responsável | Entrega |
| :--- | :--- | :--- |
| **Capturas** | Huann | Script que gera os prints com um comando, e os próprios prints |
| **Documentação** | Bruna | Índice dos prints, links nas pranchetas, registro do teste de clique, passo a passo local e READMEs |

As duas frentes só dependem uma da outra pela **lista de prints** abaixo, que funciona como contrato entre elas.

## Lista de prints (contrato entre as frentes)

Todos ficam em `docs/prototipo/script/capturas/telas/`, em PNG de 1440 × 900.

| # | Arquivo | Prancheta |
| :--- | :--- | :--- |
| 1 | `01-vazio.png` | Nenhuma conversa ainda |
| 2 | `02-carregando.png` | Carregando resposta |
| 3 | `03-resposta-r01.png` | Resposta sobre a R01 com fonte |
| 4 | `04-acompanhamento.png` | Pergunta de acompanhamento |
| 5 | `05-erro.png` | Erro e nova tentativa |
| 6 | `06-timeout.png` | Timeout de 60 s |
| 7 | `07-fora-da-base.png` | Pergunta fora da base |
| 8 | `08-limite-500.png` | Limite de 500 caracteres |
| 9 | `09-limite-30.png` | Limite de 30 perguntas |
| 10 | `10-parcial-e-norma-ausente.png` | Resposta parcial e norma fora da base |
| 11 | `11-cold-start.png` | Espera de cold start |
| A | `A-fonte-rodape.png` | Alternativa A: fonte no rodapé (não implementada) |
| B | `B-trecho-expansivel.png` | Alternativa B: trecho expansível (escolhida) |

Mudar um nome desta tabela exige avisar a outra frente e atualizar esta spec no mesmo commit.

## Jornadas do usuário

### J1. Revisor confere uma prancheta no GitHub

1. Abre a especificação de interface no GitHub.
2. Na tabela de estados, clica no link da prancheta "Timeout de 60 s".
3. Vê o print da tela real nesse estado, sem login e sem acesso ao claude.ai, e compara com a descrição.

### J2. Revisor percorre os prints

1. Abre `docs/prototipo/script/capturas/telas/` no GitHub.
2. Lê o índice (`README.md`), que lista os 13 prints na ordem das pranchetas.
3. Abre qualquer print e volta à especificação de interface pelo link do índice.

### J3. Revisor lê o teste de clique

1. Procura a seção "Teste de clique" na especificação de interface.
2. Encontra quem testou, a tarefa pedida, o resultado e o que a dupla vai mudar.

### J4. Revisor roda o projeto localmente

1. Segue a seção [Como rodar localmente](#como-rodar-localmente).
2. Abre `/agent`, faz as perguntas do roteiro e compara com os prints.

### J5. Dupla atualiza os prints

1. A tela `/agent` muda.
2. Huann roda um comando que refaz todos os prints com os mesmos nomes.
3. Os links da documentação continuam funcionando sem edição.

## Histórias e critérios de aceite

### H1. Prints versionados (frente Capturas, Huann)

- **CA1.1:** **Dado** que o comando de captura foi rodado, **quando** alguém lista `docs/prototipo/script/capturas/telas/`, **então** encontra exatamente os 13 PNGs da lista de prints, todos de 1440 × 900, além do índice `README.md`.
- **CA1.2:** **Dado** que um print da lista está faltando ou tem outro tamanho, **quando** o comando de captura termina, **então** ele sai com erro e diz qual arquivo está errado.
- **CA1.3:** **Dado** que a tela não mudou, **quando** o comando de captura é rodado duas vezes seguidas, **então** a segunda execução não altera nenhum PNG.
- **CA1.4:** **Dado** um estado difícil de reproduzir à mão (timeout, limite de 30 perguntas, cold start, erro), **quando** o comando de captura roda, **então** o print mostra esse estado sem precisar da API rodando e sem esperar 60 s.
- **CA1.5:** **Dado** que a alternativa A não foi implementada, **quando** o revisor abre `A-fonte-rodape.png`, **então** vê a prancheta do protótipo, e não uma tela real.

### H2. Prints fiéis às pranchetas (frente Capturas, Huann)

- **CA2.1:** **Dado** um print de estado, **quando** é comparado com a linha da prancheta na especificação de interface, **então** mostra os mesmos textos, contadores e botões descritos lá.
- **CA2.2:** **Dado** que os prints usam respostas simuladas, **quando** essas respostas são conferidas, **então** seguem o mesmo formato que a API do Assistente devolve e usam só dados fictícios.

### H3. Índice e links (frente Documentação, Bruna)

- **CA3.1:** **Dado** que o revisor abre `docs/prototipo/script/capturas/telas/README.md`, **quando** lê o índice, **então** encontra um link e uma descrição de uma linha para cada um dos 13 prints, na ordem da lista, e um link para a especificação de interface.
- **CA3.2:** **Dado** que o revisor está na especificação de interface, **quando** procura qualquer uma das 13 pranchetas, **então** encontra um link para o print correspondente.
- **CA3.3:** **Dado** que a tela real difere da prancheta em algum ponto, **quando** o revisor lê a linha dessa prancheta, **então** a diferença está anotada com o motivo; se não houver diferença, a especificação diz isso.
- **CA3.4:** **Dado** que a especificação de interface cita o link do claude.ai, **quando** os links novos entram, **então** o link do claude.ai aparece como referência secundária.
- **CA3.5:** **Dado** que o revisor abre o README do AuditTrace, **quando** procura o Assistente de regras, **então** encontra links para o índice dos prints e para o passo a passo local.

### H4. Registro do teste de clique (frente Documentação, Bruna)

- **CA4.1:** **Dado** que o teste de clique foi feito, **quando** o revisor lê a especificação de interface, **então** encontra a seção "Teste de clique" com quem testou, a tarefa pedida e o resultado.
- **CA4.2:** **Dado** que a outra dupla concluiu o fluxo principal, **quando** o resultado é registrado, **então** a seção diz que o fluxo foi concluído sem travar na interface.
- **CA4.3:** **Dado** que a pergunta sobre a "regra 5" (que não existe na base) recebeu uma resposta sobre a R04, **quando** o problema é registrado, **então** a seção descreve a pergunta, a resposta recebida e o comportamento esperado pelo CA3.4 do PRD: dizer que a regra não está na base, sem responder sobre outra regra.
- **CA4.4:** **Dado** que esse problema ainda não foi corrigido, **quando** o revisor lê a seção, **então** o item aparece como **pendente**, com o que a dupla vai mudar.

### H5. Passo a passo local (frente Documentação, Bruna)

- **CA5.1:** **Dado** um computador com Git e Node.js 24 instalados, **quando** o revisor segue a seção "Como rodar localmente" sem pular passos, **então** abre `/agent` e recebe uma resposta sobre a R01 em menos de 10 minutos.
- **CA5.2:** **Dado** que o revisor não tem chave de API nem conta em nenhum serviço, **quando** segue o passo a passo, **então** o projeto roda sem pedir credenciais.
- **CA5.3:** **Dado** o passo a passo, **quando** cada comando, porta, rota e versão citados nele são conferidos contra o projeto, **então** todos existem e batem.
- **CA5.4:** **Dado** a tabela de problemas comuns, **quando** cada linha é conferida, **então** só descreve sintomas que o projeto realmente apresenta.

## Como rodar localmente

Passo a passo para Windows, macOS ou Linux, em modo demonstrativo: sem banco de dados, sem chave de API e com dados fictícios em memória.

### 1. Instale o que precisa (uma vez)

- **Git:** [git-scm.com](https://git-scm.com/).
- **Node.js 24.19.0 ou mais novo na versão 24:** [nodejs.org](https://nodejs.org/). O npm 11 vem junto.

Confira num terminal:

```bash
node -v   # deve mostrar v24.19.0 ou mais novo na versão 24
npm -v    # deve mostrar 11 ou mais
```

### 2. Baixe o projeto

```bash
git clone https://github.com/flaviocrispin/especificar-e-construir-com-ia.git
cd especificar-e-construir-com-ia
git checkout aluno/bruna-e-huann
cd bruna-e-huann/auditTrace
```

### 3. Instale as dependências

```bash
npm install
```

### 4. Suba a API (terminal 1)

Na pasta `auditTrace/`:

```bash
npm run dev:backend:demo
```

Deixe esse terminal aberto. A API fica em `http://127.0.0.1:3000`.

### 5. Suba a interface (terminal 2)

Abra outro terminal na mesma pasta `auditTrace/`:

```bash
npm run dev:frontend
```

Deixe esse terminal aberto também.

### 6. Abra o Assistente de regras

1. No navegador, abra [http://localhost:5173/acesso](http://localhost:5173/acesso).
2. Escolha qualquer identidade, por exemplo **Rafael Almeida (USR-003)**.
3. No menu lateral, clique em **Governança e riscos › Assistente de regras**, ou abra [http://localhost:5173/agent](http://localhost:5173/agent).

### 7. Roteiro de conferência com os prints

| Passo | O que fazer | Print para comparar |
| --- | --- | --- |
| 1 | Abra `/agent` sem conversa | `01-vazio` |
| 2 | Clique em "O que é R01 e quando ela é disparada?" | `02-carregando` e `03-resposta-r01` |
| 3 | Pergunte "E a aprovação anterior some do histórico?" | `04-acompanhamento` |
| 4 | Pergunte "Me ajuda a escrever um e-mail?" e depois "Qual o status da compra #12?" | `07-fora-da-base` |
| 5 | Cole um texto com mais de 500 caracteres | `08-limite-500` |
| 6 | Pergunte "O que diz o controle A.8.24 da ISO?" | `10-parcial-e-norma-ausente` |
| 7 | Pare a API (Ctrl+C no terminal 1) e envie uma pergunta | `05-erro` |
| 8 | Suba a API de novo e clique em **Tentar novamente** | A resposta aparece, e o contador não desconta a falha |

O timeout (6), o limite de 30 perguntas (9) e o cold start (11) são difíceis de reproduzir à mão. Para esses estados, vale o print.

### Problemas comuns

| Sintoma | Causa provável | Correção |
| --- | --- | --- |
| `npm install` falha com erro de versão | Node.js antigo | Instale o Node.js 24 e confira com `node -v` |
| A página abre, mas "Preparando o assistente" não termina | A API não está rodando | Confira o terminal 1 e rode `npm run dev:backend:demo` de novo |
| Porta `5173` ou `3000` em uso | Outro programa já usa a porta | Feche o outro programa; o terminal 2 mostra o endereço certo se a porta mudar |
| Os comandos `npm run` não são encontrados | Terminal fora da pasta `auditTrace/` | Volte para `bruna-e-huann/auditTrace` |

Para encerrar, aperte Ctrl+C nos dois terminais.

## Invariantes afetados

| Invariante | Como continua garantido |
| :--- | :--- |
| **INV-10** (dados fictícios) | As respostas simuladas da captura usam só as regras R01 a R04 e as identidades demonstrativas; o CA2.2 é verificado por teste. |
| INV-01 a INV-09 | Não são afetados: nenhuma regra, rota, dado ou código do Assistente muda. |

## Comportamento no modo demo

- O passo a passo local usa só o modo demonstrativo (`npm run dev:backend:demo`), sem credenciais.
- A captura não precisa da API rodando: as respostas são simuladas. Ela precisa só da interface (`npm run dev:frontend`).

## Segurança e privacidade

- Não há nova entrada de usuário, nova rota ou novo dado guardado no servidor.
- Os prints mostram só a identidade demonstrativa USR-003 e dados fictícios.
- Respostas simuladas e prints **não podem** conter chaves, tokens nem o conteúdo de `.env`.
- Nenhuma superfície de LLM nova: a captura não chama nenhum provedor.

## Contrato da API

Não há rota nova nem alterada.

## Dependências novas

| Dependência | Tipo | Justificativa (Artigo 3.2, critérios 1 a 3) |
| :--- | :--- | :--- |
| Playwright (só Chromium) | `devDependency` de `@audittrace/frontend` | **Necessidade:** abrir a tela num navegador, simular respostas da API e controlar o relógio não cabe em cerca de 100 linhas próprias. **Alternativas:** prints manuais (descartado: não dá para refazer com um comando nem reproduzir timeout e cold start), Puppeteer (sem controle de relógio embutido), não adicionar nada (volta aos prints manuais). **Saúde:** licença Apache-2.0 e releases frequentes; conferir `npm audit` ao instalar. |

Não entra no bundle de produção, então o critério 4 não se aplica.

## Plano de testes e rastreabilidade

| CA | Verificação | Tipo | Responsável |
| :--- | :--- | :--- | :--- |
| CA1.1 | Teste dos nomes e do tamanho dos PNGs | Automatizado | Huann |
| CA1.2 | Teste da checagem de saída com um PNG faltando | Automatizado | Huann |
| CA1.3 | Rodar a captura duas vezes e conferir `git status` | Manual registrado | Huann |
| CA1.4 | Teste da simulação de respostas por estado | Automatizado | Huann |
| CA1.5 | Conferir o PNG da alternativa A | Manual registrado | Huann |
| CA2.1 | Comparar cada print com a prancheta | Manual registrado | Huann |
| CA2.2 | Teste das respostas simuladas contra o formato da API | Automatizado | Huann |
| CA3.1 | Teste dos links do índice contra a lista de prints | Automatizado | Bruna |
| CA3.2 | Teste dos 13 links na especificação de interface | Automatizado | Bruna |
| CA3.3 | Leitura da coluna de diferenças | Manual registrado | Bruna |
| CA3.4 | Teste da marcação "referência secundária" | Automatizado | Bruna |
| CA3.5 | Teste dos links no README do AuditTrace | Automatizado | Bruna |
| CA4.1 a CA4.4 | Teste da seção "Teste de clique" (título, "regra 5", "CA3.4", "Pendente") | Automatizado | Bruna |
| CA5.1, CA5.2 | Seguir o passo a passo num clone limpo | Manual registrado | Bruna |
| CA5.3 | Teste do passo a passo contra o projeto | Automatizado | Bruna |
| CA5.4 | Teste da tabela de problemas comuns | Automatizado | Bruna |

**Conferência D3:** em 16/12/2026, executada por Copilot via navegador integrado; tempo total de 3 min 54 s desde a criação do clone até concluir o roteiro. Clone fixado no commit `65ee7d3`.

Como as portas 3000 e 5173 já estavam ocupadas por serviços preservados, o backend demo foi iniciado na porta 3001 e o frontend em 5174, com o proxy local ajustado em runtime; nenhum arquivo do clone foi alterado. A execução não pediu credenciais. Passaram R01 com fonte, pergunta de acompanhamento, recusa de e-mail, pedido para recusar a compra #12 recusado com link para Compras e criação de nova conversa.

Ao final, cada pessoa confere os CA da outra frente antes do último commit.

## Perguntas em aberto

| Pergunta | Responsável | Afeta contrato, dados ou segurança? |
| :--- | :--- | :--- |
| Quais os nomes da dupla que fez o teste de clique, e em que data? | Bruna | Não |
| Como exportar a prancheta A do Claude Design como PNG de 1440 × 900? | Huann | Não |

## Checklist de conformidade

| Artigo | Situação | Justificativa |
| :--- | :--- | :--- |
| 1. Visão e invariantes | Conforme | Só o INV-10 é tocado, e está coberto pelo CA2.2. |
| 2. Princípios | Conforme | Nada muda na arquitetura; a captura roda sem infraestrutura (P4). |
| 3. Stack e dependências | Conforme | O Playwright entra como `devDependency`, justificado acima. |
| 4. Código e testes | Conforme | Arquivos novos em `camelCase`, testes com `node:test` e rastreabilidade acima. |
| 5. Segurança e dados | Conforme | Não há novas entradas, segredos nem dados guardados. |

## Fora do escopo

- Exportar o HTML do protótipo. Os prints da tela real substituem esse passo.
- Publicar o protótipo ou a tela na web.
- Telas de celular ou tablet (Artigo 1.3, item 9).
- Corrigir a resposta sobre a "regra 5". Esta spec só registra o problema.
- Mudar a tela `/agent` ou criar estados além das 13 pranchetas.
- Vídeo ou GIF do fluxo.
- Repetir o teste de clique com outras duplas.
