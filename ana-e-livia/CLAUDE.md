# CLAUDE.md

Orientações para o Claude Code trabalhar neste repositório.

## Sobre o repositório

Repositório do módulo **Especificar e Construir com IA**. Cada aluno trabalha
no próprio branch (`aluno/nome-sobrenome`) e na própria pasta. A `main` só tem
as instruções e exige aprovação do professor (ver [.github/CODEOWNERS](../.github/CODEOWNERS)).

- Branch deste trabalho: `aluno/ana-e-livia`.
- Pasta deste trabalho: [ana-e-livia/](./). Mexa apenas nela.
- Nunca faça commit, nem push.
- Não envie segredos, `.env`, `node_modules` ou ambientes virtuais (ver [.gitignore](../.gitignore)).
- Commits seguem Conventional Commits em português, por exemplo
  `feat: ...`, `docs: ...`, `refactor: ...`, `chore: ...`.

## O projeto: Calculadora de Frete por Faixa de CEP e Peso

A loja hoje cobra um frete fixo único, e valores diferentes são calculados à
mão em planilha. O projeto substitui isso por um frete calculado pela **faixa
de CEP de destino** e pela **faixa de peso** do pedido, com valor e prazo por
modalidade (por exemplo, Econômico e Expresso).

Os usuários são o lojista e a equipe de operações. Eles cadastram as faixas
pelo formulário do painel, podem agendar a vigência das alterações, aplicar
reajustes em lote, simular o frete e consultar o histórico.

O projeto tem especificação, protótipo e o **núcleo do back-end em Python**
(regras, cálculo e armazenamento em JSON), com testes. Ainda não há API HTTP,
banco de dados nem ligação entre o protótipo e esse código.

```
ana-e-livia/projeto-final/docs/
├── constitution.md    constituição: cinco princípios do projeto
├── prd.md             requisitos: histórias, critérios de aceite, decisões
├── spec.md            especificação: por quê, jornadas, critérios de sucesso, fora do escopo
├── plano.md           plano técnico: Python 3 + JSON + pytest, duas variações
├── tarefas.md         tarefas pequenas da variação A (T01 a T37), com teste e commit
├── design.md          design técnico: modelo de dados e serviços
├── revisao.md         revisão: o que rejeitamos e corrigimos do agente, e a evidência dos testes
└── prototipo/         protótipo navegável do painel (HTML/CSS/JS puro)
    ├── index.html     casca do painel (barra lateral + área principal)
    ├── script.js      estado, regras e telas do protótipo
    ├── styles.css     estilos e tokens de design
    └── pranchetas.html  alternativas de sobreposição lado a lado (iframes)
```

A [constitution.md](projeto-final/docs/constitution.md) vale acima
dos outros documentos técnicos. São cinco princípios:
1. toda mudança de preço é rastreável e conferida antes de valer;
2. cada regra existe em um só lugar;
3. exatidão acima de conveniência;
4. simples de operar;
5. do PRD ao código, com o teste primeiro.

Ela só muda com o acordo das duas autoras. Se uma mudança pedida contrariar a
constituição, avise as autoras antes de fazê-la.

O [prd.md](projeto-final/docs/prd.md) é a fonte de verdade dos
requisitos. A [spec.md](projeto-final/docs/spec.md) organiza esses
requisitos por jornada do usuário, sem decisões técnicas. Ela repete os
critérios do PRD, e cada critério dela indica de qual critério do PRD veio. O
[design.md](projeto-final/docs/design.md) descreve como
implementá-los. Ao mudar uma regra, atualize juntos o PRD, a spec, o design e o
protótipo. Se um critério mudar ou entrar no PRD, mude também o critério
correspondente na spec.

