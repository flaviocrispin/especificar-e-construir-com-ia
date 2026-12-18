# Plano de Execução Atômico (Tasks): Validação do Fornecedor

**Baseado em:** `plan.md` e `spec.md` (SPEC-002)  
**Protocolo Obrigatório:** TDD Estrito (`Red -> Green -> Diff -> Commit`). Não avançar para a próxima tarefa enquanto a suíte atual não estiver verde e o `git diff` auditado pelo trio.  
**Pré-requisito:** as tarefas T01 e T04 da SPEC-001 já estão no repositório (`validador/__init__.py`, `Empresa` em `validador/modelos.py`, `buscar_empresa`, `CnpjNaoEncontrado` e `FalhaConsulta` em `validador/brasilapi.py`).  
**Regra dos testes:** a consulta à Receita é sempre um dublê passado em `buscar_empresa=`. Nenhum teste chama a BrasilAPI real nem usa o relógio do sistema. Data fixa: `date(2026, 12, 10)`. Todos os valores esperados são escritos à mão a partir da spec.

---

### Fase 1: Modelos e Arquivo de Tipos

- [x] **T01 — Acrescentar os modelos da validação e o arquivo de tipos**
  - **Feita em:** commit `b4af6be` (Gyan, base do trio).
  - **Arquivos:** `tests/test_modelos.py`, `validador/modelos.py`, `tipos_compra.toml`
  - **Ação:**
    * Escrever um teste que cria um `Resultado` e confere que alterar um campo lança `dataclasses.FrozenInstanceError`, e que `Status.NAO_VERIFICADO.value == "NÃO VERIFICADO"`.
    * Criar o `tipos_compra.toml` com:
      * `material_escritorio` (Material de escritório: `4761-0/03`, `4647-8/01`);
      * `informatica` (Informática: `4751-2/01`, `4651-6/01`);
      * `limpeza` (Limpeza: `4649-4/08`, `8121-4/00`).
  - **Critério Red:** `pytest tests/test_modelos.py` falha com `ImportError` (`TipoCompra`, `Status` e `Resultado` não existem).
  - **Critério Green:** Acrescentar `TipoCompra`, `Status` e `Resultado` em `validador/modelos.py`, conforme o plan (seção 3.1), **sem alterar** a `Empresa` da SPEC-001.
  - **Verificação:** `python -m pytest tests/test_modelos.py -v`

---

### Fase 2: CNPJ

- [x] **T02 — Normalizar, validar e formatar um CNPJ válido (CA-03.1)**
  - **Arquivos:** `tests/test_cnpj.py`, `validador/cnpj.py`
  - **Ação:** Casos parametrizados:
    * `normalizar("12.345.678/0001-95") == "12345678000195"`;
    * `normalizar("12345678000195") == "12345678000195"`;
    * `eh_valido("12345678000195") is True` e `eh_valido("11222333000181") is True`;
    * `formatar("12345678000195") == "12.345.678/0001-95"`.
  - **Critério Red:** Confirmar a falha das funções ausentes.
  - **Critério Green:** Implementar `normalizar` (só dígitos), o cálculo dos dígitos verificadores e `formatar` (só quando há 14 dígitos; caso contrário, devolve os dígitos como estão).
  - **Verificação:** `python -m pytest tests/test_cnpj.py -v`

- [x] **T03 — Rejeitar CNPJs inválidos (CA-03.2, CA-03.3, CA-03.4)**
  - **Arquivos:** `tests/test_cnpj.py`, `validador/cnpj.py`
  - **Ação:** Casos parametrizados em que `eh_valido` devolve `False`:
    * `"12345678000100"` (dígitos verificadores errados);
    * `"00000000000000"` (sequência repetida);
    * `"1234567800019"` (13 dígitos);
    * `"123456780001950"` (15 dígitos);
    * `""`.
  - **Critério Red:** Confirmar que algum caso passa como válido antes das guardas.
  - **Critério Green:** Acrescentar as guardas de tamanho e de sequência repetida.
  - **Verificação:** `python -m pytest tests/test_cnpj.py -v`

---

