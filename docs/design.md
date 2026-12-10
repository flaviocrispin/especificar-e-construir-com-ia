# Design: Organizador de Prazos da Faculdade

> **Status:** versão 1 (10/12/2026). Os requisitos estão em `docs/prd.md`, e este documento só diz **como** construir.

## Contexto e escopo

O PRD define três operações: registrar, ver e concluir entregas. Elas usam um arquivo local, e a aplicação precisa rodar em qualquer computador com Node.js 24 ou mais novo, sem instalar mais nada. Este documento decide três coisas: a interface, o armazenamento e como dividir o código para que as regras de prazo sejam testáveis com um "agora" fixo, tanto nos testes quanto no roteiro da demonstração.

## Objetivos

- **Regras de prazo testáveis sem relógio e sem disco.** Agrupar, ordenar, montar o resumo e escrever o tempo relativo são funções puras.
- **Zero dependências em tempo de execução:** só os módulos do próprio Node. O TypeScript (`tsc`, para checar os tipos) e o `@types/node` entram só no desenvolvimento.
- **Demonstração reproduzível.** Dá para fixar o "agora" e escolher o arquivo pela linha de comando, sem mexer no código.
- **O arquivo nunca fica pela metade.** Uma falha ao salvar não corrompe as entregas que já estavam guardadas.

## Não objetivos

- Dois processos gravando o mesmo arquivo ao mesmo tempo. Não há trava, e vale a última gravação.
- Migração de formato do arquivo. O campo `versao` existe só para permitir uma migração no futuro.
- Desempenho com milhares de entregas. Tudo é carregado na memória e filtrado ali, porque um semestre tem dezenas de entregas.
- Publicação no npm, etapa de compilação ou executável. A aplicação roda com `node prazos/main.ts`.
- Interface em outro idioma além do português.

## Design

### Módulos

O código fica em `prazos/`, na raiz do projeto. O Node 24 executa TypeScript direto, apagando os tipos, então `node prazos/main.ts` funciona sem `npm install` e sem compilar, o que ajuda o O3. Para isso, os imports usam a extensão `.ts`, o `package.json` declara `"type": "module"` e o `tsconfig.json` liga `erasableSyntaxOnly` (sem `enum` nem outras construções que exigem compilação).

```
prazos.json        dados locais (no .gitignore)
prazos/
  modelo.ts        tipo Entrega e conversão de e para o JSON
  datas.ts         fuso UTC−3, leitura de data e horário, regra do ano
  agrupamento.ts   funções puras: agrupar, resumo, tempo relativo, formatação
  operacoes.ts     funções puras: registrar e concluir sobre uma lista
  armazenamento.ts ler e salvar o JSON
  cli.ts           lê os argumentos; a única parte que lê o relógio e imprime
  main.ts          chama main() de cli.ts
tests/             testes (node --test)
```

As dependências vão em uma direção só: `cli` → `operacoes` e `agrupamento` → `modelo` e `datas`. O `armazenamento` só depende de `modelo`. Nenhuma função pura chama `new Date()` sem argumento, `console` ou `node:fs`.

### Modelo

```ts
type Entrega = Readonly<{
  id: number;            // sequencial, nunca reaproveitado
  title: string;
  dueAt: Date;           // lido em UTC−3; entrega sem horário guarda 23:59
  courseName: string;
  type: string | null;   // sempre null nesta versão (compatibilidade com o ufba.app)
  url: string | null;    // sempre null nesta versão (compatibilidade com o ufba.app)
  done: boolean;         // concluída (H3)
}>;
```

- **Nomes dos campos:** os mesmos no código e no JSON. A única conversão é a de `dueAt`, que é texto no arquivo e `Date` no código.
- **`type` e `url`:** existem para o arquivo ser compatível com o ufba.app. Nesta versão são sempre `null`: nenhum comando os preenche, e eles não entram na visão nem na comparação de duplicatas.
- **`done`:** é o único campo além da lista pedida. Sem ele não existe "concluir".
- **Fuso:** um deslocamento fixo de −3 horas. Os dias de calendário são calculados subtraindo 3 horas do instante e lendo com os métodos `getUTC*`, para o resultado não depender do fuso do computador.
- **Próximo id:** 1 se não há entregas (CA34). Senão, `max(id) + 1`. Como nada é apagado, nenhum id é reaproveitado.

### Funções puras centrais

```ts
agrupar(entregas: readonly Entrega[], agora: Date): Visao
    // Visao: atrasadas, hoje, proximos (listas já ordenadas) e resumo (string)
tempoRelativo(entrega: Entrega, agora: Date): string
formatar(visao: Visao, agora: Date): string

lerData(texto: string, agora: Date): DataCalendario      // lança EntradaInvalida
lerHorario(texto?: string): Horario                      // lança EntradaInvalida; sem texto vira 23:59
registrar(entregas, campos, agora): { entregas: Entrega[]; nova: Entrega; avisos: string[] }
concluir(entregas, id): { entregas: Entrega[]; concluida: Entrega }
```

- **Sem mutação:** as funções recebem a lista e devolvem uma lista nova.
- **Erros:** um erro de regra vira `EntradaInvalida(campo, mensagem)` ou `EntregaNaoEncontrada`, e o texto da mensagem já é o que a usuária vai ler.
- **Ordem dentro do grupo:** a chave é `(dueAt, chaveTexto(courseName))`.
- **Normalização:** `chaveTexto` serve à ordenação e às duplicatas. Ela aplica `normalize("NFKD")`, tira as marcas de acento, faz `toLowerCase()` e `trim()`.
- **Datas que não existem:** o `Date` do JavaScript transforma 30/02 em 02/03 sem reclamar. Por isso `lerData` confere se dia, mês e ano continuam os mesmos depois de montar a data (CA12 e CA22).

