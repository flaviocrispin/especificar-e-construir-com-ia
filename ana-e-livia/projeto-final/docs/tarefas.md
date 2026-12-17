# Tarefas de implementação

Base: [plano.md](plano.md), **variação A (versões imutáveis)**, etapas 1 a 8.
A API HTTP (etapa 9) fica fora desta lista. Os critérios CS-x.y são os da
[spec.md](spec.md).

## Como usar esta lista

- **Ordem:** as tarefas são sequenciais. Cada uma parte do código da anterior.
- **Ciclo de cada tarefa:**
  1. escrever o teste indicado;
  2. rodar e ver o teste falhar pelo motivo esperado;
  3. implementar o mínimo para passar;
  4. rodar a suíte inteira;
  5. fazer o commit.
- **Tamanho:** cada tarefa mexe em uma função ou em um conceito, com poucos
  testes, para caber numa revisão de 5 minutos.
- **Comandos:** todos rodam a partir de `ana-e-livia/projeto-final/`. O pytest
  fica num ambiente virtual próprio:
  - na primeira vez: `python3 -m venv .venv` e
    `.venv/bin/python -m pip install pytest`;
  - depois, `source .venv/bin/activate` antes de rodar os comandos desta
    lista, ou troque `python3` por `.venv/bin/python`;
  - no Windows, o caminho do ambiente é `.venv\Scripts\python`, e é preciso
    instalar também o `tzdata` (T41):
    `.venv\Scripts\python -m pip install pytest tzdata`.
- **Pronto em toda tarefa:**
  - `python3 -m pytest -q` termina sem falhas;
  - `grep -rn "float" frete/` não encontra nada, já que a regra é só inteiros.
- **Nome dos testes:** um teste que cobre um critério da spec tem o número no
  nome, por exemplo `test_cs_1_4_...`. Assim, `pytest -k cs_1_4` mostra o
  critério.
- **Commits:** em Conventional Commits, em português. O teste e o código da
  tarefa vão no mesmo commit.

## Visão geral

| Etapa do plano | Tarefas |
| --- | --- |
| 0 · Estrutura | T01 |
| 1 · Unidades e validação | T02 a T07 |
| 2 · Repositório JSON | T08 a T12 |
| 3 · Cadastro, vigência e cálculo | T13 a T19 |
| 4 · Sobreposição | T20 a T24 |
| 5 · Faixa igual | T25 a T27 |
| 6 · Reajuste em lote | T28 a T32 |
| 7 · Simulação | T33 |
| 8 · Histórico | T34 a T36 |
| Fechamento | T37 |
| Decisões 3, 4 e 6 do plano | T38 a T41 (no Windows, a T41 vem antes da T40) |

---

## Etapa 0 · Estrutura

### T01 · Pacote `frete` e configuração do pytest

- **Arquivos:**
  - `pyproject.toml`: só `[tool.pytest.ini_options]`, com
    `testpaths = ["tests"]` e `pythonpath = ["."]`;
  - `frete/__init__.py`;
  - `tests/test_estrutura.py`;
  - `.gitignore`, ignorando `dados/frete.json`, `dados/frete.lock` e
    `__pycache__/`.
- **Teste que deve falhar antes:** `test_estrutura.py::test_pacote_frete_importa`
  faz `import frete`. Falha com `ModuleNotFoundError`.
- **Como verificar:**
  - `python3 -m pytest -q` mostra `1 passed`;
  - `pyproject.toml` não declara nenhuma dependência.
- **Commit:** `chore: cria pacote frete e configuração do pytest`

---

## Etapa 1 · Unidades e validação

### T02 · Leitura de CEP (CS-1.3)

- **Arquivos:** `frete/unidades.py` (`ler_cep`, `ErroValidacao`) e
  `tests/test_unidades.py`.
- **Teste que deve falhar antes:** `test_cs_1_3_cep_formato_invalido` e
  `test_ler_cep_aceita_com_e_sem_hifen`.
  - `"01000-000"` e `"01000000"` viram `1000000`.
  - `"0100-000"`, `"01000-00a"` e `"010000000"` levantam `ErroValidacao`,
    com o campo e a mensagem.
  - Falham com `ImportError`.
- **Como verificar:** `python3 -m pytest tests/test_unidades.py -q`. O
  `ErroValidacao` informa qual campo falhou, para a mensagem aparecer no
  campo certo.
- **Commit:** `feat: lê e valida CEP como inteiro de 8 dígitos`

### T03 · Leitura de peso em gramas