### Fase 3: Tipos de Compra (Configuração)

- [x] **T04 — Ler os tipos de compra do TOML (CA-04.1)**
  - **Arquivos:** `tests/test_config.py`, `validador/config.py`
  - **Ação:** Usando `tmp_path`, gravar um TOML com `[limpeza]`, `nome = "Limpeza"` e `cnaes = ["4649-4/08", "8121-4/00"]`. Conferir que `carregar_tipos(arquivo)["limpeza"] == TipoCompra("limpeza", "Limpeza", frozenset({"4649408", "8121400"}))`.
  - **Critério Red:** Confirmar a falha de `carregar_tipos` ausente.
  - **Critério Green:** Ler com `tomllib` e montar os `TipoCompra`.
  - **Verificação:** `python -m pytest tests/test_config.py -v`

- [x] **T05 — Normalizar os CNAEs do arquivo (CA-04.2)**
  - **Arquivos:** `tests/test_config.py`, `validador/config.py`
  - **Ação:** Dois arquivos, um com `cnaes = ["4761-0/03"]` e outro com `cnaes = ["4761003"]`. Os dois produzem `frozenset({"4761003"})`.
  - **Critério Red:** Confirmar que o arquivo com pontuação devolve `"4761-0/03"` sem normalizar.
  - **Critério Green:** Normalizar cada CNAE para só dígitos.
  - **Verificação:** `python -m pytest tests/test_config.py -v`

- [x] **T06 — Sinalizar erro no arquivo de tipos (CA-04.3)**
  - **Arquivos:** `tests/test_config.py`, `validador/config.py`
  - **Ação:** Casos que lançam `ErroConfiguracao`:
    * arquivo inexistente: a mensagem contém o nome do arquivo;
    * TOML com `cnaes = [4761-0/03]` na linha 3: a mensagem contém `line 3`;
    * tipo sem `nome`;
    * tipo sem `cnaes`;
    * CNAE `"4761-0"`, que não tem 7 dígitos.
  - **Critério Red:** Confirmar que os casos lançam outras exceções (`FileNotFoundError`, `TOMLDecodeError`, `KeyError`) ou passam sem erro.
  - **Critério Green:** Converter cada problema em `ErroConfiguracao`, com o arquivo e o detalhe.
  - **Verificação:** `python -m pytest tests/test_config.py -v`

---

### Fase 4: Regras de Negócio (funções puras)

As empresas desta fase são montadas com a `Empresa` da SPEC-001: `Empresa(razao_social=..., situacao=..., data_abertura=..., cnae_principal=..., cnaes_secundarios=...)`.

- [x] **T07 — Regra de situação cadastral (CA-02.1)**
  - **Arquivos:** `tests/test_regras.py`, `validador/regras.py`
  - **Ação:** `ATIVA` passa (sem motivo). Casos parametrizados para `SUSPENSA`, `INAPTA`, `BAIXADA` e `NULA` esperando, por exemplo, `"Situação cadastral: SUSPENSA (exigido: ATIVA)"`.
  - **Critério Red:** Confirmar a falha.
  - **Critério Green:** Implementar `avaliar_situacao`.
  - **Verificação:** `python -m pytest tests/test_regras.py -v`

- [x] **T08 — Regra de tempo de abertura (CA-01.3, CA-02.2)**
  - **Arquivos:** `tests/test_regras.py`, `validador/regras.py`
  - **Ação:** Com `hoje = date(2026, 12, 10)`:
    * abertura em `date(2026, 6, 13)` (180 dias) passa;
    * abertura em `date(2024, 6, 13)` passa;
    * abertura em `date(2026, 6, 14)` gera `"Empresa aberta há 179 dias (mínimo: 180 dias)"`;
    * abertura em `date(2026, 9, 11)` gera `"Empresa aberta há 90 dias (mínimo: 180 dias)"`.
  - **Critério Red:** Confirmar a falha, inclusive no limite de 180 dias.
  - **Critério Green:** Implementar `avaliar_tempo_abertura` com `(hoje - data_abertura).days >= 180`.
  - **Verificação:** `python -m pytest tests/test_regras.py -v`

