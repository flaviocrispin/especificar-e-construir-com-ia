# Plano Técnico: Validação do Fornecedor

**Spec de Referência:** `specs/002-validacao-fornecedor/spec.md`  
**Constituição Aplicada:** `docs/constitution.md`  
**Design de Referência:** `docs/design.md` (componentes CNPJ, Configuração, Regras, Validador e Modelos; Testabilidade; Decisões)  
**Depende de:** SPEC-001 (`specs/001-consulta-receita/plan.md`), pelo contrato da seção 3.2

## 1. Contexto Técnico e Decisões de Arquitetura
* **Linguagem e Runtime:** Python 3.11 ou mais novo. Nesta funcionalidade, só a biblioteca padrão: `tomllib` (leitura do TOML), `dataclasses`, `enum`, `datetime` e `zoneinfo`. Nenhuma dependência nova além das que a SPEC-001 já colocou no `requirements.txt`.
* **Framework de Testes:** `pytest`. A consulta à Receita é sempre substituída por um dublê; nenhum teste importa `requests` nem chama a BrasilAPI.
* **Tipos de compra em TOML:** lidos de `tipos_compra.toml` no diretório atual ou do caminho na variável de ambiente `TIPOS_COMPRA_CONFIG`. Cada tipo tem `nome` (nome de exibição) e `cnaes`. Os CNAEs são normalizados para 7 dígitos ao ler o arquivo, então `4761-0/03` e `4761003` viram `4761003`, no mesmo formato que a SPEC-001 entrega os CNAEs da empresa.
* **Injeção de dependência:** o Validador recebe a lista de tipos já lida, a função que busca a empresa e a data de hoje. O padrão é `validador.brasilapi.buscar_empresa` (SPEC-001) e a data atual no fuso `America/Sao_Paulo`, nunca o fuso da máquina. Os testes passam um dublê e a data fixa `date(2026, 12, 10)`.
* **Regras puras:** uma função por regra, sem rede, sem relógio e sem leitura de arquivo.
* **Resultado imutável:** modelos como `dataclass(frozen=True)`, com tuplas no lugar de listas.
* **Conformidade com a Constituição:**
  * **I. Documentos como fonte da verdade:** nada fora da SPEC-002, do design e do contrato da SPEC-001 entra neste plano.
  * **II. Testes primeiro:** cada tarefa começa por um teste que falha, com valores escritos à mão a partir da spec. Nenhum teste chama a BrasilAPI real nem usa o relógio do sistema.
  * **III. Falha técnica nunca decide:** só `CnpjNaoEncontrado` vira INAPTO sem os dados da empresa. `FalhaConsulta` e data de abertura no futuro viram NÃO VERIFICADO, e nenhuma regra é aplicada.
  * **IV. Textos exatos:** os motivos ficam em constantes, com os textos da seção 4 da spec; a causa de `FalhaConsulta` é repassada sem alteração. Os testes conferem o texto inteiro.
  * **V. IA com revisão humana:** o trio revisa cada `git diff` antes do commit.

## 2. Estrutura de Arquivos Afetados
O escopo técnico fica restrito a estes arquivos:

```text
tipos_compra.toml            # [NOVO] Tipos iniciais: material_escritorio, informatica, limpeza
validador/
├── modelos.py               # [ALTERADO] Acrescenta TipoCompra, Status e Resultado (Empresa é da SPEC-001)
├── cnpj.py                  # [NOVO] normalizar, eh_valido, formatar
├── config.py                # [NOVO] carregar_tipos, ErroConfiguracao
├── regras.py                # [NOVO] avaliar_situacao, avaliar_tempo_abertura, avaliar_ramo
└── validador.py             # [NOVO] validar, TipoCompraInvalido
tests/
├── test_modelos.py          # [NOVO]
├── test_cnpj.py             # [NOVO]
├── test_config.py           # [NOVO]
├── test_regras.py           # [NOVO]
└── test_validador.py        # [NOVO]
```

Já existem, criados pela SPEC-001, e **não são alterados** aqui: `requirements.txt`, `validador/__init__.py`, a classe `Empresa` em `validador/modelos.py` e `validador/brasilapi.py`. A interface web (`validador/web.py`, templates e estilo) é da SPEC-003.

## 3. Contratos

### 3.1. Modelos (`validador/modelos.py`)
| Modelo | Origem | Campos |
| :--- | :--- | :--- |
| `Empresa` | SPEC-001 (já existe; não alterar) | `razao_social`, `situacao` (como a Receita informa, ex.: `ATIVA`), `data_abertura` (`date`), `cnae_principal` (7 dígitos), `cnaes_secundarios` (tupla de 7 dígitos, vazia se não houver) |
| `TipoCompra` | SPEC-002 | `chave` (ex.: `informatica`), `nome` (ex.: `Informática`), `cnaes` (`frozenset` de 7 dígitos) |
| `Status` | SPEC-002 | `APTO`, `INAPTO`, `NAO_VERIFICADO` (valor exibido: `NÃO VERIFICADO`) |
| `Resultado` | SPEC-002 | `status`, `cnpj` (o CNPJ digitado, formatado quando tem 14 dígitos), `tipo_nome`, `razao_social` (ou `None`), `motivos` (tupla de textos), `cnae_ramo` e `ramo_principal` (só no APTO), `causa` (só no NÃO VERIFICADO) |

