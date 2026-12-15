# Constituição do Projeto — Classificador de Chaves Pix

| Campo          | Valor                                                                         |
| -------------- | ----------------------------------------------------------------------------- |
| **Versão**     | 1.0.0                                                                         |
| **Data**       | 15/12/2026                                                                    |
| **Situação**   | Vigente desde 15/12/2026 (Art. 6.6). |
| **Mantenedoras** | Jéssica e Rebecca                                                           |
| **Alterações** | Só por emenda formal (Art. 6.5)                                               |

Este é o documento fundacional do projeto. Ele orienta especificações, decisões de arquitetura, revisões e a geração de código por pessoas ou agentes de IA. Os demais documentos detalham o que esta Constituição permite:

| Documento                   | Papel                                                             |
| --------------------------- | ----------------------------------------------------------------- |
| [prd.md](prd.md)            | Problema, público, objetivos e histórias com critérios de aceite. |
| [spec.md](spec.md)          | Comportamento observável, regras e critérios numerados.           |
| [design.md](design.md)      | Arquitetura e alternativas técnicas.                              |
| [plano.md](plano.md)        | Etapas, tarefas, responsáveis e verificação.                      |
| [prototipo/](prototipo/)    | Protótipo Web do Claude Design. Não é código de produção.         |

## Como ler este documento

**Palavras normativas**

- **DEVE**: obrigatório. Descumprir bloqueia a revisão.
- **NÃO DEVE**: proibido. Descumprir bloqueia a revisão.
- **PREFERENCIALMENTE**: é o padrão. Quem se afastar dele precisa registrar o motivo no commit ou na especificação.

**Situação de cada regra**

- **[VIGENTE]**: já está no código ou foi decidida em `prd.md`, `spec.md` ou `design.md`.
- **[PREVISTO]**: já foi decidida nos documentos, mas ainda não foi implementada.

Os marcadores indicam o estado da implementação ou da decisão no projeto.

---

## Artigo 1 — Visão, escopo e invariantes de negócio

### 1.1 Propósito

O Classificador de Chaves Pix recebe um texto e informa o tipo de chave Pix: CPF, CNPJ numérico, e-mail, telefone ou chave aleatória (EVP). Ele também diz se a chave é válida e devolve a versão normalizada e a versão formatada, ou o motivo do erro. Assim, pessoas desenvolvedoras, analistas de dados e equipes operacionais encontram erros em chaves avulsas ou em planilhas CSV antes de importá-las em outro sistema, sem que os dados saiam da máquina de quem usa.

### 1.2 Escopo

| Capacidade                          | CLI          | Web          |
| ----------------------------------- | ------------ | ------------ |
| Validar uma chave avulsa            | [VIGENTE]    | [PREVISTO]   |
| Conferir uma planilha CSV           | [PREVISTO]   | [PREVISTO]   |
| Mascarar chaves na saída do lote    | [PREVISTO]   | [PREVISTO]   |
| Saída JSON e códigos de saída       | [PREVISTO]   | Não se aplica |

### 1.3 Não objetivos

Os itens abaixo estão fora do escopo. Uma especificação que inclua qualquer um deles DEVE ser precedida de emenda a este artigo.

1. Consultas ao DICT, à Receita Federal ou a qualquer serviço externo. A validação se limita a formato e dígitos verificadores. [VIGENTE]
2. Envio, recebimento ou simulação de transações Pix. [VIGENTE]
3. QR Code, BR Code e Pix Copia e Cola. [VIGENTE]
4. CNPJ alfanumérico. [VIGENTE] Se esse formato passar a ser aceito como chave Pix, a inclusão exigirá emenda. A especificação correspondente deverá alterar o critério de reconhecimento e a ordem de classificação.
5. Telefones estrangeiros, telefones sem `+55` e escritas de telefone diferentes das três aceitas na spec. [VIGENTE]
6. Geração de chaves, inclusive sintéticas. [VIGENTE]
7. Backend, API HTTP de aplicação, banco de dados, autenticação, contas de usuário e histórico de lotes. Um servidor estático local pode servir os arquivos da Web durante o desenvolvimento. [VIGENTE]
8. Formatos de planilha diferentes de CSV, publicação no npm, telemetria e idiomas diferentes do português. [VIGENTE]

### 1.4 Invariantes de negócio

Nenhuma especificação, design, plano ou código pode violar as regras abaixo. Uma mudança em qualquer uma delas exige emenda.

