# Plano Técnico: Consulta à Receita Federal

**Spec de Referência:** `specs/001-consulta-receita/spec.md`  
**Constituição Aplicada:** `docs/constitution.md`  
**Design de Referência:** `docs/design.md`  

## 1. Contexto Técnico e Decisões de Arquitetura
* **Linguagem e Runtime:** Python 3.11+ com `requests` como único cliente HTTP. Nenhuma outra dependência externa (regra do `design.md`).
* **Framework de Testes:** `pytest`, com a chamada HTTP simulada por `unittest.mock` (biblioteca padrão). Nenhum teste chama a BrasilAPI real.
* **Provedor:** BrasilAPI, `GET https://brasilapi.com.br/api/cnpj/v1/{cnpj}`, só HTTPS com verificação de certificado, `timeout=10` e **uma única chamada** por consulta.
* **Contrato:** `buscar_empresa(cnpj: str) -> Empresa`, recebendo o CNPJ já validado com 14 dígitos (pré-condição da spec). Em vez de devolver a empresa, lança `CnpjNaoEncontrado` ou `FalhaConsulta(causa)`.
* **Mapeamento dos campos** (resposta da API → `Empresa`):
  * `razao_social` → `razao_social`, que não pode vir vazia.
  * `descricao_situacao_cadastral` → `situacao`, que não pode vir vazia.
  * `data_inicio_atividade` (ISO `AAAA-MM-DD`) → `data_abertura` (`datetime.date`).
  * `cnae_fiscal` → `cnae_principal`, em 7 dígitos com zeros à esquerda; `0` ou ausente conta como "sem os CNAEs".
  * `cnaes_secundarios[].codigo` → `cnaes_secundarios`, uma tupla de códigos em 7 dígitos. O código `0`, que a API usa para "nenhum secundário", é descartado.
  * O campo `qsa` (sócios) **nunca é lido**.
* **Tradução das respostas** (CA da spec entre parênteses):
  * HTTP 200 com todos os campos → `Empresa` (CA-01.1 a 01.3).
  * HTTP 404 cujo JSON tem `message` contendo `não encontrado` → `CnpjNaoEncontrado` (CA-02.1).
  * HTTP 404 sem essa confirmação → `FalhaConsulta("A Receita Federal não respondeu corretamente (erro 404). Tente novamente.")` (CA-02.2).
  * HTTP 429 → `Limite de consultas à Receita Federal atingido. Aguarde alguns minutos.` (CA-03.2).
  * Qualquer outro status diferente de 200 → `A Receita Federal não respondeu corretamente (erro <código>). Tente novamente.` (CA-03.3).
  * `requests.Timeout` → `Tempo limite atingido: a Receita Federal não respondeu em 10 segundos.` (CA-03.1).
  * `requests.ConnectionError`, que inclui DNS e certificado TLS → `Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente.` (CA-03.4).
  * Corpo que não é um objeto JSON → `A resposta da Receita Federal não pôde ser lida.` (CA-03.5).
  * Campo obrigatório ausente, vazio ou inválido → `A resposta da Receita Federal veio sem <informação>.` Os campos são conferidos na ordem razão social, situação, data de abertura e CNAE principal, e só o primeiro que faltar é informado (CA-04.1 a 04.3).
* **Conformidade com a Constituição:**
  * **II. Testes primeiro:** um teste por critério de aceite, escrito antes do código, com os valores esperados copiados à mão da spec.
  * **III. Falha técnica nunca decide:** só o 404 confirmado vira `CnpjNaoEncontrado`. Toda outra situação vira `FalhaConsulta` com causa, e não há `retry` nem laço de nova tentativa.
  * **IV. Textos exatos:** as causas ficam em constantes no topo de `brasilapi.py` e são comparadas por igualdade de string nos testes.
  * **Privacidade:** o log do servidor recebe só a URL, o status HTTP e o tempo de resposta (`logging`), nunca o corpo. `Empresa` não tem campo de sócios. O `User-Agent` é genérico.

## 2. Estrutura de Arquivos Afetados
O escopo técnico fica restrito ao pacote `validador/` e à sua suíte de testes:

```text
requirements.txt         # [NOVO] requests, flask e pytest (primeira spec construída, segundo o design.md)
validador/
├── __init__.py          # [NOVO] Marca o pacote
├── modelos.py           # [NOVO] Empresa (dataclass imutável), compartilhada com a SPEC-002
└── brasilapi.py         # [NOVO] buscar_empresa(), CnpjNaoEncontrado, FalhaConsulta e as constantes de causa
tests/
└── test_brasilapi.py    # [NOVO] Um teste por critério de aceite, com requests.get simulado
```

**A combinar com a SPEC-002:** o validador importa `Empresa` de `validador.modelos` e as exceções de `validador.brasilapi`. ~~Antes de confirmar que o 404 é definitivo, conferir o corpo real desse 404 numa consulta manual.~~ **Resolvido em 17/12/2026:** numa consulta real com `99888777000100`, a BrasilAPI respondeu 404 com "não encontrado" na mensagem, e `buscar_empresa` lançou `CnpjNaoEncontrado` (evidência em `docs/revisao.md`).
