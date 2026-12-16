# Especificação de Funcionalidade: Validação do Fornecedor

**ID:** SPEC-002  
**Status:** Pronto para revisão do trio  
**Domínio:** Homologação de fornecedores (validação, configuração e regras de negócio)  
**Origem:** `docs/prd.md` (Histórias 1, 2, 3 e 5; Critério 4.4) e `docs/design.md` (componentes CNPJ, Configuração, Regras, Validador e Modelos)  
**Depende de:** SPEC-001 (consulta de dados cadastrais)

## 1. Visão Geral e Objetivo
Decidir se um fornecedor está APTO, INAPTO ou NÃO VERIFICADO para homologação a partir de um CNPJ e de um tipo de compra, lendo a configuração em TOML, aplicando as regras de negócio do PRD e listando todos os motivos de uma reprovação. Esta funcionalidade recebe a função de busca da empresa e a data de hoje por injeção de dependência e é testada com dublê e data fixa, sem rede e sem tela.

## 2. Regras de Negócio
O CNPJ é conferido primeiro. Se for válido, as três regras seguintes são **todas** avaliadas, e cada uma que falhar gera um motivo, nesta ordem:

| Ordem | Regra | Passa quando | Motivo de reprovação (texto exato) |
| :--- | :--- | :--- | :--- |
| 0 | CNPJ válido | 14 dígitos, sem sequência repetida e com dígitos verificadores corretos | `CNPJ inválido` (encerra a validação, sem buscar a empresa) |
| 1 | Situação cadastral | Situação igual a `ATIVA` | `Situação cadastral: <SITUAÇÃO> (exigido: ATIVA)` |
| 2 | Tempo de abertura | 180 dias corridos ou mais até a data da consulta, no fuso de Brasília | `Empresa aberta há <N> dias (mínimo: 180 dias)` |
| 3 | Ramo da compra | CNAE principal ou pelo menos um CNAE secundário na lista do tipo de compra | `Nenhum CNAE da empresa atende ao tipo de compra <nome de exibição do tipo>` |

Antes de aplicar as regras de aprovação/reprovação, se a empresa foi retornada pela consulta mas a data de abertura é posterior à data da consulta (no fuso `America/Sao_Paulo`), o resultado é **NÃO VERIFICADO** (dado inconsistente da fonte), sem aplicar as regras 1, 2 e 3.

Resultado: **APTO** quando nenhuma regra falha (informa o CNAE que atendeu ao ramo e se é o principal ou um secundário); **INAPTO** quando ao menos uma falha (lista de 1 a 3 motivos); **NÃO VERIFICADO** quando houver falha técnica da consulta ou data de abertura no futuro.

Tipos de compra do arquivo `tipos_compra.toml` usados nos exemplos:

| Chave | Nome de exibição | CNAEs aceitos |
| :--- | :--- | :--- |
| `material_escritorio` | Material de escritório | 4761-0/03, 4647-8/01 |
| `informatica` | Informática | 4751-2/01, 4651-6/01 |
| `limpeza` | Limpeza | 4649-4/08, 8121-4/00 |

Em todos os critérios abaixo, a data da consulta é **10/12/2026**. Todos os dados são fictícios.

## 3. Histórias de Usuário e Critérios de Aceite

### US-01 — Fornecedor apto
**Como** analista de homologação,  
**Quero** saber quando um fornecedor atende a todas as regras,  
**Para** seguir com a homologação.