O [plano.md](projeto-final/docs/plano.md) é o plano técnico de
implementação, feito a partir da spec. A direção é Python 3 só com a biblioteca
padrão, armazenamento em um arquivo JSON e testes com pytest, um teste por
critério da spec (CS-x.y). Ele traz duas variações, e as autoras escolheram
a **A, versões imutáveis**, que segue o design.md. Nesta rodada entram só as
etapas 1 a 8, sem API HTTP. As outras "Decisões a confirmar" do plano ainda
dependem delas.

O [tarefas.md](projeto-final/docs/tarefas.md) divide a variação A
em tarefas T01 a T37, em ordem. Cada tarefa traz os arquivos, o teste que deve
falhar antes, como verificar e a mensagem de commit. **As 37 tarefas já foram
implementadas**, em TDD.

Uma funcionalidade nova ou uma mudança de regra segue o caminho do princípio 5
da constituição:
1. PRD;
2. spec;
3. design;
4. tarefas novas no `tarefas.md`;
5. implementação de uma tarefa por vez, escrevendo primeiro o teste que falha.

Se um critério da spec mudar, confira se o plano, as tarefas e os testes
continuam batendo.

## Regras de negócio essenciais

- Cada linha da tabela de uma modalidade combina faixa de CEP, faixa de peso,
  valor em reais e prazo em dias úteis.
- Faixas de peso são "acima de X até Y, inclusive": 1 kg cai na faixa 0–1 kg.
- Peso considerado = `max(peso real somado, peso cubado)`.
- **Sobreposição:** vale a faixa **cadastrada por último**. Editar valor, prazo
  ou vigência, sozinha ou por reajuste em lote, não muda qual faixa vale
  (critério 4.8). Substituir uma faixa por outra igual conta como cadastro novo.
- **Faixa igual** (mesmo CEP e mesmo peso na mesma modalidade) substitui a
  antiga, depois de um aviso com confirmação. Com data futura, a antiga vale
  até a data.
- A tabela indica a sobreposição na própria linha (alternativa A, escolhida),
  com as etiquetas "Vale no trecho em comum", "Substituída em parte" e
  "Substituída (sem efeito)". O painel de revisão (alternativa B) está fora do
  escopo.
- Fora do escopo: frete grátis, adicional por produto, integração com
  transportadoras por API (antiga História 5, por isso a numeração pula do 4
  para o 6) e importação por planilha.

## Como os serviços funcionam (design técnico)

Todos os serviços se apoiam em um único modelo de dados de **versões
imutáveis**, detalhado em [design.md](projeto-final/docs/design.md).

### Modelo de dados

Tudo fica num arquivo JSON (`dados/frete.json`, fora do git), com as listas
`modalidades`, `versoes` e `lotes`.

- Modalidade: `id`, `nome`, `fator_cubagem`, `ativa`.
- Versão: cada criação, alteração, substituição ou exclusão acrescenta uma
  versão nova. Nada é editado no lugar. Campos principais:
  - `faixa_chave`: identifica a faixa entre as versões.
  - CEP como inteiro de 8 dígitos, peso em **gramas** e valor em **centavos**.
    Só inteiros, sem ponto flutuante.
  - `vigente_desde`: início da vigência (agora, se não informado).
  - `seq`: ordem global de escrita e identificador da versão. Decide qual
    versão de uma mesma faixa vale.
  - `prioridade`: o `seq` do cadastro da faixa. Decide entre faixas diferentes
    que se sobrepõem. É copiada da versão anterior em edições e reajustes.
  - `excluida`, `operacao` (CRIACAO, ALTERACAO, SUBSTITUICAO, EXCLUSAO),
    `autor_id` e `lote_id`.
- Lote: um registro por reajuste em lote, com a regra, o filtro, a vigência e
  o número de faixas alteradas.

Toda escrita é uma transação: pega um lock exclusivo em `dados/frete.lock`
(`fcntl.flock` no Linux e no macOS, `msvcrt.locking` no Windows, os dois só
em `_lock_exclusivo`, no `repositorio.py`), relê o arquivo, aplica a operação e grava de forma atômica
(arquivo `.tmp`, `fsync` e `os.replace`). Se a operação falha, nada é gravado.

