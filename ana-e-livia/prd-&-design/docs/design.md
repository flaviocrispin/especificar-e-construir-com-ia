# Design: Calculadora de Frete por Faixa de CEP e Peso

Requisitos e critérios de aceite: ver [prd.md](prd.md).

## Contexto e escopo

O frete hoje é um valor fixo configurado na loja, sem modelo de dados próprio.
Este documento descreve como armazenar as tabelas de frete com vigência e
histórico, como calcular o frete a partir delas e das APIs de transportadoras,
e como a importação e a simulação usam esse mesmo núcleo.

Escopo: modelo de dados, serviço de cálculo, importação, adaptadores de API e
trilha de auditoria. A tela em que o cliente final vê o frete fica fora; ela
consome o serviço de cálculo descrito aqui.

## Objetivos

- Um único motor de cálculo, usado pelo checkout e pela simulação, para que a
  simulação nunca divirja do que o cliente paga.
- Responder "qual era / qual será o frete na data D" sem jobs agendados e sem
  reprocessar dados.
- Histórico obtido como consequência do modelo, não como um log paralelo que
  pode ficar fora de sincronia.
- Cálculo com p95 abaixo de 200 ms para modalidades de tabela; uma
  transportadora lenta não pode atrasar as demais além do seu timeout.

## Não objetivos

- Fluxo de aprovação de alterações e perfis de permissão finos (pendentes de
  decisão; o design só exige que toda escrita tenha um autor identificado).
- Cotação de frete com múltiplos volumes ou otimização de embalagem.
- Conciliação entre o frete cobrado e a fatura da transportadora.

## Design

### Modelo de dados: versões imutáveis

Uma faixa não é editada no lugar. Cada criação, alteração ou exclusão insere
uma **versão** nova:

```
modalidade(id, nome, tipo: TABELA|API, fator_cubagem, config_api, ativa)

faixa_versao(
  id, modalidade_id, faixa_chave,          -- chave estável da faixa
  cep_ini INT, cep_fim INT,                -- CEP normalizado para 8 dígitos
  peso_ini_g INT, peso_fim_g INT,          -- gramas, evita erro de ponto flutuante
  valor_centavos INT, prazo_dias_uteis INT,
  vigente_desde TIMESTAMP,                 -- "agora" se não informado
  registrado_em TIMESTAMP, seq BIGINT,     -- ordem global de escrita
  excluida BOOL,                           -- versão de exclusão
  autor_id, importacao_id NULL
)

importacao(id, autor_id, arquivo_nome, arquivo_hash, vigente_desde,
           linhas_ok, linhas_rejeitadas, relatorio_erros JSON, criada_em)
```

A `faixa_chave` identifica a faixa entre versões: no formulário é gerada na
criação; na importação é derivada de `(modalidade, cep_ini, cep_fim,
peso_ini, peso_fim)`, o que implementa a regra de "atualiza se já existe".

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
   "fator único" quanto "um por transportadora".
3. Modalidades de tabela: uma consulta por modalidade busca as faixas vigentes
   com `cep_ini <= cep <= cep_fim` e `peso_ini < peso <= peso_fim`; na
   sobreposição vence a de maior `seq`. Índice em
   `(modalidade_id, cep_ini, cep_fim)`.
4. Modalidades de API: chamadas em paralelo com timeout configurável por
   modalidade e *circuit breaker*; falha ou timeout remove a modalidade do
   resultado e emite evento de falha.
5. Retorna cada cotação com `faixa_versao_id` e o peso usado, que a simulação
   exibe e o checkout grava no pedido (rastreabilidade do valor cobrado).

As faixas vigentes de cada modalidade ficam em cache em memória, invalidado
a cada escrita e na virada de `vigente_desde` da próxima versão agendada.

### Importação

Processamento em duas fases: (1) valida cabeçalho contra o modelo — se falhar,
recusa o arquivo inteiro; (2) valida linha a linha, acumulando erros com
número da linha e motivo. As linhas válidas são gravadas como versões numa
única transação, todas com o `vigente_desde` da importação e o mesmo
`importacao_id`. Se não houver nenhuma linha válida, nada é gravado. Arquivos
grandes rodam em job assíncrono; o lojista acompanha o status e recebe o
relatório ao final.

### Histórico

Consulta direta sobre `faixa_versao` (diff entre versão e sua anterior na mesma
`faixa_chave`) e `importacao`, com filtros por modalidade, faixa de CEP e
período. Não existe tabela de log separada.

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
  vigência; reconstrução cara a cada importação; perde a ligação direta com a
  faixa cadastrada, que a simulação e o histórico precisam mostrar.

**C. Plataforma terceirizada de cotação de frete.** Delegar tabelas e APIs a um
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
Upload: limite de tamanho e de linhas, aceitar só CSV/XLSX pelo conteúdo e não
pela extensão, e prefixar células iniciadas por `=`, `+`, `-`, `@` ao exportar
relatórios (injeção de fórmula). Credenciais das transportadoras ficam no
cofre de segredos, nunca em `config_api` em texto claro. O endpoint público de
cálculo tem *rate limit* para evitar raspagem da tabela de preços e abuso das
cotas pagas das APIs.

**Privacidade.** O CEP do cliente, combinado ao pedido, é dado pessoal (LGPD).
Logs e métricas guardam apenas os 5 primeiros dígitos; o CEP completo fica só
no pedido. Para as transportadoras enviamos apenas o necessário à cotação
(CEPs, peso, dimensões), sem nome ou documento do cliente. O histórico guarda o
identificador do usuário do painel; a política de retenção fica pendente.

**Observabilidade.**
- Métricas: latência do cálculo (p50/p95) por modalidade; taxa de "Não
  entregamos nessa região" por prefixo de CEP (aponta buracos na tabela);
  taxa de erro e timeout por transportadora; estado do *circuit breaker*;
  linhas aceitas/rejeitadas por importação.
- Logs estruturados com `trace_id` por cálculo, listando as
  `faixa_versao_id` escolhidas e o peso considerado.
- Alertas: falha de transportadora acima de um limiar em 5 minutos (para a
  equipe de operações); salto de "Não entregamos" logo após uma importação ou
  na virada de uma vigência agendada.