**I1. Paridade entre CLI e Web.** [VIGENTE no núcleo, PREVISTO na Web] Para a mesma entrada avulsa, CLI e Web DEVEM apresentar o mesmo tipo, validade, valores normalizado e formatado e motivo. Para um CSV aceito pelas duas interfaces, o resultado por linha, o resumo e a exportação em CSV DEVEM coincidir com a mesma configuração de máscara. As interfaces DEVEM usar o mesmo núcleo e processamento compartilhado. A CLI oferece opções de automação próprias e cada interface aplica seu limite de registros (I8).

**I2. A normalização preserva a chave.** [VIGENTE] Normalizar significa remover espaços das pontas e separadores de máscara, ou trocar maiúsculas por minúsculas quando o tipo prevê isso. Nenhum outro caractere da chave pode ser removido ou alterado.

| Tipo     | A normalizada DEVE                                              | A normalizada NÃO DEVE                              |
| -------- | -------------------------------------------------------------- | --------------------------------------------------- |
| CPF      | ter 11 dígitos, sem `.` nem `-`                                 | perder zeros à esquerda                             |
| CNPJ     | ter 14 dígitos, sem `.`, `/` nem `-`                            | perder zeros à esquerda                             |
| E-mail   | estar em minúsculas e manter `.`, `+`, `@`, `-`, `_` e os demais caracteres do endereço | remover subendereço (`+tag`) nem pontos da parte local |
| Telefone | começar com `+55`, seguido do DDD e do número, sem espaços, parênteses nem hífen | perder o `+` nem o código do país              |
| EVP      | estar em minúsculas e manter os quatro hífens do formato `8-4-4-4-12` | remover hífens                                 |

**I3. A classificação é determinística.** [VIGENTE] Os tipos são reconhecidos nesta ordem: e-mail, EVP, telefone, CNPJ e CPF. O primeiro tipo que reconhece a forma da entrada define o resultado, mesmo que a validação falhe depois. Onze dígitos sem `+55` são sempre CPF. Uma mesma entrada DEVE produzir sempre o mesmo resultado, independentemente de data, hora, locale, sistema operacional ou interface.

**I4. Todo resultado tem um contrato fechado.** [VIGENTE] `classificarChave(texto)` DEVE devolver exatamente `{ tipo, valida, normalizada, formatada, motivo }`.

- Chave válida: `motivo === null`, e `normalizada` e `formatada` são strings.
- Chave inválida: `normalizada === null`, `formatada === null` e `motivo` é um código do catálogo `src/core/mensagens.js`.
- Quando nenhum tipo reconhece a entrada, `tipo === null`.

**I5. A validação é local e não consulta nada externo.** [VIGENTE] O resultado DEVE depender apenas do texto informado e dos dados versionados no repositório, como a lista de DDDs.

**I6. O lote não perde nem inventa linhas.** [PREVISTO] A planilha anotada DEVE ter as mesmas linhas de dados da entrada, na mesma ordem, inclusive as inválidas, vazias e duplicadas. DEVE ter também as colunas originais na mesma ordem e com o mesmo separador, seguidas de `tipo`, `valida`, `chave_normalizada`, `chave_formatada`, `motivo_erro` e `duplicada`. Um erro de estrutura DEVE interromper o lote sem gerar arquivo parcial.

**I7. O mascaramento só altera a exibição.** [PREVISTO] A máscara DEVE ser aplicada apenas na serialização. Ela NÃO DEVE alterar tipo, validade, motivo, marcação de duplicada nem contagens do resumo. Quando ativada, a máscara DEVE valer para todas as colunas que exibem a chave, inclusive a coluna original `chave`. Na Web, o mascaramento DEVE começar desligado.

**I8. Os limites são fixos.** Alterar qualquer um deles exige emenda.

| Limite                                | Valor                     | Situação   |
| ------------------------------------- | ------------------------- | ---------- |
| Tamanho de uma chave, depois do trim  | 256 caracteres            | [VIGENTE]  |
| Tamanho de um e-mail                  | 77 caracteres             | [VIGENTE]  |
| Linhas de dados por lote na CLI       | 100.000                   | [PREVISTO] |
| Linhas de dados por lote na Web       | 10.000                    | [PREVISTO] |
| Desempenho                            | lote de 10.000 linhas em menos de 5 s no ambiente de referência | [PREVISTO] |

