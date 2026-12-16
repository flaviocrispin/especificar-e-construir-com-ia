# Constituição do Projeto: Calculadora de Frete por Faixa de CEP e Peso

Versão 1.0, de 16/12/2026. Alterações só por emenda (Artigo 6.3).

Esta constituição é a regra que vale para toda spec, decisão de arquitetura,
revisão e geração de código do projeto, feita por pessoas ou por agentes de
IA. As palavras **DEVE**, **NÃO DEVE**, **PREFERENCIALMENTE** e **PODE** têm o
sentido da RFC 2119. Itens marcados com **[SUPOSIÇÃO - VALIDAR]** ainda
precisam da confirmação das autoras.

**Relação com os outros documentos:**
- O [prd.md](prd.md) é a fonte dos requisitos.
- A [spec.md](spec.md) organiza esses requisitos em comportamento verificável.
- O [design.md](design.md), o [plano.md](plano.md) e o
  [tarefas.md](tarefas.md) dizem como implementar.
- Se algum deles contradisser esta constituição, vale a constituição, e o
  documento DEVE ser corrigido ou a constituição emendada.

---

## Artigo 1: Visão, Escopo e Invariantes do Negócio

### 1.1 Propósito central

O sistema calcula o frete de cada pedido pela faixa de CEP de destino e pela
faixa de peso, com valor e prazo por modalidade. Ele substitui o frete fixo e
as planilhas manuais. O lojista e a equipe de operações mantêm as tabelas pelo
painel, agendam e conferem cada mudança antes de ela valer, e depois sabem
quem mudou o quê.

### 1.2 Não-objetivos (anti-escopo)

Nenhuma spec, tarefa ou código PODE incluir os itens abaixo sem uma emenda que
os tire desta lista:

1. Frete grátis, por valor mínimo, região ou promoção.
2. Adicional de frete por produto específico (frágil, volumoso etc.).
3. Integração com transportadoras por API: valor e prazo de toda modalidade
   vêm das faixas cadastradas.
4. Importação de faixas por planilha (CSV, XLSX ou outro formato): cadastro e
   alteração são feitos só pelo formulário.
5. Lista ou painel para revisar sobreposições: a sobreposição é indicada só
   na linha da tabela.
6. Mostrar o trecho exato em comum entre faixas sobrepostas.
7. "Faixa mais específica vence": na sobreposição, só a ordem de cadastro
   importa.
8. Reajuste em lote que cria ou exclui faixas.
9. A tela em que o cliente final vê o frete: ela só consome o serviço de
   cálculo.
10. Cotação com múltiplos volumes, otimização de embalagem e conciliação com a
    fatura da transportadora.

### 1.3 Invariantes de domínio

Nenhuma spec ou implementação PODE violar as regras abaixo. Cada uma DEVE ter
ao menos um teste automatizado que falhe se ela for quebrada.

**Registro e vigência**

- **I-1. Nada é editado nem apagado.** Toda criação, alteração, substituição,
  exclusão ou reajuste DEVE gravar uma versão nova com `autor_id`,
  `registrado_em` e `operacao`. Nenhuma operação PODE mudar ou remover uma
  versão já gravada.
- **I-2. Uma única regra de vigência.** A faixa vigente na data D é, para cada
  `faixa_chave`, a versão de maior `seq` com `vigente_desde <= D`, descartada
  se for de exclusão. Agendamento, simulação e histórico DEVEM usar essa
  regra, e nenhum código PODE reimplementá-la fora de `frete/vigencia.py`.
- **I-3. Mudança agendada não exige processo agendado.** Uma alteração com
  data futura DEVE passar a valer só pela regra I-2. NÃO DEVE existir job,
  cron ou tarefa agendada que aplique mudanças de preço.
- **I-4. Sem data no passado.** Uma data de início anterior a hoje DEVE ser
  recusada. Sem data, a mudança vale a partir do momento da gravação.

**Faixas e sobreposição**