### Armazenamento

- **Onde:** `prazos.json` na raiz do projeto, que já está no `.gitignore`. O caminho exato é `path.join(import.meta.dirname, "..", "prazos.json")`, ou seja, uma pasta acima da pasta de `armazenamento.ts` (`prazos/` → raiz). Ele não depende da pasta atual, então rodar a aplicação de outra pasta não cria um segundo arquivo. Se o pacote mudar de lugar, essa linha muda junto, e um teste confere que o caminho termina na raiz.
- **Formato:** `{"versao": 1, "entregas": [...]}`, com `dueAt` em ISO 8601 com fuso (`"2026-12-12T23:59:00-03:00"`).
- **Leitura:** se o arquivo não existe, a lista é vazia. Se o JSON é inválido, o formato é desconhecido ou falta um campo, levanta `ArquivoIlegivel(caminho)` e não grava nada.
- **Gravação atômica:** grava em `prazos.json.tmp` e depois chama `fs.renameSync`, que substitui o arquivo antigo.

### Interface de linha de comando

```
node prazos/main.ts                       # ver (comando padrão)
node prazos/main.ts registrar "Cálculo II" "Lista 3" 12/12 [--hora 23:59]
node prazos/main.ts concluir 3
opções globais (H5 do PRD): --arquivo CAMINHO   --agora "08/12/2026 10:00"   --debug
```

- **O que `main(argv)` faz:** lê o arquivo, chama uma função pura, salva se algo mudou e imprime o resultado.
- **Erros:** `main` captura as exceções de domínio e de arquivo, imprime a mensagem e sai com código 1.
- **Erros de uso (CA38):** os argumentos são lidos com `parseArgs`, de `node:util`. Ele lança erros com texto em inglês, que `cli.ts` captura e troca por uma mensagem em português ("Faltou informar a data. Exemplos no README."), saindo com código 2. A ajuda (`-h`) é um texto nosso, todo em português.
- **`--debug`:** mostra o stack trace. Sem essa opção, ele nunca aparece.
- **Roteiro da demonstração:** usa `--agora` e `--arquivo` com um arquivo próprio, sem tocar no `prazos.json` real.

### Testes

- **Funções puras:** cada critério de aceite do PRD vira um teste das funções puras, com `agora` fixo.
- **Armazenamento:** é testado numa pasta temporária (`fs.mkdtempSync`), cobrindo arquivo inexistente, corrompido, ida e volta, e um `.tmp` que sobrou de uma gravação interrompida.
- **Interface:** alguns testes chamam `main([...])` e capturam a saída com `mock.method(console, "log")`, de `node:test`, para conferir os códigos de saída e que não aparece stack trace.

## Alternativas consideradas

### Interface: linha de comando × página web local

| | Linha de comando (**escolhida**) | Página web local (`node:http`) |
|---|---|---|
| Prós | Cada comando é uma linha, então dá para registrar em menos de 30 s (O2) e copiar o comando do README. Testa sem navegador. `--agora` e `--arquivo` saem de graça para o roteiro. Pouco código. | Mais amigável para quem nunca usou um terminal. Concluir pode ser um botão ao lado da entrega. Fica bem numa apresentação. |
| Contras | Quem nunca usou terminal precisa do README. Matéria com espaço exige aspas. | Precisa de um servidor rodando, HTML e formulários. Testar a tela é difícil, e a camada não testada cresce. Leva mais tempo de construção, num prazo curto (18/12). |

Como a lógica é pura, uma página web pode ser acrescentada depois por cima das mesmas funções, sem mudar as regras.

### Armazenamento: JSON × SQLite

| | JSON (**escolhido**) | SQLite (`node:sqlite`, também do próprio Node) |
|---|---|---|
| Prós | Dá para ler e corrigir à mão, e é fácil mostrar na demonstração. Montar um arquivo de roteiro é só escrever um texto. Carregar tudo na memória combina com as funções puras. | Transações e integridade garantidas pelo banco. Ids com `AUTOINCREMENT`. Consultas por data, se o volume crescer. |
| Contras | A gravação atômica é por nossa conta (`fs.renameSync`). Não há concorrência nem consultas. O arquivo inteiro é regravado a cada mudança. | Arquivo binário: não dá para ler nem consertar num editor. Exige esquema e criação de tabela. Converter linha em `Entrega` e as datas com fuso dá trabalho (o SQLite não tem tipo de data). Para dezenas de registros, é complexidade sem ganho. |

## Preocupações transversais

**Segurança.** A aplicação não usa rede, `eval` nem shell. O arquivo é lido só com `JSON.parse`, e cada campo é validado ao virar `Entrega`, de modo que um arquivo adulterado resulta em `ArquivoIlegivel`, nunca em execução de código. `type` e `url` existem só no formato do arquivo e ficam sempre vazios nesta versão, então nenhum link é exibido, aberto ou seguido. A gravação atômica protege contra uma interrupção no meio da escrita.

**Privacidade.** Os dados ficam só no computador de quem usa. O `prazos.json` está no `.gitignore`, para que os prazos reais da dupla não acabem num commit. O roteiro da demonstração usa um arquivo com dados fictícios, por exemplo `demo/roteiro.json`. Não há telemetria, conta nem sincronização.

**Observabilidade.** Por ser uma ferramenta local de uso pessoal, não há logs persistentes. O que se observa é:
- os **códigos de saída** (0 deu certo, 1 erro de entrada ou de arquivo, 2 erro de uso);
- as **mensagens de erro**, sempre com o campo ou o caminho envolvido;
- o **`--debug`**, que mostra o stack trace para quem está desenvolvendo;
- o **próprio `prazos.json`**, legível, que é a ferramenta de diagnóstico do estado.
