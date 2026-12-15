# Especificação de Funcionalidade: Consulta de Dados Cadastrais na Receita Federal

**ID:** SPEC-002  
**Status:** Em revisão (ver Pendências)  
**Domínio:** Cadastro e Homologação de Fornecedores  
**Origem:** `docs/prd.md` (Critério 2.5 e História 4)

## 1. Visão Geral e Objetivo
Obter, a partir de um CNPJ válido, os dados cadastrais públicos da empresa na Receita Federal necessários para a homologação, ou explicar por que não foi possível obtê-los. A consulta precisa separar a **única resposta definitiva negativa** (o CNPJ não existe) de **qualquer falha técnica**, para que uma falha nunca aprove nem reprove um fornecedor (SPEC-001).

## 2. Regras de Negócio

### 2.1 Dados obtidos
| Dado | Obrigatório |
| :--- | :--- |
| Razão social (não vazia) | Sim |
| Situação cadastral | Sim |
| Data de abertura | Sim |
| CNAE principal | Sim |
| CNAEs secundários (todos, em qualquer quantidade; pode não haver nenhum) | Sim, mesmo que a lista seja vazia |

### 2.2 Resultados possíveis da consulta
| Resultado | Quando | Efeito na decisão (SPEC-001) |
| :--- | :--- | :--- |
| **Dados obtidos** | Todos os dados obrigatórios vieram válidos | Regras são aplicadas |
| **CNPJ não encontrado** | A Receita **confirma** que o CNPJ não existe | INAPTO |
| **Falha** (com causa) | Qualquer outro caso | NÃO VERIFICADO |

### 2.3 Causas de falha
| Situação | Causa |
| :--- | :--- |
| Sem resposta em 10 segundos | `Tempo limite atingido: a Receita Federal não respondeu em 10 segundos.` |
| Excesso de consultas | `Limite de consultas da API atingido. Aguarde alguns minutos.` |
| Serviço indisponível ou com erro | `A Receita Federal não respondeu corretamente (erro <código>). Tente novamente.` |
| Sem conexão | `Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente.` |
| Resposta ilegível | `A resposta da API não pôde ser lida.` |
| Dado obrigatório ausente ou mal formatado | `A resposta da API veio sem <informação>.` (ex.: `sem a data de abertura`) |

## 3. Histórias de Usuário e Critérios de Aceite

### US-01 — Obter os dados de uma empresa existente
**Como** analista de homologação,  
**Quero** que a ferramenta traga os dados cadastrais oficiais do fornecedor,  
**Para** que a decisão use a fonte pública da Receita, e não o que o fornecedor declarou.

* **CA-01.1:** **Dado** um CNPJ de uma empresa existente, **Quando** a consulta é feita, **Então** ela devolve razão social, situação, data de abertura, CNAE principal e todos os CNAEs secundários.
* **CA-01.2:** **Dado** uma empresa sem CNAEs secundários, **Quando** a consulta é feita, **Então** a lista de secundários vem vazia (e isso não é uma falha).

### US-02 — Distinguir CNPJ inexistente de falha
**Como** analista de homologação,  
**Quero** que só um CNPJ comprovadamente inexistente seja tratado como inexistente,  
**Para** não reprovar uma empresa por causa de um erro da fonte.

* **CA-02.1** (PRD 2.5): **Dado** um CNPJ válido que não existe, **Quando** a Receita confirma que ele não foi encontrado, **Então** a consulta informa **CNPJ não encontrado**.
* **CA-02.2:** **Dado** que a Receita responde "não encontrado" sem confirmar que o CNPJ não existe, **Quando** a consulta é feita, **Então** o resultado é **Falha**, e não CNPJ não encontrado.

### US-03 — Explicar por que a consulta falhou
**Como** analista de homologação,  
**Quero** saber a causa de uma consulta que não deu certo,  
**Para** decidir se tento de novo ou relato o problema.

* **CA-03.1** (PRD 4.1): **Dado** que a Receita está fora do ar ou responde com erro, **Quando** a consulta é feita, **Então** o resultado é Falha com a causa de serviço indisponível, incluindo o código do erro.
* **CA-03.2** (PRD 4.1): **Dado** que não há conexão com a Receita, **Quando** a consulta é feita, **Então** o resultado é Falha com a causa de conexão.
* **CA-03.3** (PRD 4.2): **Dado** que a Receita recusa por excesso de consultas, **Quando** a consulta é feita, **Então** o resultado é Falha com `Limite de consultas da API atingido. Aguarde alguns minutos.`
* **CA-03.4** (PRD 4.3): **Dado** que a resposta vem sem a situação, a data de abertura, os CNAEs ou a razão social, **Quando** a consulta é feita, **Então** o resultado é Falha indicando o dado que faltou.
* **CA-03.5** (PRD 4.5): **Dado** que a Receita não responde em 10 segundos, **Quando** a consulta é feita, **Então** o resultado é Falha com a causa de tempo limite e **nenhuma nova tentativa** é feita automaticamente.
* **CA-03.6:** **Dado** uma resposta que não pode ser lida, **Quando** a consulta é feita, **Então** o resultado é Falha com `A resposta da API não pôde ser lida.`

## 4. Invariantes de Domínio
1. **Nunca inventa dados:** um dado ausente nunca é preenchido com valor padrão.
2. **Uma tentativa por pedido:** cada consulta faz uma única chamada; repetir é decisão da analista (Tentar novamente, SPEC-004).
3. **Só CNPJ válido é consultado:** a consulta recebe sempre 14 dígitos já validados (SPEC-001).
4. **Privacidade:** dados de sócios que a Receita devolve nunca são exibidos, registrados ou guardados.
5. **Nada é guardado:** nenhuma resposta é armazenada ou reaproveitada.

## 5. Pré-condições e Tratamento de Erros
* **Pré-condição:** CNPJ com 14 dígitos e dígitos verificadores válidos.
* Toda situação que não seja "dados obtidos" ou "CNPJ não encontrado confirmado" resulta em **Falha com causa** (tabela 2.3). Nenhum erro escapa sem causa.

## 6. Fora do Escopo (Restrições Negativas)
* **Não** aplicar regras de homologação (SPEC-001).
* **Não** guardar cache das respostas.
* **Não** repetir a consulta automaticamente.
* **Não** consultar outras fontes (certidões, sanções, protestos) nem trocar de provedor automaticamente.

## 7. Pendências
* **Confirmar em consulta real** como a Receita (via BrasilAPI) confirma que um CNPJ não existe. Decide CA-02.1 e CA-02.2.
* **Validar** os textos propostos para serviço indisponível, sem conexão e resposta ilegível.
