# Design: Calculadora de Frete por Faixa de CEP e Peso

Requisitos e critérios de aceite: ver [prd.md](prd.md).

## Contexto e escopo

O frete hoje é um valor fixo configurado na loja, sem modelo de dados próprio.
Este documento descreve como armazenar as tabelas de frete com vigência e
histórico, como calcular o frete a partir delas e como o reajuste em lote e a simulação usam esse mesmo núcleo. O cadastro e a
alteração de faixas são feitos apenas pelo formulário do painel; não há
importação de arquivos.

Escopo: modelo de dados, serviço de cálculo, reajuste em lote e trilha de
auditoria. A tela em que o cliente final vê o frete fica fora; ela
consome o serviço de cálculo descrito aqui.

## Objetivos

- Um único motor de cálculo, usado pelo checkout e pela simulação, para que a
  simulação nunca divirja do que o cliente paga.
- Responder "qual era / qual será o frete na data D" sem jobs agendados e sem
  reprocessar dados.
- Histórico obtido como consequência do modelo, não como um log paralelo que
  pode ficar fora de sincronia.
- Cálculo com p95 abaixo de 200 ms.

## Não objetivos

- Fluxo de aprovação de alterações e perfis de permissão finos (pendentes de
  decisão; o design só exige que toda escrita tenha um autor identificado).
- Cotação de frete com múltiplos volumes ou otimização de embalagem.
- Conciliação entre o frete cobrado e a fatura da transportadora.
- Integração com transportadoras por API (fora do escopo no PRD): todas as
  modalidades são calculadas pelas tabelas cadastradas.

## Design

### Modelo de dados: versões imutáveis

Uma faixa não é editada no lugar. Cada criação, alteração ou exclusão insere
uma **versão** nova:

```
modalidade(id, nome, fator_cubagem, ativa)

faixa_versao(
  id, modalidade_id, faixa_chave,          -- chave estável da faixa
  cep_ini INT, cep_fim INT,                -- CEP normalizado para 8 dígitos
  peso_ini_g INT, peso_fim_g INT,          -- gramas, evita erro de ponto flutuante
  valor_centavos INT, prazo_dias_uteis INT,
  vigente_desde TIMESTAMP,                 -- "agora" se não informado
  registrado_em TIMESTAMP, seq BIGINT,     -- ordem global de escrita
  prioridade BIGINT,                       -- seq do cadastro da faixa: decide a sobreposição
  excluida BOOL,                           -- versão de exclusão
  operacao,                                -- CRIACAO|ALTERACAO|SUBSTITUICAO|EXCLUSAO, para o histórico
  autor_id, lote_id NULL                   -- preenchido se veio de reajuste em lote
)

lote_reajuste(
  id, autor_id, modalidade_id,
  regra JSON,                              -- {tipo: PERCENTUAL|VALOR|PRAZO, quantidade}
  filtro JSON,                             -- faixas de CEP/peso usadas na seleção
  vigente_desde TIMESTAMP,
  faixas_alteradas INT, criado_em TIMESTAMP
)
```

A `faixa_chave` identifica a faixa entre versões e é gerada na criação pelo
formulário. Alterações posteriores, individuais ou em lote, inserem versões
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
grava: devolve a faixa encontrada para o aviso. O cadastro só grava a
substituição quando recebe a confirmação com o id dessa faixa. Se, entre o
aviso e a confirmação, a faixa igual mudar, a confirmação é recusada e o
aviso é mostrado de novo. Para que dois cadastros simultâneos não criem
duas chaves para a mesma faixa, a transação trava antes a linha da
`modalidade` (`SELECT ... FOR UPDATE`), o que serializa as escritas de uma
mesma modalidade. Os valores comparados são os já normalizados (CEP com 8
dígitos, peso em gramas), de modo que "01000000" e "01000-000" ou "1" e
"1,0" kg contam como iguais. Uma faixa excluída não conta. Hoje nenhuma
operação muda os limites de uma faixa existente; se uma passar a mudar, a
mesma verificação vale para ela.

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
(basta passar D) e o histórico (as próprias versões, em ordem de `seq`).

### Serviço de cálculo