- [x] **T09 — Regra de ramo (CA-01.1, CA-01.2, CA-01.4, CA-02.3)**
  - **Arquivos:** `tests/test_regras.py`, `validador/regras.py`
  - **Ação:** Casos parametrizados com os tipos do T01:
    * principal `4751201` no tipo Informática: passa, com ramo `4751201` e principal;
    * principal `4789099` e secundário `4647801` no tipo Material de escritório: passa, com ramo `4647801` e secundário;
    * principal `4639701` com os 15 secundários da spec, só o último (`4647801`) aceito: passa, com ramo `4647801` e secundário;
    * principal `4789099` e secundário `4647801` no tipo Informática: gera `"Nenhum CNAE da empresa atende ao tipo de compra Informática"`.
  - **Critério Red:** Confirmar a falha, inclusive no caso dos 15 secundários.
  - **Critério Green:** Implementar `avaliar_ramo`, conferindo primeiro o principal e depois todos os secundários.
  - **Verificação:** `python -m pytest tests/test_regras.py -v`

---

### Fase 5: Validador (orquestração com dublê)

- [x] **T10 — Fornecedor APTO de ponta a ponta (CA-01.1 a CA-01.4)**
  - **Arquivos:** `tests/test_validador.py`, `validador/validador.py`
  - **Ação:** Um dublê de `buscar_empresa` devolve as empresas da spec: Tech Norte, Papelaria Horizonte, Limpa Bem e Atacadista Multisetor.
    * Para a Tech Norte, conferir o `Resultado` inteiro: `APTO`, `cnpj="11.222.333/0001-81"`, `tipo_nome="Informática"`, `razao_social="Tech Norte Informática Ltda"`, `motivos=()`, `cnae_ramo="4751201"`, `ramo_principal=True` e `causa=None`.
    * Para as outras três, conferir o status e o ramo.
  - **Critério Red:** Confirmar a falha de `validar` ausente.
  - **Critério Green:** Implementar `validar` nos passos 3 (só o caminho dos dados obtidos) e 5 do plan (seção 3.3).
  - **Verificação:** `python -m pytest tests/test_validador.py -v`

- [x] **T11 — Todos os motivos, na ordem (CA-02.1 a CA-02.4)**
  - **Arquivos:** `tests/test_validador.py`, `validador/validador.py`
  - **Ação:** A Comercial Vale Azul (`45987321000160`, BAIXADA, aberta em `date(2026, 9, 11)`, principal `4711302`) no tipo Informática devolve INAPTO com `motivos` exatamente igual a:
    1. `"Situação cadastral: BAIXADA (exigido: ATIVA)"`
    2. `"Empresa aberta há 90 dias (mínimo: 180 dias)"`
    3. `"Nenhum CNAE da empresa atende ao tipo de compra Informática"`

    Conferir também os casos de um motivo só: Distribuidora Sul, Nova Escrita e Papelaria Horizonte no tipo Informática.
  - **Critério Red:** Confirmar a falha se a validação parar na primeira regra ou mudar a ordem.
  - **Critério Green:** Rodar as três regras sempre e juntar os motivos na ordem.
  - **Verificação:** `python -m pytest tests/test_validador.py -v`

- [x] **T12 — CNPJ inválido não consulta a Receita (CA-03.1 a CA-03.4)**
  - **Arquivos:** `tests/test_validador.py`, `validador/validador.py`
  - **Ação:** Usar um dublê que registra as chamadas:
    * `"12.345.678/0001-00"`, `"00000000000000"`, `"1234567800019"` e `"123456780001950"` devolvem INAPTO com `motivos=("CNPJ inválido",)`, `razao_social=None` e zero chamadas;
    * `"12.345.678/0001-00"` devolve `cnpj="12.345.678/0001-00"`;
    * `"12.345.678/0001-95"` e `"12345678000195"` devolvem resultados iguais.
  - **Critério Red:** Confirmar que o dublê é chamado com CNPJ inválido.
  - **Critério Green:** Implementar o passo 2 do plan.
  - **Verificação:** `python -m pytest tests/test_validador.py -v`

