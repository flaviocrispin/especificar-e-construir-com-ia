# Especificação de Funcionalidade: Validação do Fornecedor

**ID:** SPEC-002  
**Status:** Pronto para revisão do trio  
**Domínio:** Homologação de fornecedores (regras de homologação)  
**Origem:** `docs/prd.md` (Histórias 1, 2, 3 e 5; Critérios 2.5, 4.1, 4.2 e 4.4)  
**Depende de:** SPEC-001 (consulta à Receita Federal)

## 1. Visão Geral e Objetivo
Decidir se um fornecedor está APTO, INAPTO ou NÃO VERIFICADO para homologação, a partir do CNPJ e do tipo de compra, listando todos os motivos de uma reprovação. Os tipos de compra e os ramos aceitos são mantidos pela equipe de compras, fora da ferramenta.

## 2. Por quê
Antes de comprar de uma empresa, a área de compras precisa confirmar que ela está regular. Hoje a equipe de homologação faz essa conferência à mão: consulta o CNPJ, verifica se a empresa está ativa, se não é recém-aberta e se atua no ramo do que vai ser comprado. O processo é repetitivo, sujeito a erro e nem sempre deixa registrado por que um fornecedor foi reprovado.

Com isso, a empresa corre dois riscos: aprovar um fornecedor irregular, por uma checagem esquecida, e reprovar sem conseguir explicar ao fornecedor o que ele precisa regularizar. Esta funcionalidade aplica sempre as mesmas checagens, do mesmo jeito, e devolve todos os motivos de uma reprovação de uma vez.

## 3. Jornada da Analista
1. A analista recebe o CNPJ de um fornecedor que a área de compras quer contratar.
2. Ela informa o CNPJ e escolhe o tipo de compra (por exemplo, Material de escritório).
3. Ela vê o resultado:
   * **APTO:** segue com a homologação e sabe qual ramo da empresa atendeu ao tipo de compra.
   * **INAPTO:** repassa ao fornecedor todos os motivos listados, para que ele regularize tudo de uma vez.
   * **NÃO VERIFICADO:** sabe que o fornecedor não foi aprovado nem reprovado e tenta de novo mais tarde.
4. Se digitou o CNPJ errado, descobre na hora, sem esperar a consulta, e corrige.

## 4. Regras de Negócio
O CNPJ é conferido primeiro. Se for válido, as três regras seguintes são **todas** avaliadas, e cada uma que falhar gera um motivo, nesta ordem:

| Ordem | Regra | Passa quando | Motivo de reprovação (texto exato) |
| :--- | :--- | :--- | :--- |
| 0 | CNPJ válido | 14 dígitos, sem sequência repetida e com dígitos verificadores corretos | `CNPJ inválido` (encerra a validação, sem consultar a Receita Federal) |
| 1 | Situação cadastral | Situação igual a `ATIVA` | `Situação cadastral: <SITUAÇÃO> (exigido: ATIVA)` |
| 2 | Tempo de abertura | 180 dias corridos ou mais até a data da consulta, no horário de Brasília | `Empresa aberta há <N> dias (mínimo: 180 dias)` |
| 3 | Ramo da compra | CNAE principal ou pelo menos um CNAE secundário entre os ramos aceitos para o tipo de compra | `Nenhum CNAE da empresa atende ao tipo de compra <nome do tipo>` |

Com o CNPJ válido, a Receita Federal é consultada (SPEC-001), e o resultado da consulta decide o que acontece:

| Resultado da consulta (SPEC-001) | Decisão |
| :--- | :--- |
| Dados obtidos | As regras 1, 2 e 3 são aplicadas |
| CNPJ não encontrado | **INAPTO** com o único motivo `CNPJ não encontrado na Receita Federal`, sem razão social |
| Falha com causa | **NÃO VERIFICADO** com a causa exatamente como a SPEC-001 informou, sem motivos e sem razão social |

Se a Receita Federal informa uma data de abertura posterior à data da consulta, o dado é inconsistente: o resultado é **NÃO VERIFICADO**, e as regras 1, 2 e 3 não são aplicadas.

