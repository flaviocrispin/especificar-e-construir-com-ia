# Design: Calculadora de Frete por Faixa de CEP e Peso

Requisitos e critérios de aceite: ver [prd.md](prd.md) e [spec.md](spec.md).
Plano de implementação: [plano.md](plano.md) (variação A, escolhida) e
[tarefas.md](tarefas.md).

## Contexto e escopo

O frete hoje é um valor fixo configurado na loja, sem modelo de dados próprio.
Este documento descreve como armazenar as tabelas de frete com vigência e
histórico, como calcular o frete a partir delas e como o reajuste em lote e a
simulação usam esse mesmo núcleo. O cadastro e a alteração de faixas são
feitos apenas pelo formulário do painel; não há importação de arquivos.

As tabelas ficam num **arquivo JSON**, sem banco de dados, e o código é Python 3
só com a biblioteca padrão (direção técnica do [plano](plano.md)).

Escopo: modelo de dados, armazenamento, serviço de cálculo, reajuste em lote e
trilha de auditoria. A tela em que o cliente final vê o frete fica fora; ela
consome o serviço de cálculo descrito aqui. A API HTTP que expõe esses
serviços também fica para depois (etapa 9 do plano): hoje eles são funções
Python, chamadas diretamente.

## Objetivos

- Um único motor de cálculo, usado pelo checkout e pela simulação, para que a
  simulação nunca divirja do que o cliente paga.
- Responder "qual era / qual será o frete na data D" sem jobs agendados e sem
  reprocessar dados.
- Histórico obtido como consequência do modelo, não como um log paralelo que
  pode ficar fora de sincronia.
- Cálculo com p95 abaixo de 200 ms. Ainda não medido.

## Não objetivos

- Fluxo de aprovação de alterações e perfis de permissão finos (pendentes de
  decisão; o design só exige que toda escrita tenha um autor identificado).
- Cotação de frete com múltiplos volumes ou otimização de embalagem.
- Conciliação entre o frete cobrado e a fatura da transportadora.
- Integração com transportadoras por API (fora do escopo no PRD): todas as
  modalidades são calculadas pelas tabelas cadastradas.

## Design

### Modelo de dados: versões imutáveis

Uma faixa não é editada no lugar. Cada criação, alteração, substituição ou
exclusão acrescenta uma **versão** nova à lista `versoes` do arquivo:

```
{
  "versao_esquema": 1,                       -- formato do arquivo, para migrações
  "proximo_seq": 3,                          -- próximo seq a usar
  "modalidades": [
    {"id", "nome", "fator_cubagem", "ativa"}
  ],
  "versoes": [{
    "seq",                                   -- ordem global de escrita; identifica a versão
    "faixa_chave",                           -- chave estável da faixa, como "f1"
    "modalidade",                            -- id da modalidade
    "cep_ini", "cep_fim",                    -- CEP como inteiro de 8 dígitos
    "peso_ini_g", "peso_fim_g",              -- gramas, evita erro de ponto flutuante
    "valor_centavos", "prazo_dias",          -- prazo em dias úteis
    "vigente_desde",                         -- ISO 8601 com fuso; "agora" se não informado
    "registrado_em",                         -- ISO 8601 com fuso
    "prioridade",                            -- seq do cadastro da faixa: decide a sobreposição
    "excluida",                              -- versão de exclusão
    "operacao",                              -- CRIACAO|ALTERACAO|SUBSTITUICAO|EXCLUSAO
    "autor_id",
    "lote_id"                                -- preenchido se veio de reajuste em lote
  }],
  "lotes": [{
    "id", "autor_id", "modalidade",
    "regra",                                 -- {"tipo": PERCENTUAL|VALOR|PRAZO, "quantidade"}
    "filtro",                                -- faixas de CEP/peso usadas na seleção, ou null
    "vigente_desde", "faixas_alteradas", "criado_em"
  }]
}
```

Todos os números são inteiros. As datas ficam em texto ISO 8601 com o fuso
(`2026-12-10T09:00:00-03:00`) e são lidas no fuso `America/Sao_Paulo`, com o
`zoneinfo`. Ele usa a base de fusos do sistema operacional. O Windows não tem
essa base, e lá ela vem do pacote `tzdata` (decisão 6 do plano). O
`seq` faz o papel do id da versão: é por ele que o aviso de faixa igual, a
prévia do reajuste e a cotação apontam uma versão.

A `faixa_chave` identifica a faixa entre versões e é gerada na criação pelo
formulário. Alterações posteriores, individuais ou em lote, acrescentam versões
novas com a mesma chave.