* **CA-01.1 (PRD 1.1):** **Dado** a empresa Tech Norte Informática Ltda, CNPJ `11.222.333/0001-81`, ATIVA, aberta em `13/06/2024`, CNAE principal `4751-2/01` e sem secundários, **Quando** for validada para o tipo `informatica`, **Então** o resultado é APTO, com a razão social, o CNPJ `11.222.333/0001-81`, o tipo Informática e o ramo atendido pelo CNAE principal `4751-2/01`.
* **CA-01.2 (PRD 1.2):** **Dado** a empresa Papelaria Horizonte Ltda, CNPJ `12.345.678/0001-95`, ATIVA, aberta em `14/07/2020`, CNAE principal `4789-0/99` e secundário `4647-8/01`, **Quando** for validada para o tipo `material_escritorio`, **Então** o resultado é APTO, com o ramo atendido pelo CNAE secundário `4647-8/01`.
* **CA-01.3 (PRD 1.3):** **Dado** a empresa Limpa Bem Serviços Ltda, CNPJ `33.444.555/0001-81`, ATIVA, aberta em `13/06/2026` (exatamente 180 dias), CNAE principal `8121-4/00`, **Quando** for validada para o tipo `limpeza`, **Então** o resultado é APTO.
* **CA-01.4 (premissa "muitos dados"):** **Dado** a empresa Atacadista Multisetor Exemplo Ltda, CNPJ `13.579.246/0001-01`, ATIVA, aberta em `28/08/2023`, CNAE principal `4639-7/01` e 15 CNAEs secundários em que só o último (`4647-8/01`) está na lista do tipo, **Quando** for validada para o tipo `material_escritorio`, **Então** o resultado é APTO, com o ramo atendido pelo CNAE secundário `4647-8/01`.

### US-02 — Todos os motivos de uma reprovação
**Como** analista de homologação,  
**Quero** ver todos os motivos de reprovação de uma vez,  
**Para** informar ao fornecedor tudo o que ele precisa regularizar.

* **CA-02.1 (PRD 2.1):** **Dado** a empresa Distribuidora Sul Ltda, CNPJ `77.888.999/0001-81`, situação `SUSPENSA`, aberta em `01/11/2022`, CNAE principal `4647-8/01`, **Quando** for validada para o tipo `material_escritorio`, **Então** o resultado é INAPTO com o único motivo `Situação cadastral: SUSPENSA (exigido: ATIVA)`. O mesmo vale para `INAPTA`, `BAIXADA` e `NULA`, com o nome da situação no motivo.
* **CA-02.2 (PRD 2.2):** **Dado** a empresa Nova Escrita Papelaria ME, CNPJ `55.666.777/0001-81`, ATIVA, aberta em `14/06/2026` (179 dias), CNAE principal `4761-0/03`, **Quando** for validada para o tipo `material_escritorio`, **Então** o resultado é INAPTO com o único motivo `Empresa aberta há 179 dias (mínimo: 180 dias)`.
* **CA-02.3 (PRD 2.3):** **Dado** a empresa Papelaria Horizonte Ltda do CA-01.2 (CNAEs `4789-0/99` e `4647-8/01`), **Quando** for validada para o tipo `informatica`, **Então** o resultado é INAPTO com o único motivo `Nenhum CNAE da empresa atende ao tipo de compra Informática`.
* **CA-02.4 (PRD 2.4):** **Dado** a empresa Comercial Vale Azul Ltda, CNPJ `45.987.321/0001-60`, situação `BAIXADA`, aberta em `11/09/2026` (90 dias), CNAE principal `4711-3/02` e sem secundários, **Quando** for validada para o tipo `informatica`, **Então** o resultado é INAPTO com estes três motivos, nesta ordem:
  1. `Situação cadastral: BAIXADA (exigido: ATIVA)`
  2. `Empresa aberta há 90 dias (mínimo: 180 dias)`
  3. `Nenhum CNAE da empresa atende ao tipo de compra Informática`

### US-03 — CNPJ conferido antes da consulta
**Como** analista de homologação,  
**Quero** ser avisado quando o CNPJ está errado,  
**Para** corrigir a entrada sem esperar uma consulta.

* **CA-03.1 (PRD 1.4):** **Dado** o CNPJ escrito como `12.345.678/0001-95` e como `12345678000195`, **Quando** cada um for validado para o mesmo tipo e com a mesma empresa no dublê, **Então** os dois produzem o mesmo resultado.
* **CA-03.2 (PRD 3.1):** **Dado** o CNPJ `12.345.678/0001-00` (dígitos verificadores errados), **Quando** for validado, **Então** o resultado é INAPTO com o único motivo `CNPJ inválido` **E** a busca da empresa não é chamada.
* **CA-03.3 (PRD 3.2):** **Dado** o CNPJ `00000000000000`, **Quando** for validado, **Então** o resultado é INAPTO com o motivo `CNPJ inválido` **E** a busca da empresa não é chamada.
* **CA-03.4 (PRD 3.2):** **Dado** o CNPJ `1234567800019` (13 dígitos) ou `123456780001950` (15 dígitos), **Quando** for validado, **Então** o resultado é INAPTO com o motivo `CNPJ inválido` **E** a busca da empresa não é chamada.