- **Arquivos:** `frete/unidades.py` (`ler_peso_kg`) e
  `tests/test_unidades.py`.
- **Teste que deve falhar antes:** `test_ler_peso_converte_para_gramas` e
  `test_ler_peso_rejeita_invalido`.
  - `"1"`, `"1,0"` e `"1.000"` viram `1000`, e `"0,8"` vira `800`.
  - Vazio, negativo, letras e mais de 3 casas decimais levantam
    `ErroValidacao`.
  - Vírgula e ponto valem como separador decimal.
- **Como verificar:**
  - os testes passam;
  - no código, a conversão usa só `str`, `int` e `re`, sem `float`.
- **Commit:** `feat: lê peso em kg e converte para gramas inteiros`

### T04 · Leitura de valor e prazo (CS-1.3)

- **Arquivos:** `frete/unidades.py` (`ler_valor`, `ler_prazo`) e
  `tests/test_unidades.py`.
- **Teste que deve falhar antes:** `test_cs_1_3_valor_ou_prazo_negativo` e
  `test_ler_valor_em_centavos`.
  - `"R$ 15,90"` e `"15,90"` viram `1590`, e `"15"` vira `1500`.
  - Um valor negativo, como `"-1,00"`, ou um prazo negativo, como `"-1"`,
    levanta `ErroValidacao`.
  - Um prazo `"3"` vira `3`.
- **Como verificar:** `python3 -m pytest -k "cs_1_3 or valor" -q`.
- **Commit:** `feat: lê valor em centavos e prazo em dias úteis`

### T05 · Formatação para avisos e etiquetas

- **Arquivos:** `frete/unidades.py` (`fmt_cep`, `fmt_peso`, `fmt_valor`,
  `fmt_faixa`) e `tests/test_unidades.py`.
- **Teste que deve falhar antes:** `test_formatacao`.
  - `fmt_cep(1000000)` dá `"01000-000"` e `fmt_valor(1590)` dá `"R$ 15,90"`.
  - `fmt_peso(1000)` dá `"1 kg"` e `fmt_peso(800)` dá `"0,8 kg"`.
  - `fmt_faixa` dá `"01000-000 a 09999-999 · até 1 kg"`.
- **Como verificar:** os textos batem com os exemplos da spec, que os testes
  seguintes vão usar.
- **Commit:** `feat: formata CEP, peso e valor para exibição`

### T06 · Relógio injetável e data de início (CS-3.3)

- **Arquivos:**
  - `frete/relogio.py`: `Relogio` e `RelogioFixo`, com fuso
    `America/Sao_Paulo`;
  - `frete/unidades.py`: `ler_data_inicio(texto, agora)`;
  - `tests/test_relogio.py`.
- **Teste que deve falhar antes:** `test_cs_3_3_data_no_passado` e
  `test_data_inicio`. Com o relógio em 2026-12-10 09:00:
  - `"2026-12-01"` levanta `ErroValidacao`;
  - vazio devolve o próprio "agora";
  - `"2027-01-01"` devolve `2027-01-01 00:00-03:00`.
- **Como verificar:** os testes passam com qualquer relógio do sistema, porque
  nenhum código chama `datetime.now()` diretamente.
  `grep -rn "datetime.now" frete/` encontra só `relogio.py`.
- **Commit:** `feat: adiciona relógio injetável e leitura da data de início`

### T07 · Validação do formulário de faixa (CS-1.2)

- **Arquivos:** `frete/modelo.py` (`FaixaDados`), `frete/unidades.py`
  (`validar_faixa`) e `tests/test_validacao.py`.
- **Teste que deve falhar antes:** `test_cs_1_2_intervalo_invalido` e
  `test_validar_faixa_junta_erros_por_campo`.
  - CEP final menor que o inicial dá erro em `cep_fim`.
  - Peso final igual ao inicial, ou menor, dá erro em `peso_fim`.
  - Vários campos errados devolvem todos os erros de uma vez, num dicionário
    `campo → mensagem`.
- **Como verificar:** `python3 -m pytest -k "cs_1_2 or validar" -q`. Uma faixa
  válida devolve `FaixaDados` só com inteiros.
- **Commit:** `feat: valida o formulário de faixa com erros por campo`

---

## Etapa 2 · Repositório JSON

### T08 · Modelo de dados (versão, modalidade, lote)

- **Arquivos:** `frete/modelo.py` (`Modalidade`, `Versao`, `Lote`, `Operacao`)
  e `tests/test_modelo.py`.