Um lote acima do limite DEVE ser recusado antes da classificação. A medição de referência DEVE usar o mesmo CSV sintético de 10.000 linhas na CLI e na Web, na mesma máquina de desenvolvimento da dupla. O relatório de revisão DEVE registrar a máquina, o sistema, as versões do Node.js e do navegador, o arquivo utilizado e o tempo observado em cada interface, da solicitação de processamento ao resultado pronto para exportar.

**I9. Toda chave inválida tem um motivo.** [VIGENTE] Cada chave inválida DEVE ter um motivo em português, tirado do catálogo. Uma falha de estrutura do CSV DEVE ter uma mensagem que identifique o problema e, quando for possível, a linha.

---

## Artigo 2 — Princípios arquiteturais e de design

### 2.1 Princípios

**P1. Um núcleo puro e compartilhado.** [VIGENTE] As regras de classificação, validação, normalização e formatação DEVEM ficar em `src/core`. O núcleo NÃO DEVE fazer entrada e saída, acessar a rede, ler o relógio, gerar números aleatórios nem depender de APIs específicas do Node.js ou do navegador.

- *Ganho:* uma única implementação, que roda sem alterações nas duas interfaces e garante I1.
- *Custo:* recursos como leitura de arquivo, progresso e cancelamento precisam ser escritos duas vezes, uma em cada interface. Esse custo é aceito.

**P2. Processamento local em primeiro lugar.** [VIGENTE] Todo o processamento acontece na máquina de quem usa, e a Web é uma página estática.

- *Ganho:* nenhuma chave sai da máquina, e o projeto não precisa de hospedagem com backend.
- *Custo:* atualizar dados de referência, como os DDDs, exige uma nova versão do código. O desempenho também depende da máquina de quem usa. Esse custo é aceito.

**P3. Nenhuma dependência de execução.** [VIGENTE] O código em `src/` e em `web/` DEVE usar apenas JavaScript padrão, a biblioteca nativa do Node.js nos adaptadores da CLI e as APIs nativas do navegador.

- *Ganho:* não há cadeia de suprimentos para auditar, o projeto funciona sem `npm install` e a Web não precisa de empacotador nem de CDN.
- *Custo:* o projeto mantém seu próprio parser CSV (RFC 4180, BOM, `,` e `;`), que precisa de testes rigorosos. O design já considerou e descartou o Papa Parse.

**P4. Códigos estáveis, mensagens separadas.** [VIGENTE] O núcleo devolve códigos de motivo, como `DV_INVALIDO`. As interfaces traduzem esses códigos para mensagens em português usando o catálogo `src/core/mensagens.js`.

- *Ganho:* testes e automações comparam códigos que não mudam quando o texto da mensagem é ajustado.
- *Custo:* toda novidade exige manter código e mensagem juntos. Um teste DEVE garantir que todo código tenha mensagem (Art. 4.4).

**P5. Falhar cedo e por inteiro.** [PREVISTO] Erros de estrutura, como CSV malformado, ausência da coluna `chave`, planilha vazia ou limite excedido, DEVEM interromper o lote antes de qualquer saída. Uma chave inválida é dado, não erro: o lote continua e a linha é anotada.

- *Ganho:* ninguém importa um arquivo parcial achando que ele está completo.
- *Custo:* uma única linha malformada bloqueia o lote inteiro e precisa ser corrigida na origem.

**P6. Especificar antes de codificar.** Todo comportamento observável DEVE nascer de um critério numerado em `spec.md`, com rastreio até o PRD (Art. 6).

- *Ganho:* pessoas e agentes de IA têm uma referência verificável, e as revisões ficam objetivas.
- *Custo:* mudanças pequenas de comportamento também passam por um ajuste na spec.

### 2.2 Organização em camadas

```
jessica-e-rebecca/
├── src/
│   ├── core/          Núcleo puro: classificação, validação, normalização, formatação, mensagens   [VIGENTE]
│   │   └── dados/     Dados de referência versionados como módulos JS, como ddds.js                [VIGENTE]
│   ├── lote/          Leitura, processamento, duplicadas, resumo, máscara e serialização de CSV    [PREVISTO]
│   └── cli.js         Adaptador Node.js: argumentos, arquivos, stdout, stderr e código de saída    [VIGENTE]
├── web/               Adaptador do navegador: DOM, Web Worker, File API e Blob                     [PREVISTO]
├── tests/             Testes de node --test e fixtures sintéticas                                  [PREVISTO]
└── docs/              Constituição, PRD, spec, design, plano, revisão, emendas e protótipo
```

**Regras de dependência**

