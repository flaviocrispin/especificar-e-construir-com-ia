# Plano de Execução Atômico (Tasks): Consulta à Receita Federal

**Baseado em:** `plan.md`  
**Protocolo Obrigatório:** TDD Estrito (`Red -> Green -> Diff -> Commit`). Não avançar para a próxima tarefa enquanto a suíte atual não estiver verde e o `git diff` auditado.  
**Regra dos testes:** `requests.get` é sempre simulado com `unittest.mock.patch("validador.brasilapi.requests.get")`. Nenhum teste chama a BrasilAPI real.

---

### Fase 1: Preparação e Contrato da Chamada

- [x] **T01 — Criar estrutura inicial e teste do contrato da chamada**
  - **Arquivos:** `requirements.txt`, `validador/__init__.py`, `validador/modelos.py`, `validador/brasilapi.py`, `tests/test_brasilapi.py`
  - **Ação:** Criar o `requirements.txt` (`requests`, `flask`, `pytest`) e o pacote `validador/`. Escrever um teste que chama `buscar_empresa("12345678000195")` com uma resposta 200 simulada e verifica que `requests.get` foi chamado **uma única vez**, com a URL `https://brasilapi.com.br/api/cnpj/v1/12345678000195` e `timeout=10`.
  - **Critério Red:** Rodar `pytest tests/test_brasilapi.py` e confirmar a falha esperada (`ModuleNotFoundError` ou `ImportError`) antes da implementação.
  - **Critério Green:** Criar a dataclass `Empresa(frozen=True)` em `validador/modelos.py` e, em `validador/brasilapi.py`, a assinatura `buscar_empresa(cnpj: str) -> Empresa` com a chamada `requests.get(URL.format(cnpj=cnpj), timeout=10)`.
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

---

### Fase 2: Dados Obtidos (US-01)

- [x] **T02 — CA-01.1: entregar os dados da empresa**
  - **Arquivos:** `tests/test_brasilapi.py`, `validador/brasilapi.py`
  - **Ação:** Simular HTTP 200 com `razao_social="PAPELARIA HORIZONTE LTDA"`, `descricao_situacao_cadastral="ATIVA"`, `data_inicio_atividade="2020-07-14"`, `cnae_fiscal=4789099` e `cnaes_secundarios=[{"codigo": 4647801}]`. Esperar `Empresa(razao_social="PAPELARIA HORIZONTE LTDA", situacao="ATIVA", data_abertura=date(2020, 7, 14), cnae_principal="4789099", cnaes_secundarios=("4647801",))`.
  - **Critério Red:** Confirmar que a comparação da `Empresa` falha.
  - **Critério Green:** Ler o JSON e mapear os campos conforme a tabela do `plan.md`, com os CNAEs em 7 dígitos (`str(codigo).zfill(7)`).
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

- [x] **T03 — CA-01.2 e CA-01.3: CNAEs secundários em qualquer quantidade**
  - **Arquivos:** `tests/test_brasilapi.py`, `validador/brasilapi.py`
  - **Ação:** Adicionar casos parametrizados: `cnaes_secundarios=[{"codigo": 0, "descricao": ""}]` → `cnaes_secundarios == ()`, sem falha; `cnaes_secundarios=[]` → `()`; 15 códigos distintos → tupla com os 15 códigos. Incluir também `cnae_fiscal=111301` → `cnae_principal == "0111301"`, para conferir os zeros à esquerda.
  - **Critério Red:** Confirmar a falha no caso do código `0`, que ainda não é descartado.
  - **Critério Green:** Descartar o código `0` e manter todos os demais, na ordem recebida.
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

---

### Fase 3: CNPJ Não Encontrado (US-02)

- [x] **T04 — CA-02.1 e CA-02.2: só o 404 confirmado vira CNPJ não encontrado**
  - **Arquivos:** `tests/test_brasilapi.py`, `validador/brasilapi.py`
  - **Ação:** (a) Para `99888777000100`, simular 404 com JSON `{"message": "CNPJ 99888777000100 não encontrado."}` e esperar `pytest.raises(CnpjNaoEncontrado)`. (b) Simular 404 com corpo sem essa confirmação (ex.: HTML ou `{}`) e esperar `FalhaConsulta` com `causa == "A Receita Federal não respondeu corretamente (erro 404). Tente novamente."`.
  - **Critério Red:** Confirmar que nenhuma das duas exceções é lançada.
  - **Critério Green:** Criar `CnpjNaoEncontrado` e `FalhaConsulta(causa)` e tratar o 404 conferindo `message` no corpo.
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

---

### Fase 4: Falhas Técnicas Nunca Decidem (US-03 e US-04)