- **Teste que deve falhar antes:** `test_versao_ida_e_volta_em_dict`. Converte
  uma `Versao` para `dict` e de volta, e o resultado é igual ao original,
  inclusive o `datetime` com fuso e o `lote_id` nulo.
- **Como verificar:** os campos batem com o JSON da variação A no plano.
- **Commit:** `feat: adiciona modelo de versões imutáveis`

### T09 · Carregar e salvar o arquivo JSON

- **Arquivos:** `frete/repositorio.py` (`Repositorio.carregar`, `salvar`) e
  `tests/test_repositorio.py`.
- **Teste que deve falhar antes:**
  - `test_arquivo_inexistente_vira_estado_vazio`: o estado vazio tem
    `versao_esquema = 1` e `proximo_seq = 1`;
  - `test_salvar_e_carregar`;
  - `test_versao_de_esquema_desconhecida_falha`.
- **Como verificar:** abrir o JSON gerado num teste e conferir que está em
  UTF-8 e legível, com `ensure_ascii=False` e `indent=2`.
- **Commit:** `feat: carrega e salva as tabelas de frete em JSON`

### T10 · Gravação atômica

- **Arquivos:** `frete/repositorio.py` e `tests/test_repositorio.py`.
- **Teste que deve falhar antes:** `test_falha_na_gravacao_preserva_arquivo`.
  Com `monkeypatch`, `os.replace` levanta um erro no meio da gravação. O
  arquivo original fica igual e o `.tmp` não fica para trás. Falha porque a
  T09 grava direto no arquivo final.
- **Como verificar:** o código grava em `.tmp`, chama `fsync` e depois
  `os.replace`.
- **Commit:** `feat: grava o JSON de forma atômica`

### T11 · Transação com lock

- **Arquivos:** `frete/repositorio.py` (`Repositorio.transacao()`) e
  `tests/test_repositorio.py`.
- **Teste que deve falhar antes:**
  - `test_transacao_com_erro_nao_grava`: uma exceção dentro do `with` deixa o
    arquivo como estava;
  - `test_transacao_rele_o_arquivo`: uma segunda instância de `Repositorio`
    vê a escrita da primeira.
- **Como verificar:** o código pega o `fcntl.flock` no `frete.lock`, relê o
  arquivo, entrega o estado, grava só se não houve erro e libera o lock num
  `finally`.
- **Commit:** `feat: serializa escritas com lock e transação`
- **Depois:** a decisão 4 do plano torna o lock portável (T40).

### T12 · Modalidades e fixtures de teste

- **Arquivos:**
  - `frete/cadastro.py` (`criar_modalidade`);
  - `tests/conftest.py`, com as fixtures `repo` (em `tmp_path`), `relogio`
    (2026-12-10 09:00) e `eco_exp` (Econômico e Expresso);
  - `tests/test_modalidade.py`.
- **Teste que deve falhar antes:** `test_criar_modalidade` e
  `test_fator_cubagem_obrigatorio`.
  - Sem `fator_cubagem`, a criação levanta erro. O valor continua pendente no
    PRD, então não há valor padrão.
- **Como verificar:** as fixtures passam o fator explicitamente, 6000 como no
  protótipo.
- **Commit:** `feat: cadastra modalidades e adiciona fixtures de teste`

---

## Etapa 3 · Cadastro, vigência e cálculo

### T13 · Faixas vigentes na data D

- **Arquivos:** `frete/vigencia.py` (`faixas_vigentes(estado, modalidade, data)`)
  e `tests/test_vigencia.py`.
- **Teste que deve falhar antes:** `test_vigente_e_a_maior_seq_ate_a_data`.
  Com versões montadas à mão:
  - uma versão com data futura não aparece antes da data e aparece depois;
  - uma versão `excluida` some;
  - versões de outra modalidade não entram.
- **Como verificar:** é a única regra de vigência do sistema. Nenhum outro
  módulo filtra por `vigente_desde`.
- **Commit:** `feat: resolve as faixas vigentes em uma data`

### T14 · Cadastrar faixa nova (CS-1.1)

- **Arquivos:** `frete/cadastro.py` (`cadastrar`) e `tests/test_cadastro.py`.
- **Teste que deve falhar antes:**
  - `test_cs_1_1_faixa_aparece_na_tabela`;
  - `test_cadastro_invalido_nao_grava`: com dados inválidos, o arquivo fica
    igual.
- **Como verificar:** a versão gravada tem `operacao = CRIACAO`,
  `prioridade = seq`, uma `faixa_chave` nova e o `autor_id`. O `proximo_seq`
  avança.
