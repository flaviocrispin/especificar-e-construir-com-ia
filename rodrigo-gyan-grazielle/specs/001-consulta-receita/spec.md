# Especificação de Funcionalidade: Consulta à Receita Federal

**ID:** SPEC-001  
**Status:** Pronto para revisão do trio  
**Domínio:** Homologação de fornecedores (dados cadastrais do fornecedor)  
**Origem:** `docs/prd.md` (Critério 2.5 e História 4)

## 1. Visão Geral e Objetivo
Obter, a partir do CNPJ do fornecedor, os dados cadastrais públicos da empresa na Receita Federal que a homologação precisa, ou explicar por que não foi possível obtê-los. A consulta separa a única resposta definitiva (o CNPJ não existe na Receita) de qualquer falha técnica, para que uma falha nunca aprove nem reprove um fornecedor.

## 2. Por quê
Para homologar um fornecedor, a equipe precisa conferir os dados oficiais da empresa na Receita Federal: situação cadastral, data de abertura e ramos de atividade (CNAEs). Hoje essa consulta é feita à mão, CNPJ por CNPJ, e copiar os dados de um lugar para outro abre espaço para erro.

Além disso, a consulta pode falhar: a Receita pode demorar, ficar fora do ar ou devolver dados incompletos. Se uma falha dessas fosse tratada como "fornecedor irregular", a empresa reprovaria um fornecedor regular; se fosse ignorada, poderia aprovar um irregular. Esta funcionalidade busca os dados oficiais automaticamente e, quando não consegue, diz exatamente por quê, sem decidir pelo fornecedor.

## 3. Jornada da Analista
1. A analista informa o CNPJ do fornecedor e o tipo de compra.
2. A ferramenta busca na Receita Federal os dados cadastrais da empresa, sem que a analista precise digitar nenhum deles.
3. Conforme a resposta da Receita:
   * **Dados obtidos:** as regras de homologação são aplicadas (SPEC-002).
   * **CNPJ não existe:** o fornecedor é reprovado com o motivo `CNPJ não encontrado na Receita Federal`.
   * **Falha na consulta:** a analista vê NÃO VERIFICADO com a causa, sabe que o fornecedor não foi aprovado nem reprovado e decide se tenta de novo agora ou mais tarde.

## 4. Regras de Negócio

### 4.1 Dados obtidos da Receita Federal
| Dado | Obrigatório |
| :--- | :--- |
| Razão social | Sim, não pode vir vazia |
| Situação cadastral | Sim |
| Data de abertura | Sim, numa data válida |
| CNAE principal | Sim |
| CNAEs secundários | Não: vêm todos, em qualquer quantidade, e a empresa pode não ter nenhum |

### 4.2 Resultados da consulta
| O que acontece na consulta | Resultado da consulta | Efeito na decisão (SPEC-002) | Causa ou motivo (texto exato) |
| :--- | :--- | :--- | :--- |
| A Receita devolve todos os dados obrigatórios | Dados obtidos | As regras são aplicadas | — |
| A Receita **confirma** que o CNPJ não existe | CNPJ não encontrado | INAPTO | Motivo: `CNPJ não encontrado na Receita Federal` |
| A Receita não responde em 10 segundos | Falha | NÃO VERIFICADO | `Tempo limite atingido: a Receita Federal não respondeu em 10 segundos.` |
| A Receita recusa a consulta por excesso de consultas | Falha | NÃO VERIFICADO | `Limite de consultas à Receita Federal atingido. Aguarde alguns minutos.` |
| A Receita está fora do ar, responde com erro ou diz "não encontrado" sem confirmar que o CNPJ não existe | Falha | NÃO VERIFICADO | `A Receita Federal não respondeu corretamente (erro <código>). Tente novamente.` |
| Não há conexão com a Receita | Falha | NÃO VERIFICADO | `Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente.` |
| A resposta da Receita não pode ser lida | Falha | NÃO VERIFICADO | `A resposta da Receita Federal não pôde ser lida.` |
| A resposta vem sem um dado obrigatório ou com um dado em formato inválido | Falha | NÃO VERIFICADO | `A resposta da Receita Federal veio sem <informação>.` (ex.: `sem a data de abertura`) |

`<informação>` é: `a razão social`, `a situação cadastral`, `a data de abertura` ou `os CNAEs` (CNAE principal ausente).  
`<código>` é o código de erro informado pela Receita, que a analista pode repassar a quem mantém a ferramenta.

Em todos os critérios abaixo, todos os dados são fictícios.

## 5. Histórias de Usuário e Critérios de Aceite

### US-01 — Dados do fornecedor obtidos da Receita Federal
**Como** analista de homologação,  
**Quero** que a ferramenta busque sozinha os dados oficiais do fornecedor,  
**Para** informar só o CNPJ e o tipo de compra, e a decisão usar a fonte oficial.

* **CA-01.1:** **Dado** que a Receita Federal informa, para o CNPJ `12.345.678/0001-95`, a razão social `PAPELARIA HORIZONTE LTDA`, a situação `ATIVA`, a abertura em `14/07/2020`, o CNAE principal `4789-0/99` e o secundário `4647-8/01`, **Quando** a consulta for feita, **Então** ela entrega exatamente esses dados.
* **CA-01.2:** **Dado** que a Receita Federal informa, para o CNPJ `11.222.333/0001-81`, uma empresa sem CNAEs secundários, **Quando** a consulta for feita, **Então** ela entrega os dados sem CNAEs secundários, **E** isso não é uma falha.
* **CA-01.3:** **Dado** que a Receita Federal informa, para o CNPJ `13.579.246/0001-01`, uma empresa com 15 CNAEs secundários, **Quando** a consulta for feita, **Então** ela entrega os 15 CNAEs secundários.