`calcular(cep, itens | peso+dimensões, data = agora) -> [Cotacao] | erro`

1. Valida e normaliza o CEP. A existência do CEP é verificada numa base de
   CEPs local (atualizada periodicamente), não em serviço externo por chamada.
2. Calcula o peso considerado por modalidade: `max(peso_real, peso_cubado)`,
   com `fator_cubagem` na modalidade — assim o design atende tanto a resposta
   "fator único" quanto "um por modalidade".
3. Uma consulta por modalidade busca as faixas vigentes
   com `cep_ini <= cep <= cep_fim` e `peso_ini < peso <= peso_fim`; na
   sobreposição vence a de maior `prioridade`. Índice em
   `(modalidade_id, cep_ini, cep_fim)`.
4. Retorna cada cotação com `faixa_versao_id` e o peso usado, que a simulação
   exibe e o checkout grava no pedido (rastreabilidade do valor cobrado).

As faixas vigentes de cada modalidade ficam em cache em memória, invalidado
a cada escrita e na virada de `vigente_desde` da próxima versão agendada.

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

Duas faixas se sobrepõem quando os intervalos de CEP e os de peso se cruzam.
Só entram as faixas vigentes na data da consulta: uma versão com
`vigente_desde` futuro não substitui nenhuma faixa antes dessa data.

A verificação é feita na leitura, sobre as faixas já em cache, e não é
gravada: o resultado muda sozinho quando uma faixa é
alterada, excluída ou quando uma versão agendada entra em vigor. Ao salvar
uma faixa, a resposta traz as faixas com que ela se sobrepõe e quais delas
ficam sem efeito, para o aviso nomeá-las (critérios 1.4 e 1.7). Como não há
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
   recebeu alguma escrita depois da prévia, o reajuste é recusado e o lojista
   precisa gerar uma prévia nova; assim o que é gravado é sempre o que ele
   viu. Caso contrário, o serviço grava um `lote_reajuste` e uma versão nova
   por faixa, todas com o mesmo `lote_id` e `vigente_desde`, numa única
   transação: ou todas as faixas mudam, ou nenhuma.

Os cálculos usam apenas inteiros. O percentual é guardado em centésimos de
ponto percentual (10% = 1000) e o resultado é arredondado para o centavo
mais próximo (meio centavo arredonda para cima). Um reajuste não cria nem
exclui faixas.

### Histórico

Consulta direta sobre `faixa_versao` (diff entre versão e sua anterior na mesma
`faixa_chave`) e `lote_reajuste`, com filtros por modalidade, faixa de CEP e
período. Um reajuste em lote aparece como uma única entrada (autor, data,
modalidade, regra e número de faixas), que se expande nas versões com o mesmo
`lote_id`. Não existe tabela de log separada.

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

## Preocupações transversais

**Segurança.** Toda escrita exige usuário autenticado do painel e grava
`autor_id`; o modelo comporta perfis e aprovação depois sem migração.
O reajuste em lote valida no servidor a regra e a seleção (a modalidade e as
faixas precisam existir), e não confia na prévia enviada pelo navegador: os
valores novos são recalculados em `aplicar`. O endpoint público de cálculo
tem *rate limit* para evitar raspagem da tabela de preços.

**Privacidade.** O CEP do cliente, combinado ao pedido, é dado pessoal (LGPD).
Logs e métricas guardam apenas os 5 primeiros dígitos; o CEP completo fica só
no pedido. O histórico guarda o identificador do usuário do painel; a política de retenção fica pendente.

**Observabilidade.**
- Métricas: latência do cálculo (p50/p95) por modalidade; taxa de "Não
  entregamos nessa região" por prefixo de CEP (aponta buracos na tabela);
  faixas alteradas por reajuste em lote e reajustes recusados por escrita
  concorrente.
- Logs estruturados com `trace_id` por cálculo, listando as
  `faixa_versao_id` escolhidas e o peso considerado.
- Alertas: salto de "Não entregamos" logo após uma alteração de faixas ou na virada de uma vigência agendada; variação do frete médio
  cobrado acima de um limiar logo após um reajuste em lote entrar em vigor.