- **Commit:** `feat: cadastra faixa nova como versão imutável`

### T15 · Editar valor, prazo e vigência (CS-3.1, 3.2)

- **Arquivos:** `frete/cadastro.py` (`editar`) e `tests/test_edicao.py`.
- **Teste que deve falhar antes:** `test_cs_3_1_edicao_agendada` e
  `test_cs_3_2_edicao_imediata`.
  - Com data futura, o valor antigo vale até a data e o novo a partir dela.
  - Sem data, o valor novo vale já.
- **Como verificar:** a versão nova tem `operacao = ALTERACAO` e a mesma
  `faixa_chave`, e a `prioridade` vem copiada da versão anterior.
- **Commit:** `feat: edita faixa com vigência imediata ou agendada`

### T16 · Base local de CEPs

- **Arquivos:** `frete/ceps.py` (`BaseCeps`), `tests/dados/ceps.json` (faixas
  fictícias, só para os testes) e `tests/test_ceps.py`.
- **Teste que deve falhar antes:** `test_cep_existe` e
  `test_cep_fora_da_base_nao_existe`.
- **Como verificar:** `BaseCeps` lê um JSON de faixas `[ini, fim]`. A origem
  dos dados reais continua em aberto (decisão 3 do plano), e o código não
  depende dela.
- **Commit:** `feat: consulta a base local de CEPs`
- **Depois:** a decisão 3 do plano tirou a base de CEPs. A T38 e a T39
  desfazem esta tarefa.

### T17 · Peso considerado (CS-5.2)

- **Arquivos:** `frete/calculo.py` (`peso_considerado(peso_real_g, c, l, a, fator)`)
  e `tests/test_peso.py`.
- **Teste que deve falhar antes:** `test_cs_5_2_usa_peso_cubado_quando_maior`.
  - Com peso real de 2000 g e 30 × 35 × 20 cm no fator 6000, o peso cubado é
    3500 g, e o considerado também.
  - Com peso real maior que o cubado, vale o real.
  - O peso cubado em gramas é arredondado para cima.
- **Como verificar:** a função recebe peso e dimensões já somados. Como somar
  os itens de um pedido continua em aberto no PRD, isso fica fora desta tarefa.
- **Commit:** `feat: calcula o peso considerado com peso cubado`

### T18 · Cálculo para uma modalidade (CS-5.3)

- **Arquivos:** `frete/calculo.py` (`calcular`) e `tests/test_calculo.py`.
- **Teste que deve falhar antes:** `test_cs_5_3_peso_no_limite_da_faixa`. Com
  faixas de 0 a 1 kg e de 1 a 2 kg, um pedido de 1000 g usa a de 0 a 1 kg.
- **Como verificar:** cada cotação traz valor, prazo, a versão usada e o peso
  considerado.
- **Commit:** `feat: calcula o frete pela faixa de CEP e peso`

### T19 · Várias modalidades e mensagens (CS-5.1, 5.5, 5.6, 5.7)

- **Arquivos:** `frete/calculo.py` e `tests/test_calculo.py`.
- **Teste que deve falhar antes:**
  - `test_cs_5_1_varias_modalidades`;
  - `test_cs_5_5_modalidade_sem_faixa_nao_aparece`;
  - `test_cs_5_6_nao_entregamos`, com a mensagem exata
    "Não entregamos nessa região";
  - `test_cs_5_7_cep_invalido`, que cobre formato inválido e CEP fora da base.
- **Como verificar:** `python3 -m pytest -k "cs_5" -q`.
- **Commit:** `feat: calcula todas as modalidades e trata região não atendida`

---

## Etapa 4 · Sobreposição

### T20 · Prioridade no cálculo (CS-5.4, 3.5)

- **Arquivos:** `frete/calculo.py` e `tests/test_calculo.py`.
- **Teste que deve falhar antes:**
  - `test_cs_5_4_vale_a_cadastrada_por_ultimo`: o cálculo ainda pega a
    primeira faixa encontrada;
  - `test_cs_3_5_edicao_nao_muda_qual_vale`: cadastra 01000-000 a 09999-999 e
    depois 05000-000 a 05999-999, edita a primeira, e para o CEP 05500-000
    continua valendo a segunda.
- **Como verificar:** a escolha é pela maior `prioridade`, e não pelo maior
  `seq`.
- **Commit:** `feat: resolve sobreposição pela faixa cadastrada por último`

### T21 · Quando duas faixas se cruzam