Resultado: **APTO** quando nenhuma regra falha (informa o CNAE que atendeu ao ramo e se é o principal ou um secundário); **INAPTO** quando ao menos uma regra falha (lista de 1 a 3 motivos), quando o CNPJ é inválido ou quando a Receita Federal confirma que o CNPJ não existe (um único motivo); **NÃO VERIFICADO** quando a consulta à Receita Federal falha ou a data de abertura é inconsistente.

Tipos de compra e ramos aceitos usados nos exemplos:

| Tipo de compra | CNAEs aceitos |
| :--- | :--- |
| Material de escritório | 4761-0/03, 4647-8/01 |
| Informática | 4751-2/01, 4651-6/01 |
| Limpeza | 4649-4/08, 8121-4/00 |

Em todos os critérios abaixo, a data da consulta é **10/12/2026**. Todos os dados são fictícios.

## 5. Histórias de Usuário e Critérios de Aceite

### US-01 — Fornecedor apto
**Como** analista de homologação,  
**Quero** saber quando um fornecedor atende a todas as regras,  
**Para** seguir com a homologação.

* **CA-01.1 (PRD 1.1):** **Dado** a empresa Tech Norte Informática Ltda, CNPJ `11.222.333/0001-81`, ATIVA, aberta em `13/06/2024`, CNAE principal `4751-2/01` e sem secundários, **Quando** for validada para o tipo Informática, **Então** o resultado é APTO, com a razão social, o CNPJ `11.222.333/0001-81`, o tipo Informática e o ramo atendido pelo CNAE principal `4751-2/01`.
* **CA-01.2 (PRD 1.2):** **Dado** a empresa Papelaria Horizonte Ltda, CNPJ `12.345.678/0001-95`, ATIVA, aberta em `14/07/2020`, CNAE principal `4789-0/99` e secundário `4647-8/01`, **Quando** for validada para o tipo Material de escritório, **Então** o resultado é APTO, com o ramo atendido pelo CNAE secundário `4647-8/01`.
* **CA-01.3 (PRD 1.3):** **Dado** a empresa Limpa Bem Serviços Ltda, CNPJ `33.444.555/0001-81`, ATIVA, aberta em `13/06/2026` (exatamente 180 dias), CNAE principal `8121-4/00`, **Quando** for validada para o tipo Limpeza, **Então** o resultado é APTO.
* **CA-01.4 (premissa "muitos dados"):** **Dado** a empresa Atacadista Multisetor Exemplo Ltda, CNPJ `13.579.246/0001-01`, ATIVA, aberta em `28/08/2023`, CNAE principal `4639-7/01` e 15 CNAEs secundários em que só o último (`4647-8/01`) está entre os ramos aceitos, **Quando** for validada para o tipo Material de escritório, **Então** o resultado é APTO, com o ramo atendido pelo CNAE secundário `4647-8/01`.

### US-02 — Todos os motivos de uma reprovação
**Como** analista de homologação,  
**Quero** ver todos os motivos de reprovação de uma vez,  
**Para** informar ao fornecedor tudo o que ele precisa regularizar.

* **CA-02.1 (PRD 2.1):** **Dado** a empresa Distribuidora Sul Ltda, CNPJ `77.888.999/0001-81`, situação `SUSPENSA`, aberta em `01/11/2022`, CNAE principal `4647-8/01`, **Quando** for validada para o tipo Material de escritório, **Então** o resultado é INAPTO com o único motivo `Situação cadastral: SUSPENSA (exigido: ATIVA)`. O mesmo vale para `INAPTA`, `BAIXADA` e `NULA`, com o nome da situação no motivo.
* **CA-02.2 (PRD 2.2):** **Dado** a empresa Nova Escrita Papelaria ME, CNPJ `55.666.777/0001-81`, ATIVA, aberta em `14/06/2026` (179 dias), CNAE principal `4761-0/03`, **Quando** for validada para o tipo Material de escritório, **Então** o resultado é INAPTO com o único motivo `Empresa aberta há 179 dias (mínimo: 180 dias)`.
* **CA-02.3 (PRD 2.3):** **Dado** a empresa Papelaria Horizonte Ltda do CA-01.2 (CNAEs `4789-0/99` e `4647-8/01`), **Quando** for validada para o tipo Informática, **Então** o resultado é INAPTO com o único motivo `Nenhum CNAE da empresa atende ao tipo de compra Informática`.
* **CA-02.4 (PRD 2.4):** **Dado** a empresa Comercial Vale Azul Ltda, CNPJ `45.987.321/0001-60`, situação `BAIXADA`, aberta em `11/09/2026` (90 dias), CNAE principal `4711-3/02` e sem secundários, **Quando** for validada para o tipo Informática, **Então** o resultado é INAPTO com estes três motivos, nesta ordem:
  1. `Situação cadastral: BAIXADA (exigido: ATIVA)`
  2. `Empresa aberta há 90 dias (mínimo: 180 dias)`
  3. `Nenhum CNAE da empresa atende ao tipo de compra Informática`