- **I-5. Limites das faixas.** A faixa de peso é "acima de X até Y,
  inclusive": `peso_ini < peso <= peso_fim`. A faixa de CEP inclui os dois
  limites.
- **I-6. Vale a cadastrada por último.** Na sobreposição entre faixas
  vigentes de uma modalidade, vale a de maior `prioridade`. A prioridade só é
  definida ao cadastrar uma faixa (criação ou substituição por faixa igual).
  Editar valor, prazo ou vigência, sozinha ou por reajuste, NÃO DEVE mudar
  qual faixa vale.
- **I-7. Sem faixas iguais ao mesmo tempo.** Numa modalidade, nunca valem ao
  mesmo tempo duas faixas com os mesmos limites de CEP e peso, comparados já
  normalizados. Cadastrar uma faixa igual DEVE avisar e só substituir após uma
  confirmação que aponte a versão avisada. Se essa versão mudou entre o aviso
  e a confirmação, a confirmação DEVE ser recusada.

**Cálculo**

- **I-8. Peso considerado.** O peso usado no cálculo é `max(peso real, peso
  cubado)`, com o fator de cubagem da modalidade.
- **I-9. Um único cálculo.** A simulação e o cálculo do pedido DEVEM passar
  pela mesma função. A simulação PODE acrescentar detalhes para exibição, mas
  NÃO DEVE reimplementar nenhuma regra. Para os mesmos dados e a mesma data,
  valor, prazo e faixa DEVEM ser iguais.
- **I-10. Mensagem sem cobertura.** Se nenhuma modalidade ativa cobre o CEP e
  o peso, o resultado DEVE ser a mensagem "Não entregamos nessa região", e
  nunca um valor padrão.

**Reajuste em lote**

- **I-11. Tudo ou nada.** Um reajuste DEVE gravar todas as versões da seleção
  numa única gravação atômica.
- **I-12. Sem negativos.** Se algum valor ou prazo resultante for negativo, o
  reajuste DEVE ser recusado inteiro, listando as faixas afetadas.
- **I-13. O que se grava é o que se viu.** O reajuste DEVE ser recalculado
  na gravação. Se a modalidade recebeu qualquer escrita depois da prévia, ele
  DEVE ser recusado.

**Números**

- **I-14. Só inteiros.** CEP com 8 dígitos, peso em gramas, valor em
  centavos, prazo em dias úteis e percentual em centésimos de ponto
  (10% = 1000). NÃO DEVE haver ponto flutuante em nenhum valor de negócio.
  Arredondamentos DEVEM ser explícitos: o reajuste arredonda para o centavo
  mais próximo, com meio centavo para cima, e o peso cubado arredonda para
  cima, ao grama.

---

## Artigo 2: Princípios Arquiteturais e de Design

### 2.1 Princípios norteadores

**P1. Histórico por construção, acima de leitura simples.** O estado é uma
lista de versões imutáveis, e não um registro atualizado no lugar com um log
ao lado.
- **Ganho:** vigência, agendamento, simulação em data futura e histórico saem
  de um único mecanismo, e o histórico não pode divergir do estado.
- **Custo:** toda leitura resolve a vigência, e o arquivo só cresce.

**P2. Um caminho para cada regra, acima de atalhos locais.**
- Cada regra de negócio DEVE existir num único lugar:
  - vigência em `vigencia.py`;
  - cruzamento e cobertura em `sobreposicao.py`;
  - leitura e formatação de valores em `unidades.py`.
- Um caso novo DEVE reutilizar essas funções, mesmo que uma versão específica
  ficasse mais rápida.
- **Custo:** às vezes é preciso adaptar a chamada, em vez de escrever algo sob
  medida.

**P3. Simplicidade operacional acima de escala horizontal.** Um processo, um
arquivo JSON e só a biblioteca padrão.
- **Ganho:** nada para instalar ou operar além do Python.
- **Custo:**
  - as escritas são serializadas por um lock local;
  - o sistema roda numa única máquina, que não pode ser Windows.
- Passar a usar banco ou mais de um servidor exige emenda (Artigo 3.2).