`Empresa` não tem o campo do CNPJ: o `Resultado` usa o CNPJ que a analista digitou.

### 3.2. Busca da empresa (`validador/brasilapi.py`, da SPEC-001)
* Assinatura: `buscar_empresa(cnpj: str) -> Empresa`, recebendo os 14 dígitos já validados pela SPEC-002.
* Exceções, importadas de `validador.brasilapi`:
  * `CnpjNaoEncontrado`: a Receita confirmou que o CNPJ não existe. O Validador devolve INAPTO com o único motivo `CNPJ não encontrado na Receita Federal`, sem razão social.
  * `FalhaConsulta`, com o atributo `causa`: qualquer falha técnica. O Validador devolve NÃO VERIFICADO com `causa` exatamente como recebida, sem motivos e sem razão social.
* Divisão dos testes: a SPEC-001 testa quando cada exceção é lançada e o texto de cada causa. A SPEC-002 testa, com dublê, a conversão de cada uma na decisão.

### 3.3. Validação (`validador/validador.py`)
`validar(cnpj_digitado: str, chave_tipo: str, tipos: dict[str, TipoCompra], buscar_empresa=brasilapi.buscar_empresa, hoje: date | None = None) -> Resultado`

Ordem:
1. Tipo inexistente lança `TipoCompraInvalido("Tipo de compra inválido")`, sem buscar a empresa.
2. CNPJ inválido devolve INAPTO com `CNPJ inválido`, sem buscar a empresa.
3. Busca a empresa:
   * `CnpjNaoEncontrado` devolve INAPTO com `CNPJ não encontrado na Receita Federal`;
   * `FalhaConsulta` devolve NÃO VERIFICADO com a causa recebida.
4. Data de abertura posterior a `hoje` devolve NÃO VERIFICADO com a causa `Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta.` (PRD, Critério 4.4), sem aplicar as regras.
5. Aplica as três regras, todas, e devolve APTO ou INAPTO.

Com `hoje=None`, usa `datetime.now(ZoneInfo("America/Sao_Paulo")).date()`.

### 3.4. Configuração (`validador/config.py`)
`carregar_tipos(caminho: Path | None = None) -> dict[str, TipoCompra]`.

Lançam `ErroConfiguracao` (com o arquivo e, quando houver, a linha e o problema):
* um arquivo ausente;
* um TOML mal formatado;
* um tipo sem `nome` ou sem `cnaes`;
* um CNAE que não tenha 7 dígitos depois de normalizado.

## 4. Mapa de Critérios para Testes
| Arquivo de teste | Critérios da SPEC-002 |
| :--- | :--- |
| `tests/test_modelos.py` | Invariante de resultado imutável (seção 1) |
| `tests/test_cnpj.py` | CA-03.1, CA-03.2, CA-03.3, CA-03.4 |
| `tests/test_config.py` | CA-04.1, CA-04.2, CA-04.3 |
| `tests/test_regras.py` | CA-01.1 a CA-01.4, CA-02.1 a CA-02.3 (cada regra isolada) |
| `tests/test_validador.py` | CA-01.1 a CA-01.4, CA-02.1 a CA-02.6, CA-03.1 a CA-03.4, CA-04.4, CA-05.1 a CA-05.3 |

## 5. Pendências e Riscos
* **Ordem de construção:** a SPEC-002 começa depois que as tarefas T01 (pacote, `Empresa` e `buscar_empresa`) e T04 (`CnpjNaoEncontrado` e `FalhaConsulta`) da SPEC-001 estiverem no repositório.
* **Situação cadastral em maiúsculas:** a SPEC-001 entrega a situação exatamente como a BrasilAPI informa, e a regra compara com `ATIVA`. Conferir nas consultas reais pedidas pelo PRD que a API sempre usa maiúsculas.
* **Fuso no Windows:** `zoneinfo` não traz a base de fusos no Windows, e `ZoneInfo("America/Sao_Paulo")` falha sem o pacote `tzdata`. Se alguém do trio usa Windows, acrescentar `tzdata` ao `requirements.txt` (criado pela SPEC-001) e registrar a decisão no design. Os testes não dependem disso, porque usam data fixa.
* **Linha do erro no TOML:** no Python 3.11, `tomllib.TOMLDecodeError` traz a linha só no texto da mensagem (`at line 12, column 10`). O detalhe usa essa mensagem, sem montar a linha por conta própria.