### US-02 — CNPJ que não existe na Receita
**Como** analista de homologação,  
**Quero** que só um CNPJ comprovadamente inexistente seja tratado como inexistente,  
**Para** reprovar com segurança, e nunca por causa de um erro da Receita.

* **CA-02.1 (PRD 2.5):** **Dado** o CNPJ `99.888.777/0001-00`, com dígitos verificadores válidos, **E** a Receita Federal confirmando que ele não existe, **Quando** a consulta for feita, **Então** ela informa CNPJ não encontrado, **E** o fornecedor é reprovado com o único motivo `CNPJ não encontrado na Receita Federal`, sem razão social.
* **CA-02.2:** **Dado** que a Receita Federal responde "não encontrado" sem confirmar que o CNPJ não existe, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `A Receita Federal não respondeu corretamente (erro 404). Tente novamente.`, **E** o fornecedor não é reprovado.

### US-03 — Falha técnica nunca decide pelo fornecedor
**Como** analista de homologação,  
**Quero** saber quando a ferramenta não conseguiu consultar a Receita, e por quê,  
**Para** não reprovar uma empresa regular nem aprovar uma irregular por falha técnica.

* **CA-03.1 (PRD 4.5):** **Dado** o CNPJ `22.111.000/0001-00` **E** a Receita Federal sem responder em 10 segundos, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `Tempo limite atingido: a Receita Federal não respondeu em 10 segundos.` **E** a Receita foi consultada uma única vez.
* **CA-03.2 (PRD 4.2):** **Dado** o CNPJ `44.333.222/0001-00` **E** a Receita Federal recusando a consulta por excesso de consultas, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `Limite de consultas à Receita Federal atingido. Aguarde alguns minutos.`
* **CA-03.3 (PRD 4.1):** **Dado** que a Receita Federal está fora do ar e informa o código de erro `503`, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `A Receita Federal não respondeu corretamente (erro 503). Tente novamente.`
* **CA-03.4 (PRD 4.1):** **Dado** que não há conexão com a Receita Federal, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `Não foi possível conectar à Receita Federal. Verifique a conexão e tente novamente.`
* **CA-03.5 (PRD 4.1):** **Dado** que a resposta da Receita Federal não pode ser lida, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `A resposta da Receita Federal não pôde ser lida.`

### US-04 — Resposta incompleta
**Como** analista de homologação,  
**Quero** saber qual informação veio faltando ou errada,  
**Para** relatar o problema e tentar de novo depois.

* **CA-04.1 (PRD 4.3):** **Dado** o CNPJ `66.555.444/0001-00` **E** a Receita Federal respondendo sem a data de abertura, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `A resposta da Receita Federal veio sem a data de abertura.`
* **CA-04.2 (PRD 4.3):** **Dado** que a Receita Federal responde com a razão social vazia, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `A resposta da Receita Federal veio sem a razão social.` O mesmo vale para a situação cadastral (`sem a situação cadastral`) e para o CNAE principal (`sem os CNAEs`).
* **CA-04.3 (PRD 4.3):** **Dado** que a Receita Federal responde com a data de abertura num formato que não é uma data válida, **Quando** a consulta for feita, **Então** ela informa Falha com a causa `A resposta da Receita Federal veio sem a data de abertura.`

## 6. Invariantes de Domínio
1. **Falha técnica nunca decide:** só a confirmação da Receita de que o CNPJ não existe vira CNPJ não encontrado. Qualquer outra situação sem todos os dados obrigatórios vira Falha, nunca dados da empresa.
2. **Causa sempre presente:** toda Falha traz uma das causas da tabela 4.2.
3. **Nunca inventa dados:** um dado ausente nunca é preenchido com um valor padrão.
4. **Uma tentativa por consulta:** a ferramenta nunca repete a consulta sozinha. Repetir é decisão da analista.
5. **Só CNPJ válido é consultado:** a Receita nunca é consultada com um CNPJ inválido (SPEC-002).
6. **Privacidade:** os nomes de sócios que a Receita devolve nunca são exibidos, registrados ou guardados. Nenhuma consulta é guardada.

## 7. Pré-condições e Tratamento de Erros
* **Pré-condição:** o CNPJ já foi conferido pela validação do fornecedor (SPEC-002): 14 dígitos, sem sequência repetida e com dígitos verificadores corretos.
* **Resultados:** a consulta sempre termina em um dos três resultados da tabela 4.2 (Dados obtidos, CNPJ não encontrado ou Falha com causa). A validação do fornecedor (SPEC-002) converte cada um na decisão.

## 8. Fora do Escopo (Restrições Negativas)
* **Não** aplicar as regras de homologação nem decidir APTO, INAPTO ou NÃO VERIFICADO: isso é da SPEC-002.
* **Não** conferir se a data de abertura está no futuro (PRD 4.4): a consulta entrega a data como a Receita informou, e a SPEC-002 a compara com a data de hoje.
* **Não** definir como o resultado aparece para a analista nem o botão Tentar novamente: isso é da SPEC-003.
* **Não** repetir a consulta automaticamente.
* **Não** guardar respostas da Receita para reaproveitar em outra consulta.
* **Não** consultar outras fontes, como certidões, sanções ou protestos.

## 9. Pendências
* Registrar no PRD as três causas que ainda não estão lá: erro da Receita (`erro <código>`), sem conexão e resposta ilegível.