1. As importações DEVEM seguir um único sentido: `cli.js` e `web/` importam `lote/` e `core/`; `lote/` importa `core/`; `core/` importa apenas `core/`.
2. `src/core/` e `src/lote/` DEVEM usar APIs JavaScript disponíveis nos dois ambientes e manter fora dos módulos compartilhados o acesso a arquivos, rede, relógio, console e DOM.
3. `src/lote/` DEVE receber o conteúdo do CSV como `string` e devolver estruturas ou `string`. Ler e gravar arquivos é tarefa da CLI. Na Web, a leitura é feita pela File API e o download por `Blob`. [PREVISTO]
4. A Web DEVE informar progresso e permitir cancelamento conforme a spec. O Web Worker pode publicar atualizações durante o processamento e ser encerrado ao cancelar. O processamento compartilhado continua responsável pelas regras do lote. [PREVISTO]
5. Os dados de referência DEVEM ser módulos JavaScript carregados por `import` e ter uma versão exportada, como `versaoDdds`. NÃO DEVEM ser carregados por `fetch()`, para manter a compatibilidade com `connect-src 'none'`. [VIGENTE]
6. O protótipo em `docs/prototipo/` NÃO DEVE ser importado nem copiado como código de produção. Ele serve apenas como referência visual e de fluxo.

---

## Artigo 3 — Stack tecnológica e dependências

### 3.1 Tecnologias aprovadas

| Tecnologia                         | Papel                                                                 | Situação                   |
| ---------------------------------- | --------------------------------------------------------------------- | -------------------------- |
| JavaScript com módulos ES (`"type": "module"`) | Linguagem única do núcleo, do lote, da CLI e da Web          | [VIGENTE]                  |
| Node.js em versão LTS | Execução da CLI e dos testes | [VIGENTE] |
| `node --test` e `node:assert/strict` | Testes automatizados | [PREVISTO] |
| HTML, CSS e JavaScript estáticos, sem framework | Interface Web                                              | [PREVISTO]                 |
| Web Worker, File API e `Blob`      | Processamento do lote fora da thread de interface e download local    | [PREVISTO]                 |
| Content Security Policy por `<meta>` | Bloqueio de rede na Web (`connect-src 'none'`)                       | [PREVISTO]                 |
| Markdown em `docs/`                | Constituição, PRD, spec, design, plano, revisão e emendas             | [VIGENTE]                  |
| Git, com mensagens no formato `tipo(escopo): descrição` | Histórico. Os tipos observados são `feat`, `fix`, `docs` e `test` | [VIGENTE]               |
| Claude Design                      | Prototipação de telas. Não faz parte da execução                      | [VIGENTE]                  |

O README DEVE registrar a versão do Node.js usada na verificação da entrega. O comando de referência da suíte é `node --test`, executado a partir da pasta do projeto.

**Servidor local da Web.** O README DEVE documentar como servir a pasta do projeto localmente para que a página carregue os módulos compartilhados.

### 3.2 Categorias de dependência

| Categoria                                       | Regra                                                                                     |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **Dependência de execução**, usada por `src/` ou `web/` | NÃO DEVE existir. Abrir uma exceção exige emenda ao P3.                          |
| **Serviço externo** (API, CDN, fontes remotas, analytics) | NÃO DEVE existir em tempo de execução. Abrir uma exceção exige emenda ao P2 e à I5. |
| **Dependência de desenvolvimento** (testes de navegador, formatador) | Exige um registro de decisão aprovado pelas duas mantenedoras (Art. 3.3).   |

A Web executável DEVE funcionar com os arquivos do projeto e as fontes do sistema, com o processamento disponível sem acesso à internet.

### 3.3 Como propor uma biblioteca, ferramenta ou serviço

A proposta DEVE ser registrada em `docs/decisoes/NNN-titulo.md` e conter:

1. **Problema**: o critério da spec ou a tarefa do plano que motiva a proposta.
2. **Alternativa nativa** com a descrição da abordagem e da limitação observada no critério de aceite, na manutenção ou na segurança.
3. **Candidatas**: pelo menos duas opções, ou uma justificativa para haver só uma.
4. **Critérios de aceitação**. Todos DEVEM ser atendidos:
   - licença compatível com o projeto e registrada na decisão,
   - nenhuma chamada de rede em tempo de execução;
   - estado de manutenção e riscos conhecidos registrados na decisão,
   - versão fixada sem `^` nem `~`, com `package-lock.json` versionado;
   - contagem das dependências transitivas informada.