- [x] **T05 — CA-03.1 e CA-03.4: tempo limite e sem conexão**
  - **Arquivos:** `tests/test_brasilapi.py`, `validador/brasilapi.py`
  - **Ação:** Adicionar casos parametrizados com `side_effect`:
    - `requests.Timeout` → `"Tempo limite atingido: a Receita Federal não respondeu em 10 segundos."`;
    - `requests.ConnectionError` → `"Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente."`.
    
    No caso do timeout, verificar também que `requests.get` foi chamado **uma única vez** (sem nova tentativa).
  - **Critério Red:** Confirmar que a exceção do `requests` vaza em vez de virar `FalhaConsulta`.
  - **Critério Green:** Capturar `requests.Timeout` antes de `requests.ConnectionError` e lançar `FalhaConsulta` com a constante de causa.
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

- [x] **T06 — CA-03.2 e CA-03.3: limite de consultas e erro da Receita**
  - **Arquivos:** `tests/test_brasilapi.py`, `validador/brasilapi.py`
  - **Ação:** Adicionar casos parametrizados por status:
    - `429` → `"Limite de consultas à Receita Federal atingido. Aguarde alguns minutos."`;
    - `503` → `"A Receita Federal não respondeu corretamente (erro 503). Tente novamente."`;
    - `500` → mesma causa, com `erro 500`.
  - **Critério Red:** Confirmar a falha para os status diferentes de 200 e 404.
  - **Critério Green:** Tratar o 429 e, para os demais status, montar a causa com o código recebido.
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

- [x] **T07 — CA-03.5: resposta que não pode ser lida**
  - **Arquivos:** `tests/test_brasilapi.py`, `validador/brasilapi.py`
  - **Ação:** Simular HTTP 200 em que `.json()` lança `ValueError`, e outro caso em que o JSON é uma lista (`[]`). Nos dois, esperar `"A resposta da Receita Federal não pôde ser lida."`.
  - **Critério Red:** Confirmar que o `ValueError` ou o `AttributeError` vaza.
  - **Critério Green:** Envolver a leitura do JSON e exigir um `dict`.
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

- [x] **T08 — CA-04.1 a CA-04.3: dado obrigatório ausente ou inválido**
  - **Arquivos:** `tests/test_brasilapi.py`, `validador/brasilapi.py`
  - **Ação:** Adicionar casos parametrizados partindo da resposta do T02:
    - sem `data_inicio_atividade` → `"A resposta da Receita Federal veio sem a data de abertura."`;
    - `data_inicio_atividade="2020-13-45"` → mesma causa;
    - `razao_social=""` → `"... sem a razão social."`;
    - `descricao_situacao_cadastral=""` → `"... sem a situação cadastral."`;
    - `cnae_fiscal` ausente ou `0` → `"... sem os CNAEs."`.
    
    Um caso com dois campos faltando confirma que só o primeiro, na ordem do `plan.md`, é informado.
  - **Critério Red:** Confirmar `KeyError` ou `ValueError` em vez de `FalhaConsulta`.
  - **Critério Green:** Validar os campos na ordem razão social → situação → data → CNAE principal, sem preencher valor padrão.
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

---

### Fase 5: Privacidade, Refatoração e Auditoria de Conformidade

- [x] **T09 — Invariante 6: log sem corpo e sem sócios**
  - **Arquivos:** `tests/test_brasilapi.py`, `validador/brasilapi.py`
  - **Ação:** Com a resposta do T02 acrescida de `qsa=[{"nome_socio": "FULANO DE TAL"}]`, usar `caplog` para verificar que o log contém a URL e o status `200`, mas não contém `FULANO DE TAL` nem `PAPELARIA HORIZONTE LTDA`. Verificar também que `Empresa` não tem atributo de sócios.
  - **Critério Red:** Confirmar que o log ainda não registra a URL e o status.
  - **Critério Green:** Registrar com `logging.getLogger(__name__).info(...)` só a URL, o status e o tempo de resposta.
  - **Verificação:** `python -m pytest tests/test_brasilapi.py -v`

- [x] **T10 — Refatoração e auditoria contra SPEC-001**
  - **Arquivos:** `validador/brasilapi.py`, `tests/test_brasilapi.py`
  - **Ação:**
    - Garantir que todas as causas estão em constantes no topo de `brasilapi.py` e batem caractere por caractere com a tabela 4.2 da spec.
    - Extrair um helper de teste `resposta_brasilapi(**sobrescritas)` para remover a duplicação dos dicionários simulados.
    - Conferir que não há `retry` nem laço de nova tentativa.
    - Auditar o `git diff`, garantindo que nenhum arquivo fora dos listados no `plan.md` foi alterado.
  - **Verificação Final:** `python -m pytest -v && git status -s`