**Faixa vigente na data D:** para cada `faixa_chave`, a versão de maior `seq`
com `vigente_desde <= D`, descartada se estiver `excluida`. Essa regra resolve
agendamento, simulação em data futura e histórico sem jobs agendados.

### Serviço de cálculo

`calcular(repo, cep, peso_real_g, dimensoes_cm, data)`, em
`frete/calculo.py`. O peso e as dimensões chegam já somados para o pedido, e a
data é obrigatória (`relogio.agora()` para "agora"). A simulação,
`simular(...)`, recebe os mesmos parâmetros, chama `calcular` e só acrescenta o
texto da faixa e a origem do peso (real ou cubado). Assim, a simulação nunca
diverge do valor cobrado.

1. Valida e normaliza o formato do CEP (8 dígitos, com ou sem hífen). Não há
   base de CEPs: um CEP com formato válido que nenhuma faixa cobre recebe
   "Não entregamos nessa região" (decisão 3 do plano).
2. Calcula o peso considerado por modalidade, usando o `fator_cubagem` dela.
3. Busca as faixas vigentes que contêm o CEP e o peso. Na sobreposição, vence
   a de maior `prioridade`.
4. Devolve, por modalidade, valor, prazo, a versão usada (`seq`) e o peso
   usado. Uma modalidade sem faixa não aparece. Se nenhuma aparecer, a
   mensagem é "Não entregamos nessa região".

A busca é uma varredura em memória sobre o arquivo carregado. Ainda não há
cache: se a medição pedir, o plano prevê reler o arquivo só quando a data de
modificação dele mudar. Meta: p95 abaixo de 200 ms, ainda não medida.

### Cadastro de faixa (duas etapas)

1. `cadastrar` verifica se já existe uma faixa igual e, se existir, não grava
   nada: devolve essa faixa para o aviso.
2. Com a confirmação, que traz o `seq` da faixa encontrada, grava a
   substituição como uma versão nova da mesma `faixa_chave`. A confirmação é
   recusada (`Conflito`) se a faixa mudou nesse intervalo.

O lock do arquivo serializa todas as escritas, e a verificação de faixa igual é
refeita dentro dele.

### Indicação de sobreposição

É calculada na leitura, sobre as faixas carregadas do arquivo, e não é gravada. Uma faixa
fica "sem efeito" quando faixas de maior prioridade cobrem, juntas, todo o
intervalo dela. Para verificar, o intervalo é dividido em células pelos limites
dessas faixas. Ao salvar, a resposta lista as faixas sobrepostas para o aviso
poder nomeá-las.

### Reajuste em lote (duas etapas)

Atua sobre uma modalidade, com um tipo de regra por vez: percentual, valor em
reais ou dias úteis.

1. `previsualizar` calcula sem gravar, a partir da versão vigente em
   `vigente_desde`. Bloqueia o reajuste se algum valor ou prazo ficar negativo
   e devolve o maior `seq` da modalidade.
2. `aplicar` recalcula no servidor e recusa o reajuste se a modalidade mudou
   depois da prévia. Grava o lote e uma versão por faixa numa única gravação
   atômica do arquivo.

O percentual é guardado em centésimos de ponto percentual (10% = 1000). O
resultado é arredondado para o centavo, e meio centavo arredonda para cima.

### Histórico

É uma consulta direta sobre as versões (diferença em relação à versão
anterior) e os lotes. Não existe log separado. Um reajuste em
lote aparece como uma única entrada, que se expande nas faixas alteradas.

### Preocupações transversais

- Toda escrita grava `autor_id`. A autenticação fica com a futura API, que
  passa o `autor_id` às funções.
- Quando houver endpoint público de cálculo, ele terá rate limit.
- LGPD: logs e métricas guardam só os 5 primeiros dígitos do CEP.

## Código e testes

