# Plano de Execução Atômico (Tasks): Tela de Validação

**Baseado em:** `plan.md` e `spec.md` (SPEC-003)  
**Protocolo Obrigatório:** TDD Estrito (`Red -> Green -> Diff -> Commit`). Não avançar para a próxima tarefa enquanto a suíte atual não estiver verde e o `git diff` auditado pelo trio.  
**Pré-requisito:** todas as tarefas das SPEC-001 e SPEC-002 estão verdes (`validar`, `TipoCompraInvalido`, `carregar_tipos`, `ErroConfiguracao`, `Resultado`, `Status` e `buscar_empresa` existem).  
**Regra dos testes:** o app é criado com `criar_app(carregar_tipos=<fixo>, buscar_empresa=<dublê>, hoje=date(2026, 12, 10))` e testado com `app.test_client()`. Nenhum teste chama a BrasilAPI real, usa o relógio do sistema ou abre navegador. Os textos esperados são copiados da spec, nunca da página gerada.

---

### Fase 1: Página Inicial

- [x] **T01 — Fixtures e página inicial (CA-01.1)**
  - **Arquivos:** `tests/conftest.py`, `tests/test_web.py`, `validador/web.py`, `validador/templates/base.html`, `validador/templates/index.html`
  - **Ação:**
    * Em `conftest.py`, criar:
      * os tipos fixos Material de escritório, Informática e Limpeza (os mesmos do `tipos_compra.toml`);
      * as empresas da SPEC-002 (Tech Norte, Papelaria Horizonte, Comercial Vale Azul, Nova Escrita e Atacadista Multisetor), montadas com a `Empresa` da SPEC-001;
      * um dublê de `buscar_empresa` que devolve a empresa pelo CNPJ, registra as chamadas e pode ser configurado para lançar `CnpjNaoEncontrado` ou `FalhaConsulta`;
      * a fixture `client`.
    * Teste: `GET /` responde 200 e contém `Validar fornecedor`, `Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal.`, `Escolha um tipo`, o botão `Validar` e `O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos.`
  - **Critério Red:** `pytest tests/test_web.py` falha com `ImportError` (`criar_app` não existe).
  - **Critério Green:** Implementar `criar_app` com a rota `GET /`, os textos da seção 3.4 do plan em constantes e os templates `base.html` e `index.html`.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T02 — Lista de tipos só com o nome (CA-01.2)**
  - **Arquivos:** `tests/test_web.py`, `validador/templates/index.html`
  - **Ação:** `GET /` contém as opções `Material de escritório`, `Informática` e `Limpeza`, nessa ordem, com os valores `material_escritorio`, `informatica` e `limpeza`, e **não contém** nenhum dos códigos `4761-0/03`, `4647-8/01`, `4751-2/01`, `4651-6/01`, `4649-4/08`, `8121-4/00`, nem as formas só com dígitos.
  - **Critério Red:** Confirmar a falha (a lista ainda não é montada a partir dos tipos).
  - **Critério Green:** Montar as opções a partir de `carregar_tipos`, usando só `chave` e `nome`.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T03 — Validação indisponível (CA-05.1)**
  - **Arquivos:** `tests/test_web.py`, `validador/web.py`, `validador/templates/index.html`
  - **Ação:** Criar o app com um carregador que lança `ErroConfiguracao("tipos_compra.toml, linha 12: valor sem aspas em cnaes")`.
    * `GET /` contém `Não foi possível ler o arquivo de configuração`, o detalhe do erro, `<fieldset disabled>` e `Validação indisponível até o arquivo ser corrigido.`
    * `POST /validar` com `cnpj=11222333000181` e `tipo=informatica` mostra o mesmo estado, **e o dublê não é chamado**.
  - **Critério Red:** Confirmar que a exceção escapa da rota (HTTP 500).
  - **Critério Green:** Capturar `ErroConfiguracao` nas duas rotas e mostrar o estado Validação indisponível.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

---