**P4. Exatidão acima de conveniência.**
- Inteiros com unidade no nome do campo (`_g`, `_centavos`, `_dias`).
- Datas com fuso explícito (`America/Sao_Paulo`).
- Entradas validadas no limite do sistema e convertidas uma única vez.
- **Custo:** conversões e formatação explícitas na entrada e na saída.

**P5. Confirmação explícita e recusa de conflito, acima de fluidez.**
Operações que mudam preço de forma ampla ou destrutiva (substituir uma faixa
igual, reajuste em lote) DEVEM ter duas etapas: aviso ou prévia, e depois
confirmação.
- Uma escrita concorrente DEVE fazer a confirmação ser recusada. Ela NUNCA
  PODE ser sobrescrita em silêncio.
- **Custo:** às vezes o usuário precisa refazer a prévia.

**P6. Tempo e entrada injetados, acima de acesso global.**
- Nenhum módulo PODE chamar `datetime.now()` fora de `frete/relogio.py`. As
  funções recebem um relógio.
- O caminho do arquivo e a base de CEPs são passados como parâmetro.
- **Custo:** as assinaturas ficam mais longas.
- **Ganho:** todo comportamento dependente de data é testável de forma
  determinística.

### 2.2 Padrões adotados

- **Monólito modular:** um pacote Python, `frete/`, com um módulo por assunto.
- **Núcleo de regras sem I/O:**
  - `unidades`, `vigencia`, `sobreposicao` e as funções de regra de
    `reajuste` DEVEM ser funções puras sobre dados já carregados;
  - o acesso a disco DEVE ficar em `repositorio.py` e `ceps.py`;
  - o acesso ao relógio, em `relogio.py`.
- **Casos de uso:** cada caso de uso (`cadastrar`, `editar`, `previsualizar`,
  `aplicar`, `calcular`, `simular`, `listar`) DEVE fazer toda leitura e
  escrita de estado dentro de `repositorio.transacao()` ou `carregar()`.
- **Fluxos em duas etapas com marcador de versão:** aviso ou prévia, depois
  confirmação. O marcador é o `seq`, e a confirmação é recusada com
  `Conflito`.
- **Camada de entrada:** a API HTTP, quando existir, DEVE ser uma camada fina
  que converte requisições em chamadas a esses casos de uso, sem regra de
  negócio própria.

---

## Artigo 3: Stack Tecnológica e Dependências

### 3.1 Tecnologias aprovadas

| Tecnologia | Papel |
| --- | --- |
| Python 3.10 ou superior, só a biblioteca padrão | Todo o código de `frete/`. O código usa `X \| None` e `zoneinfo`. Desenvolvido em 3.13. **[SUPOSIÇÃO - VALIDAR]** a versão mínima suportada |
| `json`, `os.replace`, `fsync`, `fcntl.flock` | Armazenamento em `dados/frete.json`, com gravação atômica e lock em `dados/frete.lock` |
| `zoneinfo` (`America/Sao_Paulo`) | Datas e vigência. Depende da base de fusos do sistema operacional |
| `dataclasses`, `enum`, `re` | Modelo, operações e validação de entrada |
| pytest, num `.venv` próprio e só para testes | Suíte de testes |
| HTML, CSS e JavaScript puro, sem build | Protótipo do painel em `docs/prototipo/` |
| `http.server` | API HTTP futura (etapa 9 do plano), ainda não implementada |

### 3.2 Política de novas dependências

1. O código de `frete/` NÃO DEVE importar nada fora da biblioteca padrão.
2. Os testes PODEM usar só o pytest. Plugins do pytest (cobertura, mocks,
   hypothesis) também são dependências novas.
3. Uma dependência nova, um serviço externo chamado em tempo de execução ou a
   troca do armazenamento (banco de dados, cache externo) exige emenda
   (Artigo 6.3). A proposta DEVE trazer:
   - o problema concreto, com uma medição ou um critério da spec que a
     biblioteca padrão não atende;
   - a alternativa só com a biblioteca padrão e por que ela não basta;
   - o custo de manutenção, a licença e o impacto em `CLAUDE.md`, `design.md`
     e `plano.md`.