- [x] **T13 — Tipo de compra inexistente (CA-04.4)**
  - **Arquivos:** `tests/test_validador.py`, `validador/validador.py`
  - **Ação:** `validar("11.222.333/0001-81", "moveis", tipos, ...)` lança `TipoCompraInvalido` com a mensagem `"Tipo de compra inválido"`, e o dublê não é chamado.
  - **Critério Red:** Confirmar a falha (`KeyError` ou chamada ao dublê).
  - **Critério Green:** Implementar o passo 1 do plan.
  - **Verificação:** `python -m pytest tests/test_validador.py -v`

- [x] **T14 — CNPJ não encontrado vira INAPTO (CA-05.1)**
  - **Arquivos:** `tests/test_validador.py`, `validador/validador.py`
  - **Ação:** Um dublê que lança `CnpjNaoEncontrado` (importada de `validador.brasilapi`) para `99888777000100`. `validar("99.888.777/0001-00", "informatica", ...)` devolve:
    * `status=INAPTO`;
    * `motivos=("CNPJ não encontrado na Receita Federal",)`;
    * `cnpj="99.888.777/0001-00"`, `tipo_nome="Informática"` e `razao_social=None`.
  - **Critério Red:** Confirmar que a exceção escapa do `validar`.
  - **Critério Green:** Tratar `CnpjNaoEncontrado` no passo 3 do plan.
  - **Verificação:** `python -m pytest tests/test_validador.py -v`

- [x] **T15 — Falha na consulta vira NÃO VERIFICADO (CA-05.2, CA-05.3)**
  - **Arquivos:** `tests/test_validador.py`, `validador/validador.py`
  - **Ação:** Casos parametrizados com um dublê que lança `FalhaConsulta` (importada de `validador.brasilapi`):
    * `44.333.222/0001-00` no tipo Limpeza, com a causa `"Limite de consultas à Receita Federal atingido. Aguarde alguns minutos."`;
    * `22.111.000/0001-00` no tipo Material de escritório, com a causa `"A Receita Federal não respondeu corretamente (erro 503). Tente novamente."`.

    Nos dois casos, o resultado é `NAO_VERIFICADO`, com `causa` igual ao texto recebido, `motivos=()` e `razao_social=None`.
  - **Critério Red:** Confirmar que a exceção escapa do `validar`.
  - **Critério Green:** Tratar `FalhaConsulta` no passo 3 do plan, repassando `causa` sem alteração.
  - **Verificação:** `python -m pytest tests/test_validador.py -v`

- [x] **T16 — Data de abertura no futuro (CA-02.5)**
  - **Arquivos:** `tests/test_validador.py`, `validador/validador.py`
  - **Ação:** A Comercial Vale Azul (BAIXADA) com abertura em `date(2026, 12, 11)`, no tipo Informática, devolve `NAO_VERIFICADO`, `motivos=()` e `causa="Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta."`.
  - **Critério Red:** Confirmar que hoje aparecem os motivos de BAIXADA.
  - **Critério Green:** Implementar o passo 4 do plan, antes das regras.
  - **Verificação:** `python -m pytest tests/test_validador.py -v`

---

### Fase 6: Refatoração e Auditoria de Conformidade

- [x] **T17 — Refatoração e auditoria contra a SPEC-002 e a constituição**
  - **Arquivos:** os do plan, seção 2
  - **Ação:**
    * Manter os textos de motivos em constantes únicas em `regras.py` e `validador.py`.
    * Remover duplicações; por exemplo, extrair um helper de teste para montar as empresas da spec.
    * Conferir que nenhum teste chama a rede ou o relógio do sistema.
    * Conferir que nenhum teste foi apagado ou afrouxado.
    * Auditar o `git diff`, garantindo que só os arquivos do plan, seção 2, foram alterados, e que a `Empresa` e o `validador/brasilapi.py` da SPEC-001 continuam intactos.
    * Colar a saída de `pytest -q` no `docs/revisao.md` e registrar as decisões em que o trio corrigiu ou rejeitou algo da IA.
  - **Verificação Final:** `python -m pytest -v && git status -s`