* **CA-02.5 (PRD 4.4):** **Dado** a empresa Comercial Vale Azul Ltda do CA-02.4, mas com a Receita Federal informando abertura em `11/12/2026`, um dia depois da data da consulta, **Quando** for validada para o tipo Informática, **Então** o resultado é NÃO VERIFICADO com a causa `Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta.` **E** nenhum motivo de reprovação é listado **E** nenhuma razão social.
* **CA-02.6 (PRD 4.4):** **Dado** a empresa Comercial Vale Azul Ltda do CA-02.4, mas com abertura em `10/12/2026`, o mesmo dia da consulta, **Quando** for validada para o tipo Informática, **Então** a data não é inconsistente **E** as regras são aplicadas, com o motivo `Empresa aberta há 0 dias (mínimo: 180 dias)` entre os motivos.

### US-03 — CNPJ conferido antes da consulta
**Como** analista de homologação,  
**Quero** ser avisada quando o CNPJ está errado,  
**Para** corrigir a entrada sem esperar uma consulta.

* **CA-03.1 (PRD 1.4):** **Dado** o CNPJ da Papelaria Horizonte Ltda escrito como `12.345.678/0001-95` e como `12345678000195`, **Quando** cada um for validado para o mesmo tipo de compra, **Então** os dois produzem o mesmo resultado.
* **CA-03.2 (PRD 3.1):** **Dado** o CNPJ `12.345.678/0001-00` (dígitos verificadores errados), **Quando** for validado, **Então** o resultado é INAPTO com o único motivo `CNPJ inválido` **E** a Receita Federal não é consultada.
* **CA-03.3 (PRD 3.2):** **Dado** o CNPJ `00000000000000`, **Quando** for validado, **Então** o resultado é INAPTO com o motivo `CNPJ inválido` **E** a Receita Federal não é consultada.
* **CA-03.4 (PRD 3.2):** **Dado** o CNPJ `1234567800019` (13 dígitos) ou `123456780001950` (15 dígitos), **Quando** for validado, **Então** o resultado é INAPTO com o motivo `CNPJ inválido` **E** a Receita Federal não é consultada.

### US-04 — Tipos de compra mantidos pela equipe de compras
**Como** responsável pela ferramenta,  
**Quero** que os tipos de compra e seus ramos aceitos sejam mantidos fora da ferramenta,  
**Para** ajustar as regras sem depender de uma nova versão.

* **CA-04.1 (PRD 5.1):** **Dado** que a equipe de compras cadastrou o tipo Limpeza com os ramos `4649-4/08` e `8121-4/00`, **Quando** um fornecedor for validado para o tipo Limpeza, **Então** o tipo é aceito e esses ramos são usados na regra de ramo.
* **CA-04.2 (PRD 5.2):** **Dado** um ramo cadastrado como `4761-0/03` e outro como `4761003`, **Quando** forem comparados com os CNAEs da empresa, **Então** os dois são tratados como o mesmo CNAE, porque a comparação considera só os dígitos.
* **CA-04.3 (PRD 5.3):** **Dado** que a lista de tipos de compra não existe ou está com erro, **Quando** uma validação for pedida, **Então** nenhuma validação é feita, a Receita Federal não é consultada **E** o problema na lista é informado, com o detalhe do que está errado.
* **CA-04.4 (PRD 3.3):** **Dado** um tipo de compra que não está na lista, como `moveis`, **Quando** uma validação for pedida, **Então** a validação não acontece, a Receita Federal não é consultada **E** é informado `Tipo de compra inválido`.

### US-05 — Decisão a partir do resultado da consulta
**Como** analista de homologação,  
**Quero** que só um CNPJ comprovadamente inexistente reprove o fornecedor, e que uma falha da consulta nunca decida por ele,  
**Para** reprovar com segurança e saber quando preciso tentar de novo.