- **Arquivos:** `frete/sobreposicao.py` (`cruzam`) e
  `tests/test_sobreposicao.py`.
- **Teste que deve falhar antes:** `test_cruzam`.
  - Os CEPs se cruzam e os pesos também: cruzam.
  - Só os CEPs se cruzam: não cruzam.
  - 0 a 1 kg e 1 a 2 kg **não** cruzam, porque o peso é `(ini, fim]`.
  - CEPs que se tocam no limite, como `...-999` e `...-999`, cruzam.
- **Como verificar:** é uma função pura, sem acesso ao repositório.
- **Commit:** `feat: detecta faixas que se cruzam`

### T22 · Faixa sem efeito por divisão em células

- **Arquivos:** `frete/sobreposicao.py` (`sem_efeito(faixa, maiores)`) e
  `tests/test_sobreposicao.py`.
- **Teste que deve falhar antes:** `test_sem_efeito`.
  - Uma faixa maior que cobre tudo: sem efeito.
  - Duas faixas que cobrem juntas, por exemplo 01000-000 a 04999-999 e
    05000-000 a 09999-999: sem efeito.
  - Duas faixas com um buraco entre elas: tem efeito.
  - Uma faixa que cobre o CEP mas só parte do peso: tem efeito.
- **Como verificar:** o CEP é tratado como `[ini, fim + 1)` e o peso como
  `(ini, fim]`, como no plano.
- **Commit:** `feat: identifica faixa sem efeito por cobertura de células`

### T23 · Etiquetas na tabela (CS-1.6, 1.7)

- **Arquivos:** `frete/sobreposicao.py` (`etiquetas(faixas)`) e
  `tests/test_etiquetas.py`.
- **Teste que deve falhar antes:**
  - `test_cs_1_6_etiquetas`, com os textos exatos "Vale no trecho em comum",
    "Substituída em parte" e "Substituída (sem efeito)";
  - `test_cs_1_7_agendada_nao_substitui_antes_da_data`: com
    `faixas_vigentes` na data de hoje, a faixa agendada não gera etiqueta.
- **Como verificar:** nada é gravado. As etiquetas saem só das faixas
  vigentes na data consultada.
- **Commit:** `feat: calcula as etiquetas de sobreposição da tabela`

### T24 · Faixas sobrepostas no retorno do cadastro (CS-1.4, 1.5, 1.7)

- **Arquivos:** `frete/cadastro.py` (`ResultadoCadastro`) e
  `tests/test_cadastro.py`.
- **Teste que deve falhar antes:**
  - `test_cs_1_4_aviso_nomeia_faixa_sobreposta`: `sobrepostas` contém
    01000-000 a 09999-999 até 1 kg;
  - `test_cs_1_5_aviso_nomeia_faixa_sem_efeito`: cadastrar 00500-000 a
    09999-999 não exclui a antiga, e ela aparece em `sem_efeito`;
  - `test_cs_1_7_aviso_agendado_usa_data_de_inicio`.
- **Como verificar:** o cálculo usa as faixas vigentes na data de início da
  faixa nova, e não na data de hoje.
- **Commit:** `feat: informa as faixas sobrepostas ao salvar`

---

## Etapa 5 · Faixa igual

### T25 · Detectar faixa igual sem gravar (CS-1.8)

- **Arquivos:** `frete/cadastro.py` (`FaixaIgual`) e
  `tests/test_faixa_igual.py`.
- **Teste que deve falhar antes:**
  - `test_cs_1_8_aviso_de_faixa_igual`: devolve `FaixaIgual` com o valor e o
    prazo da faixa existente (R$ 15,90 e 3 dias úteis), e o arquivo não muda;
  - `test_faixa_igual_compara_valores_normalizados`: `"01000000"` e
    `"01000-000"` contam como iguais, e `"1"` e `"1,0"` kg também.
- **Como verificar:** uma faixa excluída não conta, e uma versão agendada da
  mesma faixa conta.
- **Commit:** `feat: avisa antes de substituir uma faixa igual`

### T26 · Confirmar substituição imediata (CS-1.9, 1.11)

- **Arquivos:** `frete/cadastro.py` (`confirma_substituicao`, `Conflito`) e
  `tests/test_faixa_igual.py`.
- **Teste que deve falhar antes:**
  - `test_cs_1_9_substituicao_imediata`: a tabela fica com uma faixa só, com
    o valor novo;
  - `test_cs_1_11_substituicao_conta_como_cadastro_novo`: a substituta vale
    no trecho de 05000-000 a 05999-999, e a faixa 05000-000 a 05999-999 vem
    em `sem_efeito`;
  - `test_confirmacao_recusada_se_a_faixa_mudou`: devolve `Conflito`, e nada
    é gravado.