4. "Pode ser útil no futuro" NÃO é motivo para adicionar uma dependência.
5. O protótipo NÃO DEVE ganhar etapa de build, framework ou pacote npm.

---

## Artigo 4: Padrões de Código, Qualidade e Testes

### 4.1 Nomes, tipos e organização

**Nomes**
- Identificadores do domínio em português, sem acento, em `snake_case`. Por
  exemplo `faixa_chave`, `vigente_desde`, `valor_centavos`.
- Classes em `PascalCase`.
- Constantes de mensagem em `MAIUSCULAS`.
- Campo numérico com unidade DEVE trazer a unidade no nome: `_g`,
  `_centavos`, `_dias`, `_cm`.

**Tipos**
- Valores do domínio DEVEM ser `dataclass`. As imutáveis usam `frozen=True`,
  e todos os campos são anotados.
- Funções públicas PREFERENCIALMENTE anotadas. **[SUPOSIÇÃO - VALIDAR]** hoje
  a maioria não é, e não há verificador de tipos.

**Organização**
- `frete/`: código, um módulo por assunto do plano.
- `tests/`: `conftest.py` com as fixtures, `ajudantes.py` com os exemplos da
  spec e um `test_<assunto>.py` por módulo ou jornada.
- `docs/`: PRD, spec, design, plano, tarefas, esta constituição e o
  protótipo.
- `dados/`: o arquivo de estado, fora do git.

**Verificações automáticas**
- `grep -rn "float" frete/` DEVE terminar sem resultado.
- `grep -rn "datetime.now" frete/` DEVE apontar só `frete/relogio.py`.

### 4.2 Estratégia de testes

**Requisitos obrigatórios para uma tarefa ou spec ser considerada concluída:**

1. **TDD:** o teste é escrito primeiro e visto falhando pelo motivo esperado.
   Só então se implementa.
2. **Um teste por critério:** todo critério `CS-x.y` da spec DEVE ter ao menos
   um teste `test_cs_x_y_<descricao>`, com o texto do critério como
   comentário. `tests/test_rastreabilidade.py` DEVE falhar se algum critério
   ficar sem teste.
3. **Invariantes:** cada invariante do Artigo 1.3 DEVE ter um teste.
4. **Decisões de borda:** decisões de borda tomadas na implementação, como
   formatos aceitos e arredondamentos, DEVEM ir para
   `tests/test_decisoes.py`.
5. **Regressão:** a correção de um bug DEVE vir com um teste que reproduza o
   bug.
6. **Suíte verde:** `python -m pytest -q` termina sem falhas.

**Tipos de teste:**
- **Unidade:** funções puras (`unidades`, `vigencia`, `sobreposicao`,
  regras de reajuste), sem disco.
- **Integração:**
  - casos de uso com um repositório real em `tmp_path`, `RelogioFixo` e a
    base de CEPs de teste;
  - toda escrita testada DEVE conferir também o que não foi gravado, como
    erros, conflitos e recusas.
- **Ponta a ponta:** não se aplica enquanto não houver API.
  **[SUPOSIÇÃO - VALIDAR]** quando houver, cada rota DEVE ter um teste com
  `http.client` contra o servidor subindo numa thread.

**Cobertura:** não há meta percentual, porque medir exigiria uma dependência
nova. A cobertura exigida é a de comportamento: critérios, invariantes e
decisões de borda. **[SUPOSIÇÃO - VALIDAR]**

**Determinismo:** os testes NÃO DEVEM depender do relógio real, da rede, da
ordem de execução ou de arquivos fora de `tmp_path` e `tests/dados/`.

### 4.3 Erros, logs e observabilidade

**Entrada inválida**
- Gera `ErroValidacao`, com o campo e a mensagem, ou `FormularioInvalido`,
  com um dicionário campo → mensagem.
- As mensagens são em português e voltadas ao lojista.
- Quando a spec fixa o texto, ele DEVE ser idêntico.