* **CA-05.1 (PRD 2.5):** **Dado** o CNPJ `99.888.777/0001-00`, com dígitos verificadores válidos, **E** a Receita Federal confirmando que ele não existe (SPEC-001, CA-02.1), **Quando** for validado para o tipo Informática, **Então** o resultado é INAPTO com o único motivo `CNPJ não encontrado na Receita Federal`, o CNPJ `99.888.777/0001-00`, o tipo Informática **E** nenhuma razão social.
* **CA-05.2 (PRD 4.2):** **Dado** o CNPJ `44.333.222/0001-00` **E** a consulta à Receita Federal falhando com a causa `Limite de consultas à Receita Federal atingido. Aguarde alguns minutos.` (SPEC-001, CA-03.2), **Quando** for validado para o tipo Limpeza, **Então** o resultado é NÃO VERIFICADO com essa causa, sem nenhuma alteração no texto, **E** sem motivos de reprovação nem razão social.
* **CA-05.3 (PRD 4.1):** **Dado** o CNPJ `22.111.000/0001-00` **E** a consulta à Receita Federal falhando com a causa `A Receita Federal não respondeu corretamente (erro 503). Tente novamente.` (SPEC-001, CA-03.3), **Quando** for validado para o tipo Material de escritório, **Então** o resultado é NÃO VERIFICADO com essa causa, sem nenhuma alteração no texto, **E** nenhuma regra de homologação é aplicada.

## 6. Invariantes de Domínio
1. **Todas as regras avaliadas:** com CNPJ válido e data de abertura consistente, as regras 1, 2 e 3 são sempre avaliadas, mesmo que uma anterior já tenha falhado. Os motivos aparecem na ordem da tabela da seção 4.
2. **No máximo 3 motivos:** um INAPTO tem de 1 a 3 motivos. CNPJ inválido e CNPJ não encontrado geram um único motivo.
3. **Textos exatos:** os motivos usam exatamente os textos da seção 4, que são os do PRD. As causas de falha da consulta são repassadas exatamente como a SPEC-001 as informa.
4. **Falha técnica nunca decide:** só a confirmação da Receita Federal de que o CNPJ não existe reprova sem os dados da empresa. Qualquer falha da consulta ou dado inconsistente resulta em NÃO VERIFICADO, nunca APTO nem INAPTO.
5. **Comparação por dígitos:** CNPJ e CNAEs são comparados só pelos dígitos, com ou sem pontuação.
6. **Os CNAEs vêm da Receita Federal:** a validação confere o CNAE principal e todos os secundários da empresa, qualquer que seja a quantidade. A analista nunca informa CNAEs.

## 7. Pré-condições e Tratamento de Erros
* **Pré-condição:** a lista de tipos de compra está disponível e o tipo escolhido faz parte dela.
* **Lista de tipos com problema:** nenhuma validação é feita até a lista ser corrigida (CA-04.3).
* **Tipo inexistente:** a validação não acontece e é informado `Tipo de compra inválido` (CA-04.4).
* **Data de abertura no futuro:** resultado NÃO VERIFICADO, antes das regras 1 a 3 (CA-02.5 e CA-02.6).
* **CNPJ inválido não é erro técnico:** é um resultado INAPTO com o único motivo `CNPJ inválido`, sem consultar a Receita Federal.
* **CNPJ não encontrado:** resultado INAPTO com o único motivo `CNPJ não encontrado na Receita Federal` (CA-05.1).
* **Falha da consulta:** resultado NÃO VERIFICADO com a causa informada pela SPEC-001, sem aplicar as regras (CA-05.2 e CA-05.3).

## 8. Fora do Escopo (Restrições Negativas)
* **Não** consultar a Receita Federal nem definir as causas das falhas da consulta: isso é da SPEC-001. Esta spec só converte o resultado da consulta na decisão (seção 4).
* **Não** definir como o formulário e o resultado aparecem para a analista: isso é da SPEC-003.
* **Não** validar vários CNPJs de uma vez (validação em lote).
* **Não** aceitar CNAEs informados pela analista nem permitir editá-los.
* **Não** cadastrar tipos de compra pela ferramenta: eles são mantidos pela equipe de compras.