### Fase 2: Campos a Corrigir

- [x] **T04 — CNPJ vazio e tipo não escolhido (CA-03.1, CA-03.2, CA-03.3)**
  - **Arquivos:** `tests/test_web.py`, `validador/web.py`, `validador/templates/index.html`
  - **Ação:** Casos parametrizados de `POST /validar`:
    * `cnpj=""` e `tipo=informatica` → `Informe o CNPJ`;
    * `cnpj="11.222.333/0001-81"` e `tipo=""` → `Escolha o tipo de compra`;
    * `cnpj="   "` e `tipo=""` → as duas mensagens.

    Em todos: HTTP 200, `Nenhuma consulta foi feita. Corrija os campos acima.` na área de resultado, nenhum `data-status` na página **e zero chamadas ao dublê**.
  - **Critério Red:** Confirmar a falha (a rota `POST /validar` não existe).
  - **Critério Green:** Implementar os passos 1 a 3 da ordem do `POST /validar` (plan, seção 3.2).
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T05 — Tipo de compra inválido (CA-03.5)**
  - **Arquivos:** `tests/test_web.py`, `validador/web.py`
  - **Ação:** `POST /validar` com `cnpj=11.222.333/0001-81` e `tipo=moveis` → HTTP 200, `Tipo de compra inválido`, `Nenhuma consulta foi feita. Corrija os campos acima.` **e zero chamadas ao dublê**.
  - **Critério Red:** Confirmar que `TipoCompraInvalido` escapa da rota (HTTP 500).
  - **Critério Green:** Capturar `TipoCompraInvalido` no passo 4 da ordem do `POST /validar`.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T06 — O resultado anterior some com campo vazio (CA-03.4)**
  - **Arquivos:** `tests/test_web.py`
  - **Ação:** Fazer `POST /validar` da Tech Norte (`APTO`) e, em seguida, `POST /validar` com `cnpj=""` e `tipo=informatica`. A segunda resposta não contém `data-status="APTO"` nem `Pode seguir com a homologação.`, e contém `Nenhuma consulta foi feita. Corrija os campos acima.`
  - **Critério Red:** Escrever o teste antes de confirmar o comportamento; se já passar por causa da T04, registrar no `docs/revisao.md` que o critério foi coberto sem código novo.
  - **Critério Green:** Nenhuma mudança esperada além da T04.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T07 — Requisição sem os campos (HTTP 400)**
  - **Arquivos:** `tests/test_web.py`, `validador/web.py`
  - **Ação:** `POST /validar` sem o campo `cnpj` e, em outro caso, sem o campo `tipo` → HTTP 400 e zero chamadas ao dublê.
  - **Critério Red:** Confirmar que a rota responde 200 ou 500.
  - **Critério Green:** Implementar o passo 1 da ordem do `POST /validar`.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

---

### Fase 3: Cartões de Resultado