**Faixa igual a uma existente.** Numa modalidade, nunca valem ao mesmo
tempo duas faixas com os mesmos `(cep_ini, cep_fim, peso_ini_g,
peso_fim_g)`. Cadastrar uma faixa igual a outra substitui a antiga
(critérios 1.5 e 1.6 do PRD). A substituição é gravada como uma versão
nova da `faixa_chave` existente, com os valores novos e o `vigente_desde`
informado, e não como uma chave nova. O efeito é o de excluir a antiga e
pôr a nova no lugar, sem tratamento especial:

- sem data, a versão nova vale já e a antiga deixa de valer;
- com data futura, a regra de vigência mantém a versão antiga até a data e
  usa a nova a partir dela;
- o histórico da faixa fica contínuo, e a entrada é marcada como
  substituição (`operacao = SUBSTITUICAO` na versão), com o antes e o
  depois.

O cadastro tem duas etapas, como o reajuste em lote. `cadastrar` verifica
se existe faixa igual (comparando com a versão mais recente de cada
`faixa_chave` da modalidade, incluídas as agendadas) e, se existir, não
grava: devolve a faixa encontrada para o aviso, com o `seq` dessa versão. O
cadastro só grava a substituição quando recebe a confirmação com esse `seq`.
Se, entre o aviso e a confirmação, a faixa igual mudar, a confirmação é
recusada (`Conflito`) e o aviso é mostrado de novo. Para que dois cadastros
simultâneos não criem duas chaves para a mesma faixa, toda escrita acontece
dentro do lock do arquivo (ver [Armazenamento](#armazenamento-em-arquivo-json)),
e a verificação é refeita lá dentro. Os valores comparados são os já
normalizados (CEP com 8 dígitos, peso em gramas), de modo que "01000000" e
"01000-000" ou "1" e "1,0" kg contam como iguais. Uma faixa excluída não
conta. Hoje nenhuma operação muda os limites de uma faixa existente; se uma
passar a mudar, a mesma verificação vale para ela.

**Prioridade na sobreposição.** Vale a faixa cadastrada por último (decisão
no PRD). Cada versão guarda a `prioridade` da faixa: na criação e na
substituição por faixa igual, ela recebe o `seq` da própria versão; numa
alteração (edição, agendamento ou reajuste em lote), ela é copiada da versão
anterior da mesma `faixa_chave`. Assim, mudar valor, prazo ou vigência nunca
muda qual faixa vale num trecho em comum (critério 4.8). O `seq` continua
decidindo qual versão de uma mesma faixa vale; a `prioridade` decide entre
faixas diferentes.

**Faixa vigente na data D** = para cada `faixa_chave`, a versão de maior `seq`
com `vigente_desde <= D`, descartada se `excluida`. Isso cobre ao mesmo tempo
o agendamento (versão futura ainda não aparece), a simulação em data futura
(basta passar D) e o histórico (as próprias versões, em ordem de `seq`). É a
única regra de vigência do código (`frete/vigencia.py`).

### Armazenamento em arquivo JSON

O estado inteiro fica em `dados/frete.json`, fora do git. Escolhemos um
arquivo, e não um banco, pela direção técnica do projeto (sem dependências
novas); o volume esperado, alguns milhares de faixas, cabe com folga em
memória.

- **Leitura:** o arquivo é carregado inteiro. Se ele ainda não existe, o
  estado começa vazio. Um `versao_esquema` diferente de 1 é recusado
  (`EsquemaDesconhecido`), para uma migração futura não ser lida errado.
- **Gravação atômica:** o estado é escrito em `frete.json.tmp`, forçado para o
  disco (`fsync`) e só então troca de lugar com o arquivo final
  (`os.replace`). Se algo falhar antes da troca, o arquivo final continua como
  estava e o `.tmp` é apagado.
- **Uma escrita por vez:** toda escrita roda numa transação que pega um lock
  exclusivo em `dados/frete.lock`, relê o arquivo, aplica a operação e grava. Esse lock faz o papel do `SELECT ... FOR UPDATE` de um
  banco. Ele serializa as escritas de todas as modalidades, e não só da mesma,
  o que é mais restritivo, mas suficiente para o volume de escritas do painel.
  Se a operação levanta um erro, nada é gravado; se o estado não mudou (um
  aviso de faixa igual, por exemplo), o arquivo não é regravado.
- **Lock portável (decisão 4 do plano):** o mecanismo depende do sistema,
  sempre com a biblioteca padrão. O lock fica num único lugar do código, e o
  resto do repositório não sabe qual dos dois foi usado.
  - **Linux e macOS:** `fcntl.flock`, que espera o lock pelo tempo que for
    preciso.
  - **Windows:** `msvcrt.locking` sobre o primeiro byte de `frete.lock`. Se o
    lock não sair em cerca de 10 segundos, a escrita falha com erro, e nada é
    gravado.
- **Limite:** nos dois casos, o lock só serializa processos da mesma máquina.
  Basta enquanto o armazenamento for um arquivo local; com mais de um
  servidor, o armazenamento precisa mudar (ver
  [Alternativas](#alternativas-consideradas)).

### Serviço de cálculo

`calcular(repo, cep, peso_real_g, dimensoes_cm, data) -> ResultadoCalculo`

1. Valida o formato do CEP: 8 dígitos, com ou sem hífen. Se falhar, a
   resposta pede um CEP válido (critério 4.7). Não há base de CEPs, e um CEP
   com formato válido não é conferido (ver a decisão "CEP: só o formato é
   validado" no PRD). Se nenhuma faixa o cobre, ele cai no passo 4.
2. Calcula o peso considerado por modalidade: `max(peso_real, peso_cubado)`,
   com `fator_cubagem` na modalidade — assim o design atende tanto a resposta
   "fator único" quanto "um por modalidade". O peso cubado é
   `c × l × a / fator`, em gramas, arredondado para cima. O peso e as
   dimensões chegam já somados para o pedido: como somar os itens ainda está
   em aberto no PRD.
3. Para cada modalidade ativa, percorre as faixas vigentes na data e fica com
   as que têm `cep_ini <= cep <= cep_fim` e `peso_ini < peso <= peso_fim`; na
   sobreposição vence a de maior `prioridade`. A varredura é linear, em
   memória: para milhares de faixas, custa milissegundos, e um índice só entra
   se uma medição mostrar necessidade.
4. Retorna cada cotação com a versão usada (`seq`) e o peso usado, que a
   simulação exibe e o checkout grava no pedido (rastreabilidade do valor
   cobrado). Se nenhuma modalidade atender, a resposta traz a mensagem "Não
   entregamos nessa região".

A simulação (`simular`) só chama `calcular` e acrescenta o texto da faixa e a
origem do peso (real ou cubado), sem repetir nenhuma regra.

Hoje cada cálculo relê o arquivo. Se a medição de latência pedir, o plano
prevê manter a cópia em memória e relê-la só quando a data de modificação do
arquivo mudar. Como a data entra na consulta, a virada de uma vigência
agendada não exige invalidar essa cópia.

### Indicação de sobreposição

A interface mostra a sobreposição na própria linha da tabela (alternativa A,
escolhida no PRD). Para isso, a listagem das faixas vigentes de uma
modalidade marca, para cada faixa, uma de três situações:

- **vale no trecho em comum:** ela se cruza com outra e é a de maior
  `prioridade`;
- **substituída em parte:** outra de maior `prioridade` cobre parte dela, e
  ela ainda vale no restante;
- **substituída (sem efeito):** faixas de maior `prioridade` cobrem, juntas, todo o
  seu intervalo de CEP e de peso, e ela não é usada em nenhum cálculo. Para
  saber isso, o intervalo da faixa é dividido em células pelos limites das
  faixas de maior `prioridade` que se cruzam com ela, e cada célula precisa estar
  coberta por alguma delas.

Como no protótipo, uma faixa sem efeito recebe só essa etiqueta; as outras
podem valer sobre umas e ser substituídas em parte por outras ao mesmo tempo.
Uma faixa com substituição por faixa igual agendada recebe também "Substituída
em" seguida da data.

Duas faixas se sobrepõem quando os intervalos de CEP e os de peso se cruzam.
Só entram as faixas vigentes na data da consulta: uma versão com
`vigente_desde` futuro não substitui nenhuma faixa antes dessa data.

A verificação é feita na leitura, sobre as faixas carregadas do arquivo, e não
é gravada: o resultado muda sozinho quando uma faixa é alterada, excluída ou
quando uma versão agendada entra em vigor. Ao salvar uma faixa, a resposta
traz as faixas com que ela se sobrepõe e quais delas ficam sem efeito, na data
de início da nova, para o aviso nomeá-las (critérios 1.4 e 1.7). Como não há
painel de revisão, não existe consulta separada de sobreposições.

### Reajuste em lote

Um reajuste atua sobre as faixas de uma única modalidade, selecionadas por
filtro (faixa de CEP, faixa de peso) ou marcadas uma a uma no formulário. A
regra é de um tipo só por operação: percentual sobre o valor, valor fixo em
reais somado ao valor, ou dias úteis somados ao prazo.

O fluxo tem duas chamadas:

1. `previsualizar(modalidade, seleção, regra, vigente_desde)` calcula, sem
   gravar nada, o valor e o prazo novos de cada faixa selecionada. A base é a
   versão vigente de cada faixa em `vigente_desde` (ou agora), de modo que um
   reajuste agendado sobre outro já agendado parte do valor que estará
   valendo naquela data. Se algum valor ou prazo resultante for negativo, a
   resposta lista essas faixas e o reajuste não pode ser confirmado. A
   resposta inclui o maior `seq` da modalidade no momento da prévia.
2. `aplicar(...)` recebe a mesma entrada e o `seq` da prévia. Se a modalidade
   recebeu alguma escrita depois da prévia, o reajuste é recusado
   (`Conflito`) e o lojista precisa gerar uma prévia nova; assim o que é
   gravado é sempre o que ele viu. Caso contrário, o serviço acrescenta um
   lote em `lotes` e uma versão nova por faixa, todas com o mesmo `lote_id` e
   `vigente_desde`, numa única gravação atômica do arquivo, dentro do lock: ou
   todas as faixas mudam, ou nenhuma.

Os cálculos usam apenas inteiros. O percentual é guardado em centésimos de
ponto percentual (10% = 1000) e o resultado é arredondado para o centavo
mais próximo (meio centavo arredonda para cima). Um reajuste não cria nem
exclui faixas.

### Histórico

Consulta direta sobre `versoes` (diferença entre cada versão e a anterior na
mesma `faixa_chave`) e `lotes`, com filtros por modalidade, faixa de CEP e
período. Um reajuste em lote aparece como uma única entrada (autor, data,
modalidade, regra e número de faixas), que se expande nas versões com o mesmo
`lote_id`. Não existe log separado.

## Alternativas consideradas

**A. Tabela mutável + log de auditoria + job de agendamento.** Cada faixa é uma
linha atualizada no lugar; alterações futuras ficam numa fila que um job
aplica na data.
- Prós: consultas de cálculo triviais; modelo familiar para a equipe.
- Contras: se o job falha ou atrasa, o preço errado vale em produção; simular
  uma data futura exige "reaplicar" a fila em memória, duplicando a lógica do
  cálculo; o log de auditoria pode divergir do estado real.

**B. Matriz pré-calculada por prefixo de CEP.** A cada alteração, expandir as
faixas numa tabela `(modalidade, prefixo_cep_5, faixa_peso) -> valor, prazo`.
- Prós: busca O(1) por chave; sobreposição resolvida uma vez, na escrita.
- Contras: até 100 mil prefixos × faixas de peso × modalidades por data de
  vigência; reconstrução cara a cada reajuste em lote; perde a ligação direta com a
  faixa cadastrada, que a simulação e o histórico precisam mostrar.

**C. Plataforma terceirizada de cotação de frete.** Delegar as tabelas a um
agregador externo.
- Prós: integrações com transportadoras prontas; menos código próprio.
- Contras: custo por cotação; dependência de disponibilidade externa também
  para as tabelas próprias; o histórico e a simulação com vigência futura
  ficariam limitados ao que a plataforma oferece.

Escolhemos versões imutáveis porque um único mecanismo resolve vigência,
sobreposição, simulação e histórico, e o volume esperado (milhares de faixas)
não justifica a pré-computação da alternativa B.

**Armazenamento.** A primeira versão deste design previa um banco relacional,
com uma tabela por estrutura, `SELECT ... FOR UPDATE` e índice por CEP. A
direção técnica do projeto trocou o banco por um arquivo JSON. O
[plano](plano.md) comparou duas formas de guardar o JSON: versões imutáveis
(variação A, escolhida, que mantém este modelo) e estado atual com log de
eventos (variação B, parecida com a alternativa A acima). O modelo de versões
não depende do arquivo: se o volume ou o número de servidores crescer, a
mesma estrutura volta para um banco sem mudar as regras.

## Preocupações transversais

**Segurança.** Toda escrita grava `autor_id`; o modelo comporta perfis e
aprovação depois sem migração. Hoje as funções recebem o `autor_id` de quem as
chama: a autenticação do usuário do painel fica com a camada que vai expô-las
(a API da etapa 9). O reajuste em lote valida a regra e a seleção (a
modalidade e as faixas precisam existir) e não confia na prévia: os valores
novos são recalculados em `aplicar`. Quando houver um endpoint público de
cálculo, ele terá *rate limit* para evitar raspagem da tabela de preços.

**Privacidade.** O CEP do cliente, combinado ao pedido, é dado pessoal (LGPD).
Logs e métricas guardam apenas os 5 primeiros dígitos; o CEP completo fica só
no pedido. O histórico guarda o identificador do usuário do painel; a política
de retenção fica pendente. Por isso nada é apagado do arquivo.

**Observabilidade.** Entra junto com a API, quando o cálculo passar a ser
chamado de fora:
- Métricas: latência do cálculo (p50/p95) por modalidade; taxa de "Não
  entregamos nessa região" por prefixo de CEP (aponta buracos na tabela);
  faixas alteradas por reajuste em lote e reajustes recusados por escrita
  concorrente.
- Logs estruturados com `trace_id` por cálculo, listando o `seq` das versões
  escolhidas e o peso considerado.
- Alertas: salto de "Não entregamos" logo após uma alteração de faixas ou na
  virada de uma vigência agendada; variação do frete médio cobrado acima de um
  limiar logo após um reajuste em lote entrar em vigor.