5. **Impacto**: tamanho instalado, efeito em `node --test` e forma de remoção.
6. **Aprovação**: nome e data da aprovação de cada mantenedora. Sem as duas aprovações, a dependência NÃO DEVE entrar no repositório.

Agentes de IA NÃO DEVEM adicionar dependências, CDNs ou serviços externos. Eles podem apenas sugerir uma proposta no formato acima.

---

## Artigo 4 — Padrões de código, qualidade e testes

### 4.1 Nomenclatura

| Elemento                                   | Convenção                                                | Exemplo                                   | Situação  |
| ------------------------------------------ | -------------------------------------------------------- | ----------------------------------------- | --------- |
| Funções, variáveis e constantes de módulo  | camelCase, em português, sem acentos                    | `classificarChave`, `limiteChave`, `versaoDdds` | [VIGENTE] |
| Funções classificadoras                    | `classificar<Tipo>`                                     | `classificarCpf`, `classificarEvp`        | [VIGENTE] |
| Arquivos e pastas                          | minúsculas, em português, sem acentos, com hífen entre palavras | `documentos.js`, `lote-worker.js` | [VIGENTE] |
| Códigos de motivo                          | MAIÚSCULAS_COM_SUBLINHADO                               | `DV_INVALIDO`, `EMAIL_LONGO`              | [VIGENTE] |
| Valores de `tipo`                          | `CPF`, `CNPJ`, `EMAIL`, `TELEFONE`, `EVP`               |                                           | [VIGENTE] |
| Colunas do CSV de saída e campos do JSON   | snake_case, em português, sem acentos                   | `chave_normalizada`, `motivo_erro`        | [PREVISTO] |
| Arquivos de teste                          | `tests/<modulo>.test.js`                                | `tests/documentos.test.js`                | [PREVISTO] |
| Nome de cada teste | Descreve o cenário e identifica o critério quando aplicável | `1.2 — CPF com dígito verificador inválido` | [PREVISTO] |

Os módulos DEVEM usar apenas exportações nomeadas (`export function`, `export const`) e NÃO DEVEM usar `export default`. [VIGENTE]

### 4.2 Tipagem e estilo

- O projeto usa JavaScript sem TypeScript e sem etapa de compilação. Adotar TypeScript exige emenda.
- PREFERENCIALMENTE usar JSDoc nos contratos compartilhados quando os argumentos, o retorno ou os erros precisarem de explicação adicional.

- Comparações DEVEM usar `===` e `!==`. Funções NÃO DEVEM alterar os argumentos recebidos.
- Formatação observada no código atual, que DEVE ser mantida: dois espaços de indentação, aspas duplas, ponto e vírgula e vírgula final em listas com várias linhas. [VIGENTE]
- Expressões regulares que definem o reconhecimento de um tipo DEVEM ser ancoradas com `^` e `$`. [VIGENTE]

### 4.3 Verificação mínima

Antes de cada commit que altere `src/`, `web/` ou `tests/`:

1. `node --test` DEVE terminar com zero falhas, executado a partir de `jessica-e-rebecca/`.
2. Os exemplos do README que forem afetados pela mudança DEVEM ser executados, e a saída DEVE ser conferida.
3. NÃO DEVE haver testes desativados com `skip` ou `todo` sem uma referência a uma pergunta em aberto da spec.

Antes de considerar uma etapa do plano concluída, ou antes da entrega:

4. Todo critério numerado da spec que estiver no escopo da etapa DEVE ter pelo menos um teste automatizado, ou um registro de verificação manual em `docs/revisao.md` se o critério for exclusivo da Web (Art. 4.4).
5. A paridade entre CLI e Web DEVE ser conferida com a lista de casos compartilhada (Art. 4.4).

### 4.4 Quando cada tipo de teste é obrigatório

| Tipo                    | Obrigatório quando                                                                                                                                                                                                                                         | Como                                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **Unitário** | Regras de validação, leitura e processamento de CSV, máscaras e regressões de comportamento. | `node --test`, chamando diretamente os módulos compartilhados. |
| **Contrato do catálogo** | Sempre.                                                                                                                                                                                                                                                    | Um teste DEVE verificar que todo código devolvido pelo núcleo existe em `mensagens` e que toda entrada de `mensagens` é usada. |
| **Integração**          | Em todo comando e opção da CLI (`validar`, `lote`, `-o`, `--json`, `--strict`, `--mascarar`), em cada código de saída (0, 1 e 2) e no fluxo leitura → processamento → serialização do lote.                                                                  | `node:child_process` capturando stdout, stderr e código de saída. Arquivos em diretório temporário. |
| **Paridade** | Antes de fechar as etapas avulsa e de lote e quando uma mudança afetar resultados. | Usar entradas e saídas esperadas da spec nas duas interfaces e registrar a conferência. |
| **Ponta a ponta na Web** | Em mudanças que afetem os critérios 4.1 a 4.6 e antes da entrega. | Roteiro manual em `docs/revisao.md`, com navegador, versão, critério e resultado. |
| **Desempenho** | Antes da entrega e após correções feitas para atingir a meta. | Medir o lote sintético de 10.000 linhas na CLI e na Web conforme I8. |