- **Como verificar:** a versão tem `operacao = SUBSTITUICAO`, a mesma
  `faixa_chave` e `prioridade = seq` novo.
- **Commit:** `feat: substitui faixa igual com confirmação`

### T27 · Substituição agendada (CS-1.10)

- **Arquivos:** `frete/cadastro.py`, `frete/sobreposicao.py` (etiqueta
  "Substituída em") e `tests/test_faixa_igual.py`.
- **Teste que deve falhar antes:** `test_cs_1_10_substituicao_agendada`.
  - Até a véspera, vale a antiga, com a etiqueta "Substituída em 01/01/2027".
  - Na data, vale a nova.
  - Não há nenhum dia sem faixa: o teste calcula em 31/12/2026 e em
    01/01/2027.
- **Como verificar:** a etiqueta vem da versão futura da mesma `faixa_chave`.
  Nada novo é gravado para isso.
- **Commit:** `feat: agenda a substituição de faixa igual`

---

## Etapa 6 · Reajuste em lote

### T28 · Regras de reajuste (CS-2.1, 2.3, 2.4)

- **Arquivos:** `frete/reajuste.py` (`aplicar_regra`) e
  `tests/test_regra_reajuste.py`.
- **Teste que deve falhar antes:**
  - `test_cs_2_1_percentual_arredonda_para_o_centavo`: +10% sobre 1590 dá
    1749, e +10% sobre 5 dá 6, porque meio centavo arredonda para cima;
  - `test_cs_2_3_valor_em_reais`: +200 e −150 centavos;
  - `test_cs_2_4_dias_uteis`.
- **Como verificar:** é uma função pura, só com inteiros. O percentual vem em
  centésimos de ponto (10% = 1000).
- **Commit:** `feat: calcula percentual, valor e prazo de reajuste`

### T29 · Filtro de faixas por CEP e peso (CS-2.2)

- **Arquivos:** `frete/vigencia.py` (`filtrar`) e `tests/test_filtro.py`.
- **Teste que deve falhar antes:** `test_cs_2_2_filtro_por_cep_e_peso`. O
  filtro devolve só as faixas que se cruzam com o trecho de CEP e o de peso
  informados.
- **Como verificar:** reaproveita `cruzam` da T21.
- **Commit:** `feat: filtra faixas por trecho de CEP e de peso`

### T30 · Prévia do reajuste (CS-2.5, 2.6)

- **Arquivos:** `frete/reajuste.py` (`previsualizar`) e
  `tests/test_reajuste.py`.
- **Teste que deve falhar antes:**
  - `test_cs_2_5_previa_lista_antes_e_depois_sem_gravar`: o arquivo fica
    igual depois da prévia;
  - `test_cs_2_6_negativo_bloqueia`: −R$ 20,00 sobre R$ 15,90 lista essa
    faixa como negativa;
  - `test_previa_devolve_marcador`: o marcador é o maior `seq` da
    modalidade.
- **Como verificar:** a base do cálculo é a versão vigente na data de início
  do reajuste.
- **Commit:** `feat: gera a prévia do reajuste em lote`

### T31 · Aplicar reajuste (CS-2.1 a 2.4, 2.6)

- **Arquivos:** `frete/reajuste.py` (`aplicar`) e `tests/test_reajuste.py`.
- **Teste que deve falhar antes:**
  - `test_cs_2_1_reajuste_nao_afeta_outra_modalidade`;
  - `test_cs_2_2_so_as_selecionadas`;
  - `test_cs_2_6_aplicar_com_negativo_nao_grava`;
  - `test_aplicar_grava_lote_e_versoes`: um `Lote` com a regra e o número de
    faixas, e uma versão por faixa com o mesmo `lote_id`.
- **Como verificar:** tudo é gravado numa única transação. As versões têm
  `operacao = ALTERACAO` e a `prioridade` copiada.
- **Commit:** `feat: aplica reajuste em lote em uma única gravação`

### T32 · Reajuste agendado e concorrência (CS-2.7, 3.4)

