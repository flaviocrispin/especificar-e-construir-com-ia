# Plano Técnico: Tela de Validação

**Spec de Referência:** `specs/003-tela-validacao/spec.md`  
**Constituição Aplicada:** `docs/constitution.md`  
**Design de Referência:** `docs/design.md` (componentes Interface web e Templates; Uso e configuração; Layout da página; Layout do resultado; Decisões; Segurança)  
**Depende de:** SPEC-001 (`specs/001-consulta-receita/plan.md`) e SPEC-002 (`specs/002-validacao-fornecedor/plan.md`), pelos contratos da seção 3.1

## 1. Contexto Técnico e Decisões de Arquitetura
* **Linguagem e Runtime:** Python 3.11 ou mais novo, com Flask e templates Jinja. O Flask já está no `requirements.txt` criado pela SPEC-001; nenhuma dependência nova.
* **Framework de Testes:** `pytest` com o cliente de teste do Flask (`app.test_client()`). Nenhum teste abre navegador nem chama a BrasilAPI: a busca da empresa é sempre um dublê.
* **Fábrica do app com injeção de dependência:** `criar_app(carregar_tipos=..., buscar_empresa=..., hoje=None)` devolve o app Flask. O padrão é `validador.config.carregar_tipos`, `validador.brasilapi.buscar_empresa` e a data atual (o `validar` da SPEC-002 já resolve o fuso). Os testes passam um carregador de tipos fixo, um dublê da busca e `date(2026, 12, 10)`.
* **Tipos lidos a cada requisição:** o arquivo de tipos é lido em cada `GET /` e `POST /validar`. Assim, depois de corrigir o arquivo, basta recarregar a página, como diz o design.
* **Página gerada no servidor:** uma única página (`index.html`) para todos os estados. O resultado continua na tela até a próxima validação porque nenhum script apaga o cartão ao editar os campos (CA-03.6).
* **Script mínimo:** um script pequeno em `index.html` só mostra `Consultando a Receita Federal...` e desativa o botão ao enviar o formulário (CA-01.3). Ele não valida campos nem apaga resultados.
* **Segurança:** o Jinja escapa todo texto por padrão; nenhum template usa `|safe`. O servidor roda com `flask --app validador.web run`, que escuta só em `127.0.0.1`, e o modo de depuração fica desligado fora do desenvolvimento.
* **Conformidade com a Constituição:**
  * **I. Documentos como fonte da verdade:** nada fora da SPEC-003, do design e dos contratos das SPEC-001 e SPEC-002 entra neste plano.
  * **II. Testes primeiro:** cada tarefa começa por um teste que falha, com os textos esperados copiados da spec, nunca da saída da página.
  * **III. Falha técnica nunca decide:** a tela só mostra o `Resultado` do `validar`; ela não decide status nem chama a Receita diretamente.
  * **IV. Textos exatos:** os textos da interface ficam em constantes em `web.py` (seção 3.4); motivos e causas vêm do `Resultado` sem alteração. O status é sempre escrito.
  * **V. IA com revisão humana:** o trio revisa cada `git diff` antes do commit.

## 2. Estrutura de Arquivos Afetados
O escopo técnico fica restrito a estes arquivos:

```text
validador/
├── web.py                   # [NOVO] criar_app, rotas, textos da interface, formatar_cnae, resumo_inapto
├── templates/
│   ├── base.html            # [NOVO] layout, cabeçalho com a marca ME.Valida, viewport
│   └── index.html           # [NOVO] formulário, área de resultado e script de carregamento
└── static/
    └── estilo.css           # [NOVO] identidade visual e layout para janela larga e estreita
tests/
├── conftest.py              # [NOVO] fixtures: tipos fixos, empresas da spec, dublê da busca, cliente
└── test_web.py              # [NOVO]
```

Já existem, criados pelas SPEC-001 e SPEC-002, e **não são alterados** aqui: `requirements.txt`, `tipos_compra.toml`, `validador/modelos.py`, `validador/brasilapi.py`, `validador/cnpj.py`, `validador/config.py`, `validador/regras.py` e `validador/validador.py`.

## 3. Contratos

### 3.1. O que a tela usa das outras specs
| Origem | Item | Uso na tela |
| :--- | :--- | :--- |
| SPEC-002 | `validar(cnpj_digitado, chave_tipo, tipos, buscar_empresa=..., hoje=...) -> Resultado` | Chamado no `POST /validar` |
| SPEC-002 | `TipoCompraInvalido` | Vira a mensagem `Tipo de compra inválido` abaixo da lista |
| SPEC-002 | `carregar_tipos() -> dict[str, TipoCompra]` e `ErroConfiguracao` | Monta a lista de tipos; o erro vira o estado Validação indisponível |
| SPEC-002 | `Resultado` e `Status` | `status.value` é o texto do status (`APTO`, `INAPTO`, `NÃO VERIFICADO`); `cnpj` já vem formatado; `tipo_nome`, `razao_social`, `motivos`, `cnae_ramo`, `ramo_principal`, `causa` |
| SPEC-001 | `buscar_empresa` | Só como padrão injetado em `criar_app`; a tela nunca chama diretamente |