**Recusas de negócio**
- Usam exceções próprias: `Conflito`, `ReajusteNegativo` e
  `EsquemaDesconhecido`.
- Um aviso que faz parte do fluxo normal, como `FaixaIgual`, DEVE ser
  devolvido como resultado, e não lançado.
- Toda exceção numa escrita DEVE deixar o arquivo exatamente como estava.

**Logs e observabilidade**
- Hoje não há logs. Eles entram com a API e DEVEM seguir o design:
  - `trace_id` por cálculo;
  - o `seq` das versões usadas e o peso considerado;
  - CEP truncado (Artigo 5.1).
- **[SUPOSIÇÃO - VALIDAR]** formato JSON por linha, via o módulo `logging`.
- Métricas e alertas previstos no design (latência p95, taxa de "Não
  entregamos", reajustes recusados) DEVEM entrar junto com a API.
- A meta de p95 abaixo de 200 ms DEVE ser medida antes de se adotar qualquer
  cache.

---

## Artigo 5: Segurança, Privacidade e Dados

### 5.1 Requisitos inegociáveis

**Autoria e autenticação**
- Toda escrita DEVE receber e gravar um `autor_id` não vazio.
- A autenticação do usuário do painel cabe à camada de entrada (a API
  futura). O núcleo confia no `autor_id` recebido, e por isso o núcleo NÃO
  DEVE ser exposto sem essa camada.

**Autorização**
- Fica como pergunta em aberto no PRD: quem pode alterar tabelas e se há
  aprovação.
- Até ela ser respondida, nenhuma spec PODE assumir perfis ou fluxo de
  aprovação.
- O modelo DEVE continuar permitindo acrescentá-los sem migrar dados.

**Validação e endpoint público**
- O núcleo DEVE validar toda entrada e recalcular tudo o que vier de uma
  prévia. Nenhum valor calculado no navegador PODE ser gravado sem ser
  recalculado.
- O endpoint público de cálculo, quando existir, DEVE ter limite de
  requisições.

**Privacidade (LGPD)**
- O CEP do cliente associado a um pedido é dado pessoal.
- Logs, métricas e mensagens de erro DEVEM guardar só os 5 primeiros dígitos
  dele. O CEP completo fica só no pedido.

**O que NÃO DEVE ir para o git**
- `dados/frete.json` e `dados/frete.lock`;
- ambientes virtuais;
- segredos e arquivos `.env`.

### 5.2 Modelagem, migração e retenção

**Modelagem**
- O estado tem a forma descrita no design.md: `versao_esquema`,
  `proximo_seq`, `modalidades`, `versoes` e `lotes`.
- Um campo novo DEVE ter um valor padrão que mantenha válidos os arquivos já
  existentes, ou vir com uma migração.

**Migração**
- Toda mudança incompatível no formato DEVE:
  - incrementar `versao_esquema`;
  - trazer uma função de migração da versão anterior;
  - trazer um teste que carregue um arquivo no formato antigo.
- O carregamento DEVE recusar um esquema desconhecido (`EsquemaDesconhecido`),
  e nunca tentar adivinhar.

**Escrita**
- Sempre atômica (arquivo temporário, `fsync` e `os.replace`) e dentro do
  lock.
- NÃO DEVE existir outro caminho de escrita no arquivo.

**Retenção**
- A política está em aberto no PRD.
- Até ela ser decidida, nenhuma versão ou lote PODE ser apagado, nem por
  limpeza ou compactação.

---

## Artigo 6: Governança de Especificações

### 6.1 Caminho de uma funcionalidade nova

Nenhum código de funcionalidade PODE ser escrito antes do passo 5. Os passos
são:

1. **PRD:** a funcionalidade entra no [prd.md](prd.md) como história com
   critérios de aceite, ou como mudança de critério. As perguntas novas vão
   para "Perguntas em aberto".
2. **Spec:** a [spec.md](spec.md) ganha ou ajusta a jornada e os critérios
   `CS-x.y`, cada um apontando o critério do PRD de onde veio.
3. **Design:** o [design.md](design.md) é atualizado se a funcionalidade
   mudar o modelo de dados, um serviço ou uma decisão de arquitetura.
4. **Plano e tarefas:** a funcionalidade é dividida em tarefas pequenas no
   [tarefas.md](tarefas.md), cada uma com:
   - os arquivos;
   - o teste que deve falhar antes;
   - como verificar;
   - a mensagem de commit.
5. **Implementação:** uma tarefa por vez, em TDD (Artigo 4.2), com revisão
   humana de cada tarefa.
6. **Protótipo e documentos de apoio:** se a regra aparece na tela, o
   protótipo e a tabela "Onde ver no protótipo" do PRD são atualizados. O
   `CLAUDE.md` também é atualizado se mudar algo que um agente precisa saber.

**Mudar uma regra existente** segue o mesmo caminho, a partir do PRD, e DEVE
atualizar juntos o PRD, a spec, o design, o protótipo e os testes.

**Agentes de IA:**
- NÃO DEVEM decidir perguntas em aberto do PRD. Ao encontrar uma, param e
  perguntam às autoras.
- NÃO DEVEM fazer commit nem push.

### 6.2 Critérios de aceite de uma spec

Uma spec só está conforme esta constituição se:

1. Tiver as seções **Por quê**, **Jornadas**, **Critérios de sucesso** e
   **Fora do escopo**, e nenhuma decisão técnica (tecnologia, formato de
   arquivo, nome de função).
2. Cada critério:
   - tiver um identificador único `CS-x.y` (x é a jornada);
   - seguir o formato **Dado / Quando / Então**;
   - for verificável por um teste automatizado sem interpretação;
   - indicar o critério do PRD de onde vem.
3. Os textos mostrados ao usuário (mensagens, etiquetas) vierem literais,
   entre aspas.
4. Os exemplos usarem as unidades do domínio de forma explícita: CEP no
   formato `00000-000`, peso em kg, valor em R$.
5. Ela não contradisser nenhum invariante do Artigo 1.3 nem incluir nenhum
   item do Artigo 1.2.
6. O que ela não decide estiver listado como pergunta em aberto, e não
   resolvido por suposição.
7. Um critério removido ou renumerado vier com a atualização dos testes
   `test_cs_x_y_*` correspondentes no mesmo conjunto de mudanças.

### 6.3 Processo de emenda

1. **Proposta:** uma seção nova em "Emendas", no fim deste documento, com:
   - número;
   - data;
   - artigo afetado;
   - texto atual e texto proposto;
   - motivo, com o fato novo que mudou a premissa;
   - impacto nos outros documentos e no código.
2. **Aprovação:** pelas duas autoras, Ana e Lívia. **[SUPOSIÇÃO - VALIDAR]**
   se o orientador também precisa aprovar.
   - Mudanças nos Artigos 1.3 (invariantes) e 3.2 (dependências) DEVEM vir
     com a lista dos testes que mudam.
3. **Aplicação:**
   - o texto do artigo é alterado e a versão no topo sobe:
     - 1.x para esclarecimento;
     - 2.0 para mudança de invariante ou de stack;
   - no mesmo conjunto de mudanças, os documentos e testes afetados são
     atualizados;
   - mensagem de commit: `docs: emenda N à constituição (<assunto>)`.
4. **Responder uma pergunta em aberto do PRD** não exige emenda, a menos que
   a resposta mude um artigo. Por exemplo, a política de retenção altera o
   Artigo 5.2.

### 6.4 Prazo desta rodada

**Entrega: 18/12/2026.**
- Entra o núcleo descrito nas etapas 1 a 8 do plano: regras, cálculo,
  armazenamento em JSON e testes.
- A API HTTP, a autenticação, os logs e a medição de latência ficam para
  depois dessa data e DEVEM seguir esta constituição quando forem feitos.
- **[SUPOSIÇÃO - VALIDAR]** o prazo é a entrega do projeto final do módulo e
  não envolve orçamento.

---

## Emendas

Nenhuma até o momento.