- **Arquivos:** `frete/reajuste.py` e `tests/test_reajuste.py`.
- **Teste que deve falhar antes:**
  - `test_cs_3_4_reajuste_agendado`: os valores atuais valem até a data, e os
    novos a partir dela;
  - `test_cs_2_7_reajuste_nao_muda_qual_vale`: o mesmo cenário do CS-3.5,
    mas por reajuste, e as etiquetas não mudam;
  - `test_aplicar_recusa_se_modalidade_mudou`: uma edição entre a prévia e a
    aplicação faz `aplicar` devolver `Conflito`.
- **Como verificar:** `python3 -m pytest -k "cs_2 or cs_3_4" -q`.
- **Commit:** `feat: agenda reajuste e recusa prévia desatualizada`

---

## Etapa 7 · Simulação

### T33 · Simular com data e detalhe (CS-4.1 a 4.4)

- **Arquivos:** `frete/calculo.py` (`simular`) e `tests/test_simulacao.py`.
- **Teste que deve falhar antes:**
  - `test_cs_4_1_mostra_faixa_e_peso_considerado`, indicando se o peso usado
    foi o real ou o cubado;
  - `test_cs_4_2_simulacao_em_data_futura`;
  - `test_cs_4_3_simulacao_igual_ao_calculo`: para os mesmos dados e a mesma
    data, `simular` e `calcular` devolvem o mesmo valor, prazo e versão;
  - `test_cs_4_4_nao_entregamos`.
- **Como verificar:** `simular` só chama `calcular` e acrescenta o detalhe,
  sem repetir nenhuma regra.
- **Commit:** `feat: simula o frete em qualquer data com o mesmo cálculo`

---

## Etapa 8 · Histórico

### T34 · Histórico por faixa (CS-6.1, 1.9)

- **Arquivos:** `frete/historico.py` (`listar`) e `tests/test_historico.py`.
- **Teste que deve falhar antes:**
  - `test_cs_6_1_registra_autor_data_antes_e_depois`: cobre criação,
    alteração e substituição;
  - `test_cs_1_9_historico_da_substituicao`: o valor e o prazo anteriores e
    os novos.
- **Como verificar:** o "antes" vem da versão anterior da mesma
  `faixa_chave`. Não existe lista de eventos gravada.
- **Commit:** `feat: lista o histórico a partir das versões`

### T35 · Reajuste como uma entrada (CS-6.2)

- **Arquivos:** `frete/historico.py` e `tests/test_historico.py`.
- **Teste que deve falhar antes:** `test_cs_6_2_lote_como_uma_operacao`. Um
  reajuste de 3 faixas aparece como 1 entrada, com autor, data, modalidade,
  regra e "3 faixas", e se expande nas 3 versões, com antes e depois.
- **Como verificar:** o agrupamento é por `lote_id`.
- **Commit:** `feat: agrupa o reajuste em lote no histórico`

### T36 · Filtros do histórico (CS-6.3)

- **Arquivos:** `frete/historico.py` e `tests/test_historico.py`.
- **Teste que deve falhar antes:** `test_cs_6_3_filtros`. Filtra por
  modalidade, por trecho de CEP (faixas que se cruzam) e por período, e cada
  filtro devolve só as entradas correspondentes.
- **Como verificar:** o filtro de CEP reaproveita `cruzam`.
- **Commit:** `feat: filtra o histórico por modalidade, CEP e período`

---

## Fechamento

### T37 · Todo critério da spec tem teste

- **Arquivos:** `tests/test_rastreabilidade.py`.
- **Teste que deve falhar antes:**
  `test_todo_criterio_da_spec_tem_teste`.
  - Lê `docs/spec.md`, extrai os `CS-x.y` e confere se existe algum teste
    `test_cs_x_y_*` na pasta `tests/`.
  - Para ver a falha, rode antes de criar um dos testes, ou renomeie um teste
    temporariamente.
- **Como verificar:** `python3 -m pytest -q` passa. Um critério novo na spec
  sem teste faz a suíte falhar.
- **Commit:** `test: verifica que todo critério da spec tem teste`

---

## Decisões 3, 4 e 6 do plano

Mudanças decididas em 17/12/2026, depois das tarefas T01 a T37. O PRD, a
spec, o design e a constituição já foram atualizados. Estas tarefas mudam
o código, os testes e o ambiente.

No Windows, a T41 vem antes da T40: sem ela, nenhum teste roda.

### T38 · Validar só o formato do CEP (CS-5.7, 5.6)

- **Arquivos:** `frete/calculo.py` (`_ler_cep_existente`) e
  `tests/test_calculo.py`.