O núcleo do back-end segue a variação A do plano: Python 3 só com a biblioteca
padrão, testes com pytest. A única exceção é o `tzdata` no Windows, que não tem
a base de fusos de que o `zoneinfo` precisa.

```
ana-e-livia/projeto-final/
├── pyproject.toml     só a configuração do pytest, sem dependências
├── frete/             código: um módulo por assunto do plano
│                      (unidades, modelo, repositorio, vigencia, sobreposicao,
│                      calculo, cadastro, reajuste, historico, relogio)
└── tests/
    ├── conftest.py    fixtures: repo em pasta temporária, relógio fixo, modalidades
    ├── ajudantes.py   exemplos da spec e atalhos (formulario, cadastra, versao)
    └── test_*.py      testes; test_decisoes.py guarda os casos de borda decididos
```

Para rodar os testes, a partir de `ana-e-livia/projeto-final/`:

```bash
python3 -m venv .venv                     # só na primeira vez
.venv/bin/python -m pip install pytest    # só na primeira vez
.venv/bin/python -m pytest -q
```

No Windows, o ambiente fica em `.venv\Scripts\`, e o `tzdata` também precisa
ser instalado:

```bash
python -m venv .venv                                  # só na primeira vez
.venv\Scripts\python -m pip install pytest tzdata     # só na primeira vez
.venv\Scripts\python -m pytest -q
```

O `.venv/` é ignorado pelo git. Também é possível ativar o ambiente com
`source .venv/bin/activate` e rodar `python3 -m pytest -q`.

Regras do código:

- Só inteiros nos números: CEP com 8 dígitos, peso em gramas, valor em
  centavos. `grep -rn "float" frete/` não deve encontrar nada.
- Nenhum módulo chama `datetime.now()` fora de `frete/relogio.py`: as funções
  recebem um relógio, e os testes usam `RelogioFixo` em 2026-12-10 09:00.
- Todo teste de um critério da spec se chama `test_cs_x_y_...`. O
  `test_rastreabilidade.py` falha se algum CS-x.y da spec ficar sem teste.
- O código segue o design.md, que já descreve o arquivo JSON. Ainda faltam o
  cache e a medição da meta de latência.

## Protótipo

É HTML, CSS e JS puro, sem build e sem dependências. Para usar, abra
`ana-e-livia/projeto-final/docs/prototipo/index.html` no navegador ou sirva a
pasta:

```bash
cd ana-e-livia/projeto-final/docs/prototipo && python3 -m http.server 8000
```

- Todo o estado fica em memória em `script.js`, no objeto `S`. Recarregar a
  página volta aos dados de exemplo (`ECO`, `EXP`, `HIST`). A data "de hoje" é
  fixa: `TODAY = '2026-12-10'`.
- As telas são renderizadas por `viewTabela`, `viewSim`, `viewHist`,
  `viewForm`, `viewBulk` e `viewPanel`. Os cliques são despachados pelo
  atributo `data-action` para o objeto `actions`.
- Parâmetros de URL, usados pelas pranchetas:
  - `sobreposicao=inline|painel`
  - `cenario=sobreposicao`
  - `painel=aberto`
  - `aba=tabela|simular|historico`
- Diferenças em relação ao design, aceitáveis no protótipo: o peso é em kg com
  ponto flutuante; `r.ts` faz o papel da `prioridade`; o fator de cubagem é
  fixo em 6000 (`c × l × a / 6000`), pois essa definição ainda está em aberto
  no PRD.
- Ao mudar uma regra, mantenha o protótipo de acordo com os critérios de
  aceite e atualize a tabela "Onde ver no protótipo" do PRD.

## Perguntas em aberto

Estão listadas no final do [prd.md](projeto-final/docs/prd.md).
Entre elas: o fator de cubagem, as permissões e a aprovação de alterações, o
cancelamento de agendamentos, como desfazer um reajuste em lote e a retenção
do histórico. Não decida nenhuma delas sem confirmar com as autoras.