### US-04 — Tipos de compra mantidos num arquivo
**Como** responsável pela ferramenta,  
**Quero** cadastrar tipos de compra e seus CNAEs num arquivo,  
**Para** ajustar as regras sem mexer no código.

* **CA-04.1 (PRD 5.1):** **Dado** um `tipos_compra.toml` com o tipo `[limpeza]`, `nome = "Limpeza"` e `cnaes = ["4649-4/08", "8121-4/00"]`, **Quando** a configuração for lida, **Então** o tipo `limpeza` é aceito, com o nome Limpeza e os CNAEs `4649408` e `8121400`, e é usado na regra de ramo.
* **CA-04.2 (PRD 5.2):** **Dado** um arquivo com o CNAE escrito como `4761-0/03` e outro com `4761003`, **Quando** cada um for lido, **Então** os dois produzem o mesmo CNAE normalizado `4761003`, e a comparação com os CNAEs da API considera só os dígitos.
* **CA-04.3 (PRD 5.3, detecção):** **Dado** que o `tipos_compra.toml` não existe no caminho configurado, **Quando** a configuração for lida, **Então** é sinalizado um erro de configuração que informa o arquivo ausente.
* **CA-04.4 (PRD 5.3, detecção):** **Dado** um `tipos_compra.toml` com um valor sem aspas na linha 12, **Quando** a configuração for lida, **Então** é sinalizado um erro de configuração que informa o arquivo, a linha 12 e o problema.

## 4. Invariantes de Domínio
1. **Todas as regras avaliadas:** com CNPJ válido, as regras 1, 2 e 3 são sempre avaliadas, mesmo que uma anterior já tenha falhado. Os motivos aparecem na ordem da tabela da seção 2.
2. **Textos exatos:** os motivos usam exatamente os textos da seção 2, que são os do PRD. Nenhuma outra camada os reescreve.
3. **Sem rede e sem relógio real:** a busca da empresa e a data de hoje entram por injeção de dependência. O padrão é a data atual no fuso `America/Sao_Paulo`, nunca o fuso da máquina.
4. **Comparação por dígitos:** CNPJ e CNAEs são comparados só pelos dígitos, com ou sem pontuação.
5. **Resultado imutável:** o resultado traz o status, os motivos e, no APTO, o CNAE que atendeu ao ramo e se é principal ou secundário. Depois de criado, não muda.
6. **Os CNAEs vêm da empresa:** a validação confere o CNAE principal e todos os secundários recebidos, qualquer que seja a quantidade. Quem chama a validação nunca informa CNAEs.

## 5. Pré-condições e Tratamento de Erros
* **Pré-condição:** a configuração foi lida com sucesso e o tipo de compra informado existe nela.
* **Erro de tipo inexistente:** se o tipo não existir (ex.: `moveis`), a validação não chama a busca da empresa e sinaliza `Tipo de compra inválido`.
* **Erro de configuração:** arquivo ausente ou mal formatado sinaliza erro de configuração com o detalhe (arquivo, linha e problema, quando houver). Nenhuma validação ou consulta é feita enquanto a configuração não for lida com sucesso.
* **Data de abertura no futuro:** resulta em `NÃO VERIFICADO` antes da avaliação das regras 1 a 3.
* **CNPJ inválido não é erro técnico:** é um resultado `INAPTO` com o único motivo `CNPJ inválido`, sem chamar a busca da empresa.

## 6. Fora do Escopo (Restrições Negativas)
* **Não** fazer chamadas HTTP diretas à BrasilAPI nem definir detalhes de transporte/HTTP: a consulta e o tratamento de respostas/falhas da API ficam na SPEC-001.
* **Não** criar telas, rotas Flask, templates ou mensagens de formulário: isso é da SPEC-003.
* **Não** validar vários CNPJs de uma vez (validação em lote).
* **Não** aceitar CNAEs informados pela analista nem permitir editá-los.
* **Não** cadastrar tipos de compra pela ferramenta: eles vêm só do arquivo.