### 3.2. Rotas (`validador/web.py`)
| Rota | Entrada | Saída |
| :--- | :--- | :--- |
| `GET /` | — | HTTP 200: formulário no estado Inicial, ou estado Validação indisponível se `carregar_tipos` lançar `ErroConfiguracao` |
| `POST /validar` | campos `cnpj` e `tipo` | HTTP 200 com a página no estado Campos a corrigir, APTO, INAPTO ou NÃO VERIFICADO. HTTP 400 se a requisição vier sem os campos `cnpj` ou `tipo` |

Ordem do `POST /validar`:
1. Requisição sem o campo `cnpj` ou sem o campo `tipo` → HTTP 400.
2. `carregar_tipos` lança `ErroConfiguracao` → estado Validação indisponível, sem chamar `validar`.
3. `cnpj` vazio (depois de tirar espaços) e/ou `tipo` vazio → mensagens abaixo dos campos e estado Campos a corrigir, sem chamar `validar`.
4. Chama `validar`. `TipoCompraInvalido` → mensagem abaixo da lista e estado Campos a corrigir.
5. Mostra o cartão do `Resultado`. O formulário volta preenchido com o CNPJ e o tipo enviados.

O botão `Tentar novamente` é um formulário à parte, só no cartão NÃO VERIFICADO, com `cnpj` e `tipo` em campos ocultos, enviado para `POST /validar`.

### 3.3. Funções auxiliares (`validador/web.py`)
* `formatar_cnae("4751201") == "4751-2/01"` (formato `NNNN-N/NN`).
* `resumo_inapto(1) == "1 motivo — informe ao fornecedor."`; `resumo_inapto(2) == "2 motivos — informe todos ao fornecedor."`; `resumo_inapto(3) == "3 motivos — informe todos ao fornecedor."`.
* Linha do ramo no APTO: `"CNAE principal " + formatar_cnae(cnae_ramo)` ou `"CNAE secundário " + formatar_cnae(cnae_ramo)`, conforme `ramo_principal`.

### 3.4. Textos da interface (constantes em `validador/web.py`)
| Constante | Texto |
| :--- | :--- |
| Título | `Validar fornecedor` |
| Subtítulo | `Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal.` |
| Opção inicial da lista | `Escolha um tipo` |
| Área inicial | `O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos.` |
| Consultando | `Consultando a Receita Federal...` |
| Campos a corrigir | `Nenhuma consulta foi feita. Corrija os campos acima.` |
| CNPJ vazio | `Informe o CNPJ` |
| Tipo vazio | `Escolha o tipo de compra` |
| Tipo inválido | `Tipo de compra inválido` |
| Configuração com erro | `Não foi possível ler o arquivo de configuração` |
| Validação indisponível | `Validação indisponível até o arquivo ser corrigido.` |
| Resumo APTO | `Pode seguir com a homologação.` |
| Resumo NÃO VERIFICADO | `O fornecedor não foi aprovado nem reprovado.` |
| Rótulos | `Razão social`, `CNPJ`, `Tipo de compra`, `Ramo atendido por`, `Motivos`, `Causa`, `Tentar novamente` |

### 3.5. Marcações usadas pelos testes
Os testes procuram textos, não estilos. Para os estados que não têm texto próprio, o HTML usa marcações estáveis:
* formulário desativado: `<fieldset disabled>` em volta dos campos e do botão;
* cartão de resultado: elemento com `data-status="APTO"`, `"INAPTO"` ou `"NAO_VERIFICADO"`;
* script de carregamento: elemento com `id="consultando"` contendo `Consultando a Receita Federal...`, escondido até o envio.

## 4. Mapa de Critérios para Testes
| Arquivo de teste | Critérios da SPEC-003 |
| :--- | :--- |
| `tests/test_web.py` (automático) | CA-01.1, CA-01.2, CA-02.1 a CA-02.7, CA-03.1 a CA-03.5, CA-04.1 a CA-04.4, CA-05.1; invariantes 1, 2, 3, 5, 7 e 8; escape de HTML; HTTP 400 |
| `tests/test_web.py` (só a presença no HTML) | CA-01.3 (texto e script de carregamento), CA-06.1 (meta viewport) |
| Verificação manual no navegador, registrada no `docs/revisao.md` | CA-01.3 (botão desativado durante a consulta), CA-03.6 (resultado continua ao editar), CA-06.1 e CA-06.2 (janela estreita), invariante 4 (uma consulta por vez) |

## 5. Pendências e Riscos
* **Ordem de construção:** a SPEC-003 começa só depois que as tarefas das SPEC-001 e SPEC-002 estiverem verdes. O feedback do laboratório (17/12) recomenda deixar a tela para o fim.
* **Comportamento no navegador:** o cliente de teste do Flask não roda JavaScript nem CSS. O carregamento, o resultado que continua ao editar e a janela estreita são conferidos à mão, comparando com o protótipo, e registrados no `docs/revisao.md`.
* **Textos com "API":** o feedback do laboratório pede trocar "API" por "Receita Federal" nas mensagens da SPEC-001. A tela repassa as causas sem alteração, então nada muda aqui; só os textos esperados nos testes da tela que citarem essas causas.
* **Fonte Poppins:** o design pede Poppins. Se ela vier de um serviço externo, a página depende de internet para a fonte (a consulta à Receita já depende). Usar `font-family: Poppins, system-ui, sans-serif`, para a página continuar legível sem a fonte.