# Plano técnico: Calculadora de frete por faixa de CEP e peso

Base: [spec.md](spec.md) (comportamento) e [design.md](design.md) (modelo de
versões). Os critérios citados como CS-x.y são os da spec.

## Direção técnica

- **Python 3.10 ou mais recente**, só com a biblioteca padrão. O código usa
  `X | None` nas anotações, que exige o 3.10.
- **Armazenamento em um arquivo JSON**, sem banco de dados.
- **Nenhuma dependência nova** em tempo de execução, com uma exceção: o
  `tzdata`, só no Windows, porque lá o `zoneinfo` não encontra a base de
  fusos (decisão 6). O pytest é a outra dependência, e só para os testes.
- **Testes com pytest**, com um teste para cada critério da spec.

O plano traz duas variações para o modelo de dados guardado no JSON. **As
autoras escolheram a variação A, versões imutáveis**, que é a implementada
(ver [Decisões registradas](#decisões-registradas)). A variação B fica como
registro da alternativa considerada. A parte comum vem primeiro, depois as
duas variações, a comparação e a ordem de entrega.

## Parte comum às duas variações

### Estrutura de pastas

```
ana-e-livia/projeto-final/
├── pyproject.toml        só a configuração do pytest; sem dependências
├── frete/
│   ├── unidades.py       CEP, peso, dinheiro e prazo: leitura e validação
│   ├── modelo.py         dataclasses do domínio
│   ├── repositorio.py    leitura e gravação do arquivo JSON
│   ├── vigencia.py       o que vale na data D
│   ├── sobreposicao.py   etiquetas e faixas sem efeito
│   ├── calculo.py        calcular() usado pelo checkout e pela simulação
│   ├── cadastro.py       cadastrar, editar, substituir (duas etapas)
│   ├── reajuste.py       previsualizar e aplicar
│   ├── historico.py      consulta e filtros
│   └── relogio.py        "agora" injetável, para os testes
├── dados/
│   └── frete.json        tabelas de frete (fora do git)
└── tests/
    ├── conftest.py       repositório em pasta temporária, relógio fixo
    └── test_*.py         um arquivo por jornada da spec
```

### Unidades: só inteiros

Como no design, nada de ponto flutuante:

- **CEP:** inteiro de 8 dígitos. Aceita `01000-000` e `01000000`.
- **Peso:** em gramas. `1`, `1,0` e `1.000` kg viram 1000. Uma faixa é
  `peso_ini_g < peso <= peso_fim_g` (CS-5.3).
- **Valor:** em centavos. `R$ 15,90` vira 1590.
- **Percentual:** em centésimos de ponto (10% = 1000). O novo valor é
  `(valor × (10000 + p) + 5000) // 10000`: meio centavo arredonda para cima
  (CS-2.1).
- **Datas:** `datetime` com fuso `America/Sao_Paulo` (`zoneinfo`). Uma data
  de início informada vale a partir das 00:00 desse dia. Sem data, vale a
  partir de "agora".

O texto digitado é convertido com `str`, `int` e `re`, sem `float` em nenhum
ponto do caminho.

### Persistência em JSON

- **Leitura:** o arquivo inteiro é carregado em memória. O volume esperado,
  alguns milhares de faixas, cabe com folga.
- **Gravação atômica:** grava em `frete.json.tmp`, faz `fsync` e troca com
  `os.replace`. Se o processo cair no meio, o arquivo antigo fica intacto.
- **Uma escrita por vez:** um lock exclusivo no arquivo `frete.lock`
  substitui o `SELECT ... FOR UPDATE` do design. Isso serializa as escritas
  de todos os processos da mesma máquina. Cada escrita relê o arquivo depois
  de pegar o lock, aplica a operação e grava. O lock usa `fcntl.flock` no
  Linux e no macOS e `msvcrt.locking` no Windows, os dois da biblioteca padrão
  (decisão 4).
- **Versão do esquema:** o JSON tem `"versao_esquema": 1`, para permitir
  migrações depois.
- **Cache:** ainda não existe; o cálculo relê o arquivo a cada chamada. Se a
  medição da meta de 200 ms pedir, a melhoria prevista é manter a cópia em
  memória e reler o arquivo só quando o `mtime` mudar. Na virada de uma
  vigência agendada, a cópia continuaria válida, porque a data entra na
  consulta.

### Cálculo (J5) e simulação (J4)

`calcular(cep, itens | peso e dimensões, data=agora)` é a única função de
cálculo. A simulação chama exatamente a mesma, o que garante o CS-4.3.

1. Valida o formato do CEP: 8 dígitos, com ou sem hífen. Se falhar, a
   mensagem pede um CEP válido (CS-5.7). Não se verifica se o CEP existe
   (decisão 3).
2. Peso considerado por modalidade: `max(peso real, peso cubado)` (CS-5.2),
   com o `fator_cubagem` da modalidade.
3. Para cada modalidade, pega as faixas que valem na data e contêm o CEP e o
   peso. Na sobreposição, vence a de maior `prioridade` (CS-5.4).
4. Devolve, por modalidade, valor, prazo, faixa usada e peso considerado. Se
   nenhuma modalidade aparecer: "Não entregamos nessa região" (CS-5.6).

Uma varredura linear das faixas da modalidade basta para o volume esperado e
fica bem abaixo da meta de 200 ms. Índice só se uma medição mostrar
necessidade.

### Sobreposição (CS-1.4 a 1.7, 1.11)

Calculada na leitura, sobre as faixas que valem na data, nunca gravada:

- Duas faixas se cruzam quando os intervalos de CEP **e** os de peso se
  cruzam.
- **"Vale no trecho em comum":** cruza com outra e tem a maior `prioridade`
  entre elas.
- **"Substituída em parte":** alguma faixa de maior `prioridade` cruza com ela,
  mas não a cobre por inteiro.
- **"Substituída (sem efeito)":** as faixas de maior `prioridade` cobrem,
  juntas, todo o seu retângulo de CEP × peso. A verificação divide o retângulo
  em células pelos limites dessas faixas e confere se cada célula está coberta.
  Os limites de CEP viram intervalos semiabertos `[ini, fim + 1)`, e os de peso
  já são `(ini, fim]`.

Ao salvar, `cadastrar` devolve, junto da faixa gravada, as faixas com que ela
se cruza e quais ficam sem efeito, calculadas na data de início da nova. É
isso que o aviso usa para nomeá-las.

### Cadastro em duas etapas (CS-1.8 a 1.10)

- `cadastrar(dados)`: se existir uma faixa igual (mesmo CEP e peso já
  normalizados, na mesma modalidade, sem estar excluída), não grava nada e
  devolve `FaixaIgual(id, valor, prazo)`.
- `cadastrar(dados, confirma_substituicao=id)`: dentro do lock, confere se a
  faixa igual ainda é a mesma. Se mudou, devolve `Conflito`, e o aviso aparece
  de novo.

### Reajuste em lote em duas etapas (CS-2.1 a 2.7, 3.4)

- `previsualizar(modalidade, ids, regra, vigente_desde)`: calcula sem gravar,
  a partir do que vale na data de início. Lista as faixas que ficariam
  negativas (CS-2.6) e devolve um marcador de versão da modalidade.
- `aplicar(..., marcador)`: dentro do lock, recusa se a modalidade mudou
  depois da prévia. Recalcula e grava tudo numa única troca de arquivo: ou
  todas as faixas mudam, ou nenhuma.

### Fora do plano, e por quê

- **Telas:** o protótipo continua como está. Ligar o protótipo ao back-end é
  um passo posterior (decisão 2).
- **Autenticação:** as funções recebem `autor_id`. Quem é o usuário e o que ele
  pode fazer dependem de uma pergunta em aberto do PRD.
- **Rate limit e logs com CEP truncado:** só fazem sentido quando houver um
  endpoint público.
- **Pendências do PRD:** o plano não decide nenhuma delas.
  - **Fator de cubagem:** fica na modalidade, e os testes passam o fator
    explicitamente. O valor 6000 do protótipo é só um exemplo.
  - **Cancelar agendamento e desfazer reajuste:** não há funções para isso.
  - **Retenção do histórico:** nada é apagado.

## Variação A: versões imutáveis (segue o design.md)

O arquivo guarda **uma lista de versões**, nunca editadas. Toda operação
acrescenta versões, como em `faixa_versao` no [design.md](design.md).

```json
{
  "versao_esquema": 1,
  "proximo_seq": 3,
  "modalidades": [
    {"id": "ECO", "nome": "Econômico", "fator_cubagem": 6000, "ativa": true}
  ],
  "versoes": [
    {"seq": 1, "faixa_chave": "f1", "modalidade": "ECO",
     "cep_ini": 1000000, "cep_fim": 9999999, "peso_ini_g": 0, "peso_fim_g": 1000,
     "valor_centavos": 1590, "prazo_dias": 3,
     "vigente_desde": "2026-12-10T09:00:00-03:00",
     "registrado_em": "2026-12-10T09:00:00-03:00",
     "prioridade": 1, "excluida": false, "operacao": "CRIACAO",
     "autor_id": "u1", "lote_id": null},
    {"seq": 2, "faixa_chave": "f1", "...": "...",
     "valor_centavos": 1800, "vigente_desde": "2027-01-01T00:00:00-03:00",
     "prioridade": 1, "operacao": "ALTERACAO"}
  ],
  "lotes": []
}
```

**Regras:**

- **O que vale na data D:** para cada `faixa_chave`, a versão de maior `seq`
  com `vigente_desde <= D`, descartada se `excluida`. Uma só função resolve
  agendamento (CS-3.1), simulação em data futura (CS-4.2) e substituição
  agendada (CS-1.10).
- **Prioridade:** na criação e na substituição, recebe o `seq` da versão. Em
  edição e reajuste, é copiada da versão anterior. Isso garante CS-2.7, 3.5 e
  1.11 sem código extra.
- **Histórico:** as versões em ordem de `seq`, cada uma comparada com a
  anterior da mesma `faixa_chave`. Um lote aparece como uma entrada e se abre
  nas versões com o mesmo `lote_id` (CS-6.2).
- **Marcador de versão do reajuste:** o maior `seq` da modalidade.

**Prós**

- É o modelo já aprovado no design.md: o plano só troca o banco pelo arquivo,
  e o design muda pouco.
- Vigência, simulação em qualquer data e histórico saem da mesma função. Não
  há um segundo lugar que possa divergir.
- O histórico é completo e confiável por construção: não existe "esquecer de
  registrar".
- Os testes de vigência e de sobreposição ficam simples: monta-se uma lista
  de versões e consulta-se uma data.

**Contras**

- O arquivo só cresce. Cada reajuste em lote acrescenta uma versão por faixa.
  Com milhares de faixas e reajustes frequentes, o JSON pode chegar a alguns
  MB, ainda dentro do razoável. Se passar disso, dá para arquivar as versões
  antigas, o que depende da pergunta em aberto sobre retenção.
- Toda leitura reconstrói o estado a partir das versões. Para o volume
  esperado, isso custa milissegundos.
- O JSON é difícil de ler e corrigir à mão: para saber o valor atual de uma
  faixa, é preciso achar a última versão dela.
- `seq` e `prioridade` são conceitos a mais para quem mantém o código.

## Variação B: estado atual + agendamentos + log de eventos

O arquivo guarda **as faixas como estão hoje**, cada uma com uma lista de
alterações agendadas, e um log de eventos à parte para o histórico.

```json
{
  "versao_esquema": 1,
  "proximo_id": 2,
  "modalidades": [
    {"id": "ECO", "nome": "Econômico", "fator_cubagem": 6000, "ativa": true}
  ],
  "faixas": [
    {"id": 1, "modalidade": "ECO",
     "cep_ini": 1000000, "cep_fim": 9999999, "peso_ini_g": 0, "peso_fim_g": 1000,
     "valor_centavos": 1590, "prazo_dias": 3,
     "vigente_desde": "2026-12-10T09:00:00-03:00",
     "prioridade": 1, "substituida_em": null,
     "agendamentos": [
       {"vigente_desde": "2027-01-01T00:00:00-03:00",
        "valor_centavos": 1800, "prazo_dias": 3, "lote_id": null}
     ]}
  ],
  "eventos": [
    {"quando": "2026-12-10T09:00:00-03:00", "autor_id": "u1", "modalidade": "ECO",
     "operacao": "CRIACAO", "faixa_id": 1, "antes": null,
     "depois": {"valor_centavos": 1590, "prazo_dias": 3},
     "vigente_desde": "2026-12-10T09:00:00-03:00", "lote_id": null}
  ],
  "lotes": []
}
```

**Regras:**

- **O que vale na data D:** a faixa com os agendamentos de
  `vigente_desde <= D` aplicados em ordem, calculado em memória, sem job.
  Uma faixa com `substituida_em <= D` não vale. A mesma função serve ao
  cálculo e à simulação, o que garante o CS-4.3.
- **Agendamentos vencidos:** são incorporados ao estado atual em qualquer
  escrita, para a lista não crescer.
- **Substituição agendada (CS-1.10):** cria a faixa nova com `vigente_desde`
  futuro e marca `substituida_em` na antiga. A substituição imediata remove a
  antiga.
- **Histórico:** lê a lista `eventos`. Cada operação acrescenta o evento na
  mesma gravação atômica do estado, então os dois nunca ficam meio gravados.

**Prós**

- O JSON é legível: o valor atual de cada faixa está na própria faixa, e
  corrigir um dado à mão é simples.
- As leituras de hoje são diretas, sem reconstruir o estado.
- O arquivo cresce mais devagar: os agendamentos vencidos são incorporados, e
  o log de eventos guarda só o que mudou.
- É um modelo mais familiar, com menos conceitos (sem `seq` nem
  `faixa_chave`).

**Contras**

- Estado e histórico são duas estruturas. A gravação atômica evita que fiquem
  meio gravados, mas uma operação que esqueça de registrar o evento quebra o
  histórico sem que nada falhe. Cada operação precisa de um teste que confira
  o evento.
- Agendamento sobre agendamento vira caso especial: um reajuste agendado sobre
  um valor já agendado precisa partir do valor que estará valendo na data. A
  ordem de aplicação dos agendamentos precisa de regra e de testes próprios.
- A substituição agendada precisa de um campo só para ela (`substituida_em`),
  e uma faixa agendada para substituir outra precisa existir antes da data sem
  aparecer no cálculo.
- "Como estava a tabela na data passada X?" não sai do estado. Só sai
  reaplicando o log ao contrário, e o histórico fica limitado ao que o evento
  guardou.
- Diverge do design.md, que rejeitou um modelo parecido (alternativa A dele).
  O design precisaria ser reescrito, não só ajustado.

## Comparação

| Aspecto | A · Versões imutáveis | B · Estado + eventos |
| --- | --- | --- |
| Aderência ao design.md | Total, só troca banco por arquivo | Exige reescrever o design |
| Vigência e simulação futura | Uma regra geral | Aplicar agendamentos em ordem, com casos especiais |
| Histórico confiável | Por construção | Depende de cada operação registrar o evento |
| Leitura e correção do JSON à mão | Difícil | Fácil |
| Crescimento do arquivo | Maior: uma versão por alteração | Menor |
| Custo de leitura | Reconstrói o estado (ms) | Direto |
| Complexidade do código | Concentrada em `vigencia.py` | Espalhada pelas operações |

**Escolha: variação A.** A spec dá muito peso a agendamento, simulação em
data futura e histórico (J3, J4 e J6), e são exatamente os pontos em que a A
é mais simples e mais segura. As vantagens da B, um JSON legível e um arquivo
menor, importam menos: o arquivo não é editado à mão, e o volume é pequeno.
Se a legibilidade fizer falta, um comando que exporta a tabela vigente resolve
sem mudar o modelo.

## Ordem de entrega

Cada etapa termina com os testes dela passando. A ordem foi pensada para as
duas variações (só o conteúdo de `repositorio.py` e de `vigencia.py` mudaria)
e foi seguida com a variação A, nas tarefas T01 a T37 do
[tarefas.md](tarefas.md).

| Etapa | Entrega | Critérios cobertos |
| --- | --- | --- |
| 1 | `unidades.py`: leitura e validação de CEP, peso, valor, prazo e datas | CS-1.2, 1.3, 3.3, 5.7 (formato) |
| 2 | `repositorio.py`: JSON, gravação atômica, lock, versão do esquema | testes de infraestrutura |
| 3 | Cadastro simples, vigência e `calcular()` | CS-1.1, 3.1, 3.2, 5.1 a 5.3, 5.5 a 5.7 |
| 4 | Sobreposição: prioridade, etiquetas, avisos ao salvar | CS-1.4 a 1.7, 3.5, 5.4 |
| 5 | Faixa igual em duas etapas, imediata e agendada | CS-1.8 a 1.11 |
| 6 | Reajuste em lote: prévia, bloqueio de negativos, aplicação | CS-2.1 a 2.7, 3.4 |
| 7 | Simulação com data e detalhe da faixa usada | CS-4.1 a 4.4 |
| 8 | Histórico com lotes e filtros | CS-6.1 a 6.3 |

## Estratégia de testes

- **Um teste por critério**, com o número no nome, por exemplo
  `test_cs_1_4_aviso_nomeia_faixa_sobreposta`. Assim, `pytest -k cs_1_4`
  mostra a situação de cada critério da spec.
- **Os exemplos da spec viram dados de teste:** 01000-000 a 09999-999 até
  1 kg, R$ 15,90 e 3 dias úteis, reajuste de 10%, e assim por diante.
- **Relógio fixo** em `conftest.py` (por exemplo, 2026-12-10, como no
  protótipo). Datas futuras e passadas ficam determinísticas.
- **Repositório em `tmp_path`:** cada teste começa com um arquivo JSON vazio e
  isolado.
- **Testes de infraestrutura:** o arquivo continua íntegro quando a gravação
  falha no meio (simulada com `monkeypatch` em `os.replace`). Um reajuste
  recusado não grava nada. Uma confirmação de substituição com a faixa
  alterada no meio devolve `Conflito`.
- **Arredondamento:** casos com meio centavo exato, por exemplo 10% sobre
  R$ 0,05.
- **Rodar:** `cd ana-e-livia/projeto-final && python3 -m pytest`.

## Decisões registradas

São escolhas deste plano, não pendências do PRD. Todas foram decididas pelas
autoras, Ana e Lívia, em 17/12/2026.

| # | Decisão | Escolha | Situação |
| --- | --- | --- | --- |
| 1 | Variação do modelo | A, versões imutáveis | Implementada (T01 a T37) |
| 2 | Interface desta rodada | Funções em Python, sem telas nem API | Implementada (etapas 1 a 8) |
| 3 | Base de CEPs | Validar só o formato do CEP | Feito (T38 e T39) |
| 4 | Lock das escritas | Lock portável, que também funciona no Windows | Feito (T40) |
| 5 | Design com armazenamento em JSON | design.md ajustado | Feito |
| 6 | Fuso no Windows | Pacote `tzdata`, só no Windows | Feito (T41) |

1. **Variação: A (versões imutáveis).** Vigência, simulação em data futura e
   histórico saem de uma única regra (ver [Comparação](#comparação)). As
   tarefas estão em [tarefas.md](tarefas.md).
2. **Interface: só as funções em Python.** Esta rodada entrega as funções,
   testadas, sem telas (etapas 1 a 8). A API JSON com `http.server` (etapa 9)
   e a ligação com o protótipo ficam para depois.
3. **Base de CEPs: validar só o formato.** O cálculo aceita todo CEP com 8
   dígitos, com ou sem hífen, e não verifica se ele existe. Assim, ele não
   depende de uma base de CEPs que alguém teria de obter e manter. Um CEP
   com formato válido que nenhuma faixa cobre recebe "Não entregamos nessa
   região" (CS-5.6).
   - **Consequência:** o critério 4.7 do PRD e o CS-5.7 da spec deixam de
     incluir "não existe" e passam a falar só de formato inválido.
   - **Aplicada** na ordem do princípio 5 da constituição:
     1. PRD;
     2. spec;
     3. design (a seção da base de CEPs saiu);
     4. tarefas novas no tarefas.md (T38 e T39);
     5. código: saíram `frete/ceps.py`, o parâmetro `ceps` de `calcular` e
        `simular` e o `tests/dados/ceps.json`.
4. **Lock portável.** O `fcntl` não existe no Windows, onde as autoras
   também trabalham. O lock passa a escolher o mecanismo pelo sistema:
   `fcntl.flock` no Linux e no macOS, `msvcrt.locking` no Windows, os dois da
   biblioteca padrão.
   - **Limite:** o lock continua valendo só para processos da mesma máquina.
     Com mais de um servidor, o armazenamento precisa mudar.
   - **Feito na T40:** o lock fica em `_lock_exclusivo`, no
     `frete/repositorio.py`. O teste do lock usa um segundo processo, e não
     o `fcntl` direto.
5. **Ajuste no design.md: feito.** O design descreve o arquivo JSON:
   - a estrutura do arquivo;
   - a gravação atômica;
   - o lock no lugar do `SELECT ... FOR UPDATE`;
   - a varredura em memória no lugar do índice;
   - o cache como melhoria futura.
6. **Fuso no Windows: pacote `tzdata`.** Esta decisão apareceu ao começar a
   T40: no Windows, `ZoneInfo("America/Sao_Paulo")` falha, porque o
   `zoneinfo` lê a base de fusos do sistema operacional, e o Windows não tem
   essa base. O pacote `tzdata`, do PyPI, é a fonte que o próprio Python usa
   nesse caso.
   - **Escolha:** instalar o `tzdata` no Windows. O código continua igual.
     É a única exceção à regra "só a biblioteca padrão", registrada no
     princípio 4 da constituição.
   - **Alternativas descartadas:**
     - fuso fixo UTC-3: as datas ficariam uma hora erradas se o horário de
       verão voltar;
     - rodar só no WSL: a decisão 4 perderia o sentido.
   - **Feito na T41:** o `tzdata` é instalado no ambiente virtual do
     Windows, e o CLAUDE.md explica como.
