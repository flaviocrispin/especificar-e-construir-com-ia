# Design: Validador de fornecedores para homologação

> Mini design doc, para ler ao lado do PRD (`prd.md`). Independente de linguagem: a escolha da linguagem e das bibliotecas fica em aberto.

## Contexto e escopo

Ferramenta de linha de comando que recebe um CNPJ e um tipo de compra,
consulta a BrasilAPI e aplica as regras de homologação descritas no PRD.
Este documento define os componentes, o fluxo de dados e como as perguntas
em aberto do PRD são resolvidas na implementação.

## Objetivos

- Regras de negócio como funções puras, testáveis sem rede e sem relógio real.
- Um único ponto de contato com a API, fácil de trocar por outro provedor ou por um dublê nos testes.
- Poucas dependências externas: só um cliente HTTP e um leitor de TOML, se a linguagem não os trouxer de fábrica.

## Não objetivos

- Abstração genérica para vários provedores de dados ao mesmo tempo.
- Empacotamento e distribuição (instalador, gerenciador de pacotes).
- Desempenho além de uma consulta por execução.

## Design

**Componentes:**

| Componente | Responsabilidade |
|---|---|
| CLI | Lê os argumentos (CNPJ, tipo de compra, `--config`, `--verbose`), chama o orquestrador, imprime o resultado, define o código de saída |
| CNPJ | Normaliza (só dígitos) e valida tamanho, sequência repetida e dígitos verificadores |
| Configuração | Lê `tipos_compra.toml` e devolve um mapa tipo → conjunto de CNAEs normalizados em 7 dígitos |
| Cliente BrasilAPI | `buscar_empresa(cnpj) → Empresa`; traduz HTTP e JSON em objetos e erros do domínio |
| Regras | Uma função por regra: `(empresa, cnaes_aceitos, hoje) → avaliação`. A avaliação traz um motivo de reprovação ou indica que a regra passou. A regra de ramo informa também qual CNAE casou (principal ou secundário) |
| Validador | Orquestra: valida CNPJ, busca empresa, confere se a data de abertura é consistente, roda **todas** as regras, monta o resultado |
| Modelos | `Empresa` (inclui a razão social), `Motivo`, `Resultado` (estruturas imutáveis; carrega o status, os motivos, a causa técnica no NÃO VERIFICADO e o CNAE que atendeu ao ramo no APTO) e `Status` (APTO, INAPTO, NÃO VERIFICADO) |

**Fluxo:**

```
CLI → Configuração ──(tipo desconhecido)──→ erro de uso
    → CNPJ ─────────(inválido)────────────→ INAPTO, sem rede
    → Cliente BrasilAPI
         ├─ 404 confirmando CNPJ inexistente ──→ INAPTO
         └─ qualquer outra falha ──────────────→ NÃO VERIFICADO
    → Validador: data de abertura no futuro ──→ NÃO VERIFICADO
    → Regras (todas) → APTO ou INAPTO com lista de motivos
```

**Tratamento de falhas da API:** só um 404 cujo corpo confirma que o CNPJ não
existe vira INAPTO. O formato exato desse corpo será conferido em consultas
reais, como pede a pergunta em aberto do PRD. Todas as outras falhas viram
NÃO VERIFICADO, com a causa técnica: 404 sem essa confirmação, outros 4xx,
5xx, 429, timeout, falha de rede ou DNS, erro de certificado TLS, corpo que
não é JSON válido e JSON incompleto. A data de abertura no futuro é conferida
pelo Validador, e não pelo cliente, porque só ele conhece a data de hoje. Esse
NÃO VERIFICADO tem prioridade sobre INAPTO: nesse caso nenhuma regra é aplicada.

**Contrato com a BrasilAPI** (`GET https://brasilapi.com.br/api/cnpj/v1/{cnpj}`):
`descricao_situacao_cadastral` → situação; `data_inicio_atividade` (ISO) →
data de abertura; `razao_social` → razão social; `cnae_fiscal` + `cnaes_secundarios[].codigo` → conjunto de
CNAEs. Códigos `0` (sem secundários) são descartados. Qualquer campo ausente
ou mal formatado, inclusive a razão social vazia, gera um erro de "dados
incompletos", que vira NÃO VERIFICADO.

**Uso e configuração:**

```
validar-fornecedor <cnpj> <tipo_compra> [--config <caminho>] [--verbose]
```

Sem `--config`, a ferramenta procura `tipos_compra.toml` no diretório onde o
comando é executado. Se o arquivo não existe nesse local, ou no caminho
informado em `--config`, é erro de configuração (código de saída 2).