- [x] **T08 — Cartão APTO (CA-02.1, CA-02.2, CA-02.7)**
  - **Arquivos:** `tests/test_web.py`, `validador/web.py`, `validador/templates/index.html`
  - **Ação:**
    * Testes de `formatar_cnae`: `"4751201"` → `"4751-2/01"` e `"4647801"` → `"4647-8/01"`.
    * Tech Norte, enviada como `cnpj=11222333000181` e `tipo=informatica`: `data-status="APTO"`, `APTO`, `Pode seguir com a homologação.`, `Tech Norte Informática Ltda`, `11.222.333/0001-81`, `Informática`, `Ramo atendido por` e `CNAE principal 4751-2/01`.
    * Papelaria Horizonte no tipo Material de escritório: `CNAE secundário 4647-8/01`.
    * Atacadista Multisetor no tipo Material de escritório: `CNAE secundário 4647-8/01` aparece uma única vez, e nenhum dos outros 14 CNAEs secundários nem o principal `4639-7/01` aparece na página.
  - **Critério Red:** Confirmar a falha (o cartão ainda não é mostrado).
  - **Critério Green:** Implementar o passo 5 da ordem do `POST /validar` para o APTO e `formatar_cnae`.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T09 — Cartão INAPTO e resumos (CA-02.3, CA-02.4)**
  - **Arquivos:** `tests/test_web.py`, `validador/web.py`, `validador/templates/index.html`
  - **Ação:**
    * Testes de `resumo_inapto`: 1, 2 e 3 motivos, com os textos da seção 3.3 do plan.
    * Comercial Vale Azul no tipo Informática: `data-status="INAPTO"`, `3 motivos — informe todos ao fornecedor.`, `Motivos` e, numa lista numerada (`<ol>`), nesta ordem: `Situação cadastral: BAIXADA (exigido: ATIVA)`, `Empresa aberta há 90 dias (mínimo: 180 dias)` e `Nenhum CNAE da empresa atende ao tipo de compra Informática`.
    * Nova Escrita no tipo Material de escritório: `1 motivo — informe ao fornecedor.` e `Empresa aberta há 179 dias (mínimo: 180 dias)`.
  - **Critério Red:** Confirmar a falha, inclusive no singular de 1 motivo.
  - **Critério Green:** Implementar o cartão INAPTO e `resumo_inapto`.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T10 — INAPTO sem razão social (CA-02.5, CA-02.6)**
  - **Arquivos:** `tests/test_web.py`, `validador/templates/index.html`
  - **Ação:**
    * Dublê lançando `CnpjNaoEncontrado` para `99888777000100`, no tipo Informática: `CNPJ não encontrado na Receita Federal`, `1 motivo — informe ao fornecedor.`, `99.888.777/0001-00`, `Informática` **e nenhuma linha `Razão social`**.
    * `cnpj=12.345.678/0001-00` no tipo Informática: `CNPJ inválido`, `12.345.678/0001-00`, nenhuma linha `Razão social` **e zero chamadas ao dublê**.
  - **Critério Red:** Confirmar que a linha `Razão social` aparece vazia.
  - **Critério Green:** Mostrar a linha `Razão social` só quando `razao_social` não é `None`.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T11 — Cartão NÃO VERIFICADO (CA-04.1, CA-04.3, CA-04.4)**
  - **Arquivos:** `tests/test_web.py`, `validador/templates/index.html`
  - **Ação:** Casos parametrizados:
    * dublê lançando `FalhaConsulta("Tempo limite atingido: a Receita Federal não respondeu em 10 segundos.")` para `22111000000100` no tipo Informática;
    * dublê lançando `FalhaConsulta("A Receita Federal não respondeu corretamente (erro 503). Tente novamente.")`;
    * Comercial Vale Azul com abertura em `date(2026, 12, 11)` → causa `Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta.`

    Em todos: `data-status="NAO_VERIFICADO"`, `NÃO VERIFICADO`, `O fornecedor não foi aprovado nem reprovado.`, `Causa` com o texto **exato**, `Tentar novamente`, nenhuma linha `Razão social` e nenhum título `Motivos`.
  - **Critério Red:** Confirmar a falha (o cartão ainda não existe).
  - **Critério Green:** Implementar o cartão NÃO VERIFICADO, repassando `causa` sem alteração.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T12 — Tentar novamente (CA-04.2, invariante 5)**
  - **Arquivos:** `tests/test_web.py`, `validador/templates/index.html`
  - **Ação:**
    * O cartão NÃO VERIFICADO do CNPJ `22.111.000/0001-00` contém um formulário para `/validar` com campos ocultos `cnpj` e `tipo` iguais aos enviados.
    * Reenviar esses dois valores com o dublê agora devolvendo uma empresa apta: a resposta é APTO, e o dublê recebeu o mesmo CNPJ (`22111000000100`) nas duas chamadas.
    * As páginas de APTO (Tech Norte) e INAPTO (Comercial Vale Azul) **não contêm** `Tentar novamente`.
  - **Critério Red:** Confirmar que o formulário de nova tentativa não existe.
  - **Critério Green:** Acrescentar o formulário só no cartão NÃO VERIFICADO.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