### 4.5 Mensagens de erro

1. As mensagens DEVEM estar em português, começar com letra minúscula e terminar sem ponto, seguindo o padrão do catálogo atual. [VIGENTE]
2. As mensagens NÃO DEVEM conter o valor da chave, nem parte dele. Elas identificam o problema pelo motivo e, no lote, pela linha e pela coluna.
3. Os erros de estrutura do lote DEVEM identificar a linha física do erro, contando o cabeçalho como linha 1, quando o leitor conseguir determiná-la.
4. Renomear ou remover um código de motivo, ou mudar o texto de uma mensagem que aparece na spec, é uma mudança de contrato. A spec DEVE ser atualizada no mesmo commit.

### 4.6 Saída, logs e observabilidade

1. **Na CLI**, o resultado vai para stdout e os diagnósticos vão para stderr. Os códigos de saída são: 0 para sucesso, inclusive com chaves inválidas sem `--strict`; 1 para erro de uso, de arquivo ou de estrutura; 2 para chaves inválidas com `--strict`. [PREVISTO, CLI avulsa VIGENTE]
2. A chave pode aparecer nos resultados solicitados, incluindo a tela de validação avulsa, a prévia do lote, stdout, o arquivo indicado em `-o` e o download da Web. Diagnósticos, stderr, console e mensagens de exceção NÃO DEVEM incluir valores de chaves.
3. `src/core` e `src/lote` NÃO DEVEM chamar `console`. A saída da CLI e da Web é responsabilidade de suas interfaces.
4. A observabilidade do projeto se limita ao resumo do lote (total, válidas, inválidas e contagem por tipo), aos códigos de saída e à versão da lista de DDDs. Telemetria, analytics e envio de erros para serviços externos NÃO DEVEM existir.

---

## Artigo 5 — Segurança, privacidade e dados

### 5.1 Processamento local

1. O código em `src/` e em `web/` NÃO DEVE usar `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator.sendBeacon`, `node:http`, `node:https` nem `node:net`. Ferramentas de desenvolvimento em `scripts/` são a exceção. Uma busca por esses identificadores em `src/` e `web/` DEVE retornar zero ocorrências.
2. A página Web DEVE usar uma política de segurança de conteúdo com `connect-src 'none'`, conforme o design. [PREVISTO]
3. A Web NÃO DEVE carregar scripts, estilos, fontes ou imagens de outra origem.
4. O conferente DEVE poder verificar, pela aba Rede das ferramentas do navegador, que nenhuma requisição sai da página durante um lote (critério 4.3). Essa conferência DEVE ser registrada em `docs/revisao.md`.

### 5.2 Proteção das chaves Pix

Uma chave Pix (CPF, telefone ou e-mail) é um dado pessoal. Toda entrada recebida pela ferramenta DEVE ser tratada como potencialmente real, mesmo quando a orientação for usar dados sintéticos.

1. A ferramenta DEVE exibir o aviso recomendando o uso de dados sintéticos na abertura da Web e no início de um lote na CLI. O aviso NÃO DEVE impedir o uso (critério 4.4). [PREVISTO]
2. O mascaramento DEVE seguir exatamente a tabela da spec. Uma mudança no padrão de máscara exige alterar a spec. [PREVISTO]
3. **Proteção contra fórmulas.** Na exportação CSV para planilhas, aplicar o prefixo `'` aos campos copiados da entrada que comecem com `=`, `+`, `-` ou `@`, conforme o design. O ajuste ocorre após o mascaramento, se ativado. Os valores gerados pelo núcleo e a saída JSON preservam o conteúdo correspondente.

4. Na Web, o conteúdo do arquivo e os resultados NÃO DEVEM ser gravados em `localStorage`, `sessionStorage`, `IndexedDB`, cookies ou no cache de Service Worker.