**Formato da saída:** o exemplo do PRD vale quando a razão social é conhecida.
Quando o resultado é APTO, uma linha `Ramo atendido` informa o CNAE que casou e
se ele é o principal ou um secundário:

```
Fornecedor: EMPRESA EXEMPLO LTDA (12.345.678/0001-90)
Tipo de compra: material_escritorio
Resultado: APTO
Ramo atendido: CNAE 4761-0/03 (principal)
```

Quando não há razão social confiável (CNPJ inválido, CNPJ não encontrado e
NÃO VERIFICADO), a linha `Fornecedor` mostra só o CNPJ, formatado quando
possível e, no caso de CNPJ inválido, exatamente como foi digitado:

```
Fornecedor: 12.345.678/0001-90
Tipo de compra: informatica
Resultado: INAPTO
Motivos:
  - CNPJ não encontrado na Receita Federal
```

No NÃO VERIFICADO, a linha `Causa` descreve o problema em poucas palavras e a
última linha sugere tentar de novo:

```
Fornecedor: 12.345.678/0001-90
Tipo de compra: informatica
Resultado: NÃO VERIFICADO
Causa: tempo limite de 10 s atingido
Tente novamente mais tarde.
```

Nos erros de uso e de configuração (código de saída 2), a ferramenta imprime só
uma mensagem curta na saída de erro (`stderr`), sem as linhas `Fornecedor` e
`Resultado`. No tipo de compra desconhecido, a mensagem lista os tipos aceitos.

**Testabilidade:** o validador recebe por injeção de dependência a função
que busca a empresa e a data de hoje, com padrão para a implementação real
e o relógio do sistema, lido no fuso America/Sao_Paulo (horário de Brasília)
e não no fuso da máquina, para que a contagem dos 180 dias não mude conforme
onde a ferramenta roda. Os testes passam um dublê e uma data fixa. O
cliente HTTP é testado à parte com respostas HTTP simuladas.

**Decisões que respondem às perguntas em aberto do PRD** (já refletidas no PRD):

- API: BrasilAPI. Timeout de 10 s e **sem** nova tentativa automática no MVP.
- Códigos de saída: `0` APTO, `1` INAPTO, `2` erro de uso ou de configuração (convenção comum em CLIs), `3` NÃO VERIFICADO.
- Configuração em **TOML**. Exemplo: `[material_escritorio]` com `cnaes = ["4761-0/03", "4647-8/01"]`.
- Data de abertura no futuro: NÃO VERIFICADO (dado inconsistente da fonte), conferido pelo Validador antes das regras.

## Alternativas consideradas

- **ReceitaWS como provedor:** também gratuita e com campos parecidos, mas limita a 3 consultas por minuto e devolve HTTP 200 com `"status": "ERROR"` em falhas, o que complica distinguir 404 de erro técnico. Fica como substituta, trocando só o cliente da API.
- **Base pública da Receita baixada localmente (dados abertos do CNPJ):** sem dependência de rede nem limite de consultas, mas são dezenas de GB, atualizados mensalmente, e exigem uma etapa de importação. É desproporcional para uma CLI de consulta unitária.
- **Configuração em JSON em vez de TOML:** tem leitor nativo em praticamente toda linguagem, mas não aceita comentários (úteis para explicar cada CNAE) e é menos amigável para edição manual.
- **Regras com parada na primeira falha:** código mais simples, mas contraria a decisão do PRD de listar todos os motivos. A lista de funções independentes custa pouco a mais.

## Preocupações transversais

- **Segurança:** a URL só é montada depois que o CNPJ foi reduzido a 14 dígitos validados, o que impede injeção de caminho ou parâmetros. Usa só HTTPS com verificação de certificado ativada. Não há segredos nem chaves. O arquivo de configuração é só lido como dados, nunca interpretado como código.
- **Privacidade:** os dados são públicos, mas a resposta da API inclui o quadro societário (nomes de sócios). A ferramenta não imprime, não registra em log e não grava esses campos, e não persiste nenhuma consulta. O `User-Agent` é genérico, sem dados de quem consulta.
- **Observabilidade:** a opção `--verbose` envia à saída de erro (`stderr`) a URL consultada, o status HTTP e o tempo de resposta, nunca o corpo da resposta. Toda saída NÃO VERIFICADO inclui a causa técnica (timeout, falha de rede, status HTTP, campo ausente ou data de abertura inconsistente), para que a pessoa possa relatar o problema. Os códigos de saída permitem que um script detecte falhas sem ler o texto.