- **Teste que deve falhar antes:**
  - `test_cs_5_7_cep_invalido`: fica só o caso de formato inválido
    (`"0550-000"`), e sai o caso `"15000-000"`;
  - `test_cs_5_7_so_o_formato_e_validado`: o CEP `"15000-000"`, que tem
    formato válido mas não está na base de teste, não levanta
    `ErroValidacao`. Com uma faixa que o cobre, recebe a cotação. Sem faixa,
    recebe "Não entregamos nessa região" (CS-5.6).
  - Ele falha porque hoje o cálculo recusa um CEP que não está na base.
- **Como verificar:** o cálculo chama só `ler_cep`. A assinatura de
  `calcular` ainda não muda: o parâmetro `ceps` fica sem uso até a T39.
- **Commit:** `feat: valida só o formato do CEP no cálculo`

### T39 · Remover a base de CEPs

- **Arquivos:**
  - `frete/calculo.py`: sai o parâmetro `ceps` de `calcular` e `simular`;
  - saem `frete/ceps.py`, `tests/test_ceps.py` e `tests/dados/ceps.json`;
  - `tests/conftest.py`: sai a fixture `ceps`;
  - as chamadas de `calcular` e `simular` em `tests/test_calculo.py`,
    `test_simulacao.py`, `test_faixa_igual.py` e `test_reajuste.py`;
  - `CLAUDE.md`: tirar a base de CEPs e o `ceps` da assinatura.
- **Teste que deve falhar antes:** nenhum. É uma refatoração, sem mudança de
  comportamento. A suíte passa antes e depois.
- **Como verificar:**
  - `grep -rn "ceps" frete/ tests/` não encontra mais a base nem o parâmetro;
  - a assinatura bate com o design:
    `calcular(repo, cep, peso_real_g, dimensoes_cm, data)`.
- **Commit:** `refactor: remove a base de CEPs`

### T40 · Lock portável

- **Arquivos:** `frete/repositorio.py`, `tests/test_repositorio.py` e
  `CLAUDE.md`.
- **Teste que deve falhar antes:**
  - `test_transacao_trava_as_outras_escritas` passa a usar outro processo, e
    não o `fcntl` direto, para funcionar em qualquer sistema:
    1. com uma transação aberta, sobe um processo (`subprocess` com
       `sys.executable`) que abre outra transação e grava
       `proximo_seq = 9`;
    2. confere que, meio segundo depois, esse processo ainda está esperando;
    3. fecha a transação e confere que o processo terminou e gravou o 9.
  - **No Windows**, a suíte falha antes já ao importar `frete.repositorio`
    (`ModuleNotFoundError: fcntl`).
  - **No Linux e no macOS**, o teste novo passa antes também: ele protege o
    comportamento que já existe.
- **Como verificar:**
  - o lock fica numa só função de `repositorio.py`, que escolhe
    `fcntl.flock` ou `msvcrt.locking` pelo sistema;
  - no Windows, o `msvcrt.locking` trava o byte 0 do `frete.lock`, então o
    arquivo volta para a posição 0 antes de travar e de destravar;
  - nenhum outro arquivo importa `fcntl` nem `msvcrt`;
  - no Windows, `.venv\Scripts\python -m pytest -q` termina sem falhas.
- **Commit:** `feat: torna o lock das escritas portável`

### T41 · Fuso no Windows com `tzdata`

- **Arquivos:** `CLAUDE.md` (como instalar e rodar os testes no Windows). O
  código não muda.
- **Teste que deve falhar antes:**
  `test_relogio.py::test_relogio_do_sistema_usa_fuso_de_sao_paulo`, que já
  existe. No Windows sem `tzdata`, a suíte inteira falha ao importar
  `frete.relogio` (`ZoneInfoNotFoundError: America/Sao_Paulo`).
- **Como verificar:**
  - no Windows, depois de `.venv\Scripts\python -m pip install pytest tzdata`,
    o teste passa;
  - o `tzdata` só é instalado no ambiente virtual, que fica fora do git.
- **Commit:** `docs: registra o tzdata para rodar no Windows`

---

## Pontos que estas tarefas não resolvem

- **Excluir faixa:** o CS-6.1 cita exclusão no histórico, mas nenhuma jornada
  da spec tem uma ação de excluir. A T34 cobre criação, alteração e
  substituição. A exclusão espera uma decisão de vocês.
- **Somar os itens de um pedido para o peso cubado:** é uma pergunta em aberto
  no PRD. A T17 recebe peso e dimensões já somados.
- **Arredondar o peso cubado para cima, ao grama:** é uma escolha desta
  lista, na T17, com efeito desprezível no valor. Vale confirmar.