- [x] **T13 — Textos da Receita sempre escapados (segurança)**
  - **Arquivos:** `tests/test_web.py`
  - **Ação:** Dublê devolvendo uma empresa apta com razão social `<script>alert(1)</script> Ltda`. A página contém `&lt;script&gt;alert(1)&lt;/script&gt; Ltda` e **não contém** `<script>alert(1)</script>`.
  - **Critério Red:** Escrever o teste antes; se já passar pelo escape padrão do Jinja, registrar no `docs/revisao.md`.
  - **Critério Green:** Garantir que nenhum template usa `|safe`.
  - **Verificação:** `python -m pytest tests/test_web.py -v`

---

### Fase 4: Carregamento e Janela Estreita

- [x] **T14 — Mensagem de carregamento (CA-01.3)**
  - **Arquivos:** `tests/test_web.py`, `validador/templates/index.html`
  - **Ação:** `GET /` contém o elemento `id="consultando"` com `Consultando a Receita Federal...` e o script que, no envio do formulário, mostra esse elemento e desativa o botão Validar (inclusive no formulário de Tentar novamente).
  - **Critério Red:** Confirmar a falha.
  - **Critério Green:** Implementar o script mínimo descrito no plan (seção 1), sem validar campos nem apagar resultados.
  - **Verificação automática:** `python -m pytest tests/test_web.py -v`
  - **Verificação manual:** rodar `flask --app validador.web run`, validar um CNPJ e conferir que a mensagem aparece e o botão fica desativado até o resultado.

- [x] **T15 — Layout e janela estreita (CA-06.1, CA-06.2)**
  - **Arquivos:** `tests/test_web.py`, `validador/templates/base.html`, `validador/static/estilo.css`
  - **Ação:**
    * Teste: `GET /` contém `<meta name="viewport" content="width=device-width, initial-scale=1">` e o link para `estilo.css`.
    * CSS com a identidade do design (Poppins com `system-ui, sans-serif` de reserva, azul `#0B0A94`, verde-limão `#C4E54C`, botão `#06BFE0`; cartões verde, vermelho e cinza), campos lado a lado em janela larga e uma coluna em janela estreita, e quebra de linha para textos longos.
  - **Verificação manual:** com a janela em 375 px de largura, comparar com o protótipo o cartão INAPTO de três motivos e uma razão social de 70 caracteres: nada cortado e nenhuma rolagem lateral.

- [x] **T16 — Conferência manual do comportamento (CA-03.6, invariante 4)**
  - **Arquivos:** nenhum
  - **Ação:** Com o servidor rodando, validar a Tech Norte e, sem clicar em Validar, trocar o CNPJ e o tipo: o cartão APTO continua na tela. Clicar duas vezes seguidas em Validar: só uma consulta aparece no log do servidor.
  - **Registro:** anotar no `docs/revisao.md` o que foi conferido à mão e o resultado.

---

### Fase 5: Refatoração e Auditoria de Conformidade

- [x] **T17 — Refatoração e auditoria contra a SPEC-003 e a constituição**
  - **Arquivos:** os do plan, seção 2
  - **Ação:**
    * Manter os textos da interface só nas constantes de `web.py`.
    * Conferir que nenhum template reescreve motivos ou causas e que nenhum usa `|safe`.
    * Conferir que nenhum teste chama a rede, o relógio do sistema ou um navegador, e que nenhum teste foi apagado ou afrouxado.
    * Auditar o `git diff`, garantindo que só os arquivos do plan, seção 2, foram alterados e que os arquivos das SPEC-001 e SPEC-002 continuam intactos.
    * Colar a saída de `pytest -q` no `docs/revisao.md` e registrar as decisões em que o trio corrigiu ou rejeitou algo da IA.
  - **Verificação Final:** `python -m pytest -v && git status -s`