### 5.3 Dados sintéticos

1. Exemplos na documentação, fixtures, testes, protótipos e mensagens de commit DEVEM usar apenas dados sintéticos.
2. Os CPFs e CNPJs de exemplo DEVEM ser os que já estão na spec, como `529.982.247-25` e `11.222.333/0001-81`, ou números gerados pelo algoritmo de dígito verificador. NÃO DEVEM ser copiados de pessoas ou empresas reais.
3. Usar endereços sintéticos nos exemplos de e-mail. Para novos exemplos válidos, preferir domínios como `example.com`.
4. Fixtures versionadas DEVEM conter apenas dados sintéticos. Identificar a origem em documentação junto ao arquivo, preservando a estrutura CSV da fixture.
5. O lote usado na medição DEVE conter dados sintéticos. Registrar como reproduzi-lo em `docs/revisao.md`.

### 5.4 Exportação e retenção

1. **CLI.** Com `-o`, gravar em arquivo temporário no diretório do destino, publicar o resultado ao concluir e remover o temporário se a gravação falhar. O arquivo de entrada DEVE permanecer disponível com seu conteúdo original. [PREVISTO]
2. **Web.** Gerar o download por `Blob` local e liberar a URL temporária quando deixar de ser usada. Ao cancelar, descartar o resultado parcial. [PREVISTO]
3. **Retenção.** A ferramenta não guarda nada além do arquivo que a pessoa pediu. Não há histórico, cache nem cópia de segurança, e o histórico de lotes está fora do escopo (Art. 1.3). A guarda e o descarte dos arquivos exportados são responsabilidade de quem usa. O README DEVE informar isso.

### 5.5 Autenticação, autorização e migração

- **Autenticação e autorização** não se aplicam: não há servidor, contas nem dados compartilhados. O controle de acesso é o do sistema operacional sobre os arquivos de entrada e saída. Introduzir um componente que exija autenticação viola o P2 e o Art. 1.3, item 7, e exige emenda.
- **Migração de dados** não se aplica, porque não há banco nem estado persistido. Os contratos abaixo funcionam como esquemas, e mudar qualquer um deles é uma mudança incompatível:
  - o objeto de resultado (I4);
  - os códigos de motivo;
  - as colunas e a ordem do CSV de saída (I6);
  - o formato JSON da CLI;
  - os códigos de saída.

  Uma mudança incompatível DEVE atualizar a spec, os testes e a documentação de uso afetada no mesmo conjunto de commits.
- **Atualização da lista de DDDs.** Conferir a lista versionada antes da entrega. Se a lista mudar, atualizar `versaoDdds` e indicar no commit a referência da Anatel usada na conferência. A aplicação usa a lista local durante a execução.

---

## Artigo 6 — Governança de especificações

### 6.1 Fluxo obrigatório

```
PRD (por quê, para quem)  →  spec.md (o quê, critérios numerados)  →  design.md (como)
      →  plano.md (tarefas)  →  teste que falha  →  código  →  verificação  →  docs/revisao.md
```

1. Nenhum código que muda comportamento observável PODE ser escrito antes de existir um critério numerado na spec que o descreva.
2. Duas exceções não precisam de critério novo:
   - refatorações sem mudança de comportamento, comprovadas pelos testes existentes;
   - correções que fazem o código obedecer a um critério que já existe.

   Nos dois casos, o commit DEVE citar o critério ou dizer `refactor`.
3. Uma tarefa PREFERENCIALMENTE começa por um teste que falha ou que caracteriza o comportamento atual, como o plano já faz nas tarefas 01 a 26.

### 6.2 Hierarquia em caso de conflito

Quando dois documentos discordam, prevalece o primeiro desta lista:

1. Constituição
2. `spec.md`
3. `prd.md`
4. `design.md`
5. `plano.md`
6. Código

Ao encontrar uma divergência, corrigir a referência afetada no mesmo ciclo de trabalho. Usar a numeração da spec nos testes, tarefas e revisões.

### 6.3 Conteúdo mínimo de uma especificação

Uma especificação, ou uma alteração em `spec.md`, só é aceita se tiver todos os itens abaixo:

1. **Por quê**: o problema e a história do PRD de origem.
2. **Escopo**: a tabela de fluxos com as colunas CLI e Web e a situação de cada fluxo.
3. **Regras** de negócio e limites aplicáveis ao comportamento descrito.
4. **Critérios numerados** no formato Dado/Quando/Então. Cada critério DEVE ter:
   - uma entrada, condição ou ação que possa ser reproduzida com dados sintéticos, quando houver dados de chave,
   - um resultado verificável pelos campos, mensagens ou efeitos definidos no critério.

   Expressões como "rápido", "amigável", "corretamente" ou "adequado" NÃO DEVEM aparecer sem um número ou valor que as defina.
5. **Motivos de erro** apresentados a quem usa. Os códigos internos ficam no catálogo de mensagens e são cobertos pelos testes do núcleo.
6. **Paridade** entre as interfaces nos comportamentos compartilhados e indicação das opções próprias de cada interface.
7. **Privacidade** conforme as regras do Art. 5 para os fluxos que recebem, exibem ou exportam chaves.
8. **Conformidade** com as invariantes do Art. 1.4 e referência à emenda se houver mudança nessas regras.
9. **Perguntas em aberto e fora do escopo**. Um critério que dependa de uma pergunta em aberto NÃO DEVE ser implementado até que ela seja respondida.

### 6.4 Papéis, revisão e uso de agentes de IA

1. A outra mantenedora DEVE revisar cada etapa antes de ela ser considerada concluída. A revisão pode ocorrer no pull request, nos commits ou em dupla, com registro em `docs/revisao.md`.
2. Agentes de IA DEVEM ler esta Constituição e a spec antes de gerar código ou documentos.
3. Agentes de IA DEVEM citar os critérios que implementam.
4. Quando a tarefa conflitar com esta Constituição, o agente DEVE parar e relatar o conflito, sem contorná-lo.
5. Agentes de IA NÃO DEVEM:
   - alterar esta Constituição;

   - adicionar dependências;
   - mudar os limites da I8;
   - usar dados que pareçam reais.
6. Um código gerado por IA passa pelos mesmos requisitos de verificação e revisão de um código escrito por uma pessoa. A responsabilidade pelo commit é de quem o faz.

### 6.5 Emendas

**Quem propõe.** Jéssica ou Rebecca. Pessoas externas e agentes de IA podem sugerir uma emenda, mas a proposta formal precisa ser apresentada por uma das mantenedoras.

**Proposta.** A proposta DEVE ser um arquivo `docs/emendas/NNN-titulo.md` com:

1. os artigos e itens afetados;
2. o texto atual e o texto proposto, lado a lado;
3. o motivo e a evidência, como um critério, uma medição, um defeito ou uma decisão de produto;
4. o impacto em spec, design, plano, código e testes;
5. os pontos em aberto que a emenda resolve, quando aplicável,
6. a situação, que pode ser `proposta`, `aprovada` ou `rejeitada`.

**Revisão.** A outra mantenedora DEVE registrar no arquivo da emenda a aprovação, o pedido de ajustes ou a rejeição antes da aplicação.

**Aprovação.** Uma emenda é aprovada quando as duas mantenedoras registram no arquivo o nome e a data da aprovação.

**Aplicação.** Depois da aprovação, o texto da Constituição é alterado num commit `docs(constituicao): aplica emenda NNN`. A versão do documento muda conforme o tipo de alteração:

- **maior**, quando uma invariante, um princípio ou um não objetivo muda;
- **menor**, quando uma regra é acrescentada;
- **correção**, quando a mudança é só de redação.

A alteração também DEVE ser registrada no histórico abaixo.

### 6.6 Ratificação

Jéssica e Rebecca ratificaram a Constituição em 15/12/2026.

| Mantenedora | Aprovação | Data |
| ----------- | --------- | ---- |
| Jéssica     | Aprovada  | 15/12/2026 |
| Rebecca     | Aprovada  | 15/12/2026 |

### 6.7 Entrega final

A entrega DEVE reunir a spec, o design, o protótipo, o plano, a aplicação e os testes. O README DEVE incluir tutorial inicial, guia de uso, referência e explicação. O histórico DEVE seguir Conventional Commits.

A revisão em `docs/revisao.md` DEVE registrar a saída real de `node --test`, a conferência do fluxo Web e pelo menos três decisões reais nas quais a dupla corrigiu ou rejeitou uma proposta do agente, com os respectivos motivos. Cada critério de aceite DEVE ter uma verificação correspondente. A dupla demonstra a aplicação e a execução dos testes na apresentação.

### Histórico de versões

| Versão | Data       | Emenda | Resumo                    |
| ------ | ---------- | ------ | ------------------------- |
| 1.0.0  | 15/12/2026 | —      | Versão inicial ratificada. |
