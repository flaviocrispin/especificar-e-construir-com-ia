# Especificação de Funcionalidade: Tela de Validação

**ID:** SPEC-003  
**Status:** Pronto para revisão do trio  
**Domínio:** Homologação de fornecedores (o que a analista vê e faz)  
**Origem:** `docs/prd.md` (Critérios 1.5, 3.3, 3.4, 4.1 e 5.3; seção Interação e design) e protótipo em `docs/prototipo/`  
**Depende de:** SPEC-001 (consulta à Receita Federal) e SPEC-002 (validação do fornecedor)

## 1. Visão Geral e Objetivo
Permitir que a analista de homologação informe um CNPJ e um tipo de compra e entenda, numa única tela, se o fornecedor está APTO, INAPTO ou NÃO VERIFICADO, o que fazer em seguida e, quando houver, todos os motivos ou a causa. A tela também avisa na hora quando falta alguma informação e quando a ferramenta não pode validar.

## 2. Por quê
A decisão só ajuda se a analista conseguir lê-la sem dúvida e agir em seguida. Hoje, quando a conferência é feita à mão, o resultado fica espalhado entre consultas e anotações, e a analista nem sempre tem à mão os motivos para repassar ao fornecedor.

Há também o risco de má leitura: confundir "não foi possível verificar" com "reprovado", ou achar que a consulta terminou quando ainda está em andamento. Esta funcionalidade mostra cada situação de um jeito inconfundível, com o status sempre escrito, um resumo do que fazer e os textos exatos da validação, e se adapta a telas largas e estreitas.

## 3. Jornada da Analista
1. A analista abre a ferramenta e vê o formulário: campo CNPJ, lista de tipos de compra e botão Validar.
2. Ela digita o CNPJ, escolhe o tipo de compra pelo nome (por exemplo, Informática) e clica em Validar.
3. Enquanto a Receita Federal é consultada, ela vê que a consulta está em andamento e não consegue enviar de novo.
4. Ela lê o resultado abaixo do formulário:
   * **APTO:** segue com a homologação e vê qual CNAE atendeu ao ramo.
   * **INAPTO:** copia os motivos numerados e repassa ao fornecedor.
   * **NÃO VERIFICADO:** lê a causa e, quando quiser, clica em Tentar novamente.
5. Se esqueceu um campo, vê o aviso abaixo dele, corrige e valida de novo.

## 4. Regras de Negócio

### 4.1 Estados da área de resultado
| Estado | Quando aparece | O que a analista vê |
| :--- | :--- | :--- |
| Inicial | Antes da primeira validação | `O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos.` |
| Consultando | Depois de clicar em Validar, até a resposta | `Consultando a Receita Federal...`, com o botão Validar desativado |
| APTO | A validação aprovou (SPEC-002) | Cartão APTO (seção 4.2) |
| INAPTO | A validação reprovou (SPEC-002) | Cartão INAPTO (seção 4.2) |
| NÃO VERIFICADO | A consulta falhou ou a data de abertura é inconsistente (SPEC-001 e SPEC-002) | Cartão NÃO VERIFICADO (seção 4.2) |
| Campos a corrigir | Validar com CNPJ vazio, sem tipo ou com tipo inválido | `Nenhuma consulta foi feita. Corrija os campos acima.` |
| Validação indisponível | A lista de tipos de compra não existe ou está com erro | `Validação indisponível até o arquivo ser corrigido.` |

### 4.2 Conteúdo de cada cartão de resultado
| Cartão | Resumo (texto exato) | Linhas mostradas |
| :--- | :--- | :--- |
| APTO | `Pode seguir com a homologação.` | Razão social, CNPJ (formatado), Tipo de compra (nome) e `Ramo atendido por` com `CNAE principal <código>` ou `CNAE secundário <código>` |
| INAPTO | `<N> motivos — informe todos ao fornecedor.` (2 ou 3 motivos) ou `1 motivo — informe ao fornecedor.` | Razão social (só quando conhecida), CNPJ e Tipo de compra; título `Motivos` e a lista numerada, com os textos da SPEC-001 e da SPEC-002 |
| NÃO VERIFICADO | `O fornecedor não foi aprovado nem reprovado.` | Causa, CNPJ e Tipo de compra, sem razão social; botão `Tentar novamente` |

* O status (APTO, INAPTO ou NÃO VERIFICADO) aparece sempre escrito no topo do cartão. A cor é só apoio.
* No CNPJ inválido e no CNPJ não encontrado não há razão social. No CNPJ inválido, a linha CNPJ mostra os dígitos digitados, formatados quando são 14.
* Mesmo que a empresa tenha muitos CNAEs, o cartão APTO mostra só o CNAE que atendeu ao ramo.

### 4.3 Mensagens dos campos (texto exato)
| Situação | Mensagem abaixo do campo |
| :--- | :--- |
| CNPJ vazio | `Informe o CNPJ` |
| Nenhum tipo escolhido | `Escolha o tipo de compra` |
| Tipo que não está na lista | `Tipo de compra inválido` |

### 4.4 Causas de NÃO VERIFICADO
Esta spec não define causas. A tela mostra a causa exatamente como a SPEC-001 (falhas da consulta) e a SPEC-002 (data de abertura inconsistente) a informam, sem nenhuma alteração.

### 4.5 Lista de tipos de compra
A lista mostra só o nome de cada tipo, sem os CNAEs aceitos (alternativa A, decidida no PRD), e começa com `Escolha um tipo`.

Em todos os critérios abaixo, a data da consulta é **10/12/2026**, os tipos de compra são Material de escritório, Informática e Limpeza, e todos os dados são fictícios. As empresas são as mesmas da SPEC-002.

## 5. Histórias de Usuário e Critérios de Aceite

### US-01 — Informar o fornecedor
**Como** analista de homologação,  
**Quero** informar o CNPJ e escolher o tipo de compra pelo nome,  
**Para** pedir a validação sem precisar conhecer códigos CNAE.

* **CA-01.1:** **Dado** que abri a ferramenta, **Quando** a tela carregar, **Então** vejo o título `Validar fornecedor`, o texto `Informe o CNPJ e o tipo de compra. A consulta usa dados públicos da Receita Federal.`, o campo CNPJ, a lista `Tipo de compra` com `Escolha um tipo`, o botão Validar **E** a área de resultado com `O resultado aparece aqui: APTO, INAPTO ou NÃO VERIFICADO, com os motivos.`
* **CA-01.2 (PRD 3.3):** **Dado** a lista de tipos com Material de escritório, Informática e Limpeza, **Quando** abro a lista de tipos de compra, **Então** vejo exatamente esses três nomes, **E** nenhum código CNAE aparece na lista.
* **CA-01.3 (PRD 1.5):** **Dado** que informei o CNPJ `11.222.333/0001-81` e o tipo Informática, **Quando** clico em Validar **E** a Receita Federal ainda não respondeu, **Então** vejo `Consultando a Receita Federal...` **E** o botão Validar fica desativado até o resultado aparecer.

### US-02 — Entender o resultado
**Como** analista de homologação,  
**Quero** ver o resultado com o status escrito, um resumo do que fazer e os dados do fornecedor,  
**Para** decidir o próximo passo sem dúvida.

* **CA-02.1 (PRD 1.1):** **Dado** a empresa Tech Norte Informática Ltda, CNPJ `11.222.333/0001-81`, apta para Informática pelo CNAE principal `4751-2/01` (SPEC-002, CA-01.1), **Quando** valido com o CNPJ `11222333000181` e o tipo Informática, **Então** vejo o cartão APTO com `Pode seguir com a homologação.`, a razão social, o CNPJ `11.222.333/0001-81`, o tipo `Informática` **E** `Ramo atendido por` com `CNAE principal 4751-2/01`.
* **CA-02.2 (PRD 1.2):** **Dado** a empresa Papelaria Horizonte Ltda, CNPJ `12.345.678/0001-95`, apta para Material de escritório pelo CNAE secundário `4647-8/01` (SPEC-002, CA-01.2), **Quando** valido com o tipo Material de escritório, **Então** vejo o cartão APTO com `Ramo atendido por` e `CNAE secundário 4647-8/01`.
* **CA-02.3 (PRD 2.4):** **Dado** a empresa Comercial Vale Azul Ltda, CNPJ `45.987.321/0001-60`, inapta para Informática com três motivos (SPEC-002, CA-02.4), **Quando** valido com o tipo Informática, **Então** vejo o cartão INAPTO com `3 motivos — informe todos ao fornecedor.` **E** o título `Motivos` com a lista numerada:
  1. `Situação cadastral: BAIXADA (exigido: ATIVA)`
  2. `Empresa aberta há 90 dias (mínimo: 180 dias)`
  3. `Nenhum CNAE da empresa atende ao tipo de compra Informática`
* **CA-02.4 (PRD 2.2):** **Dado** a empresa Nova Escrita Papelaria ME, CNPJ `55.666.777/0001-81`, inapta com um único motivo (SPEC-002, CA-02.2), **Quando** valido com o tipo Material de escritório, **Então** vejo o cartão INAPTO com `1 motivo — informe ao fornecedor.` **E** o motivo `Empresa aberta há 179 dias (mínimo: 180 dias)`.
* **CA-02.5 (PRD 2.5):** **Dado** o CNPJ `99.888.777/0001-00`, que a Receita Federal confirma não existir (SPEC-001, CA-02.1; SPEC-002, CA-05.1), **Quando** valido com o tipo Informática, **Então** vejo o cartão INAPTO com `1 motivo — informe ao fornecedor.`, o motivo `CNPJ não encontrado na Receita Federal`, o CNPJ `99.888.777/0001-00` e o tipo `Informática`, **E** nenhuma linha de razão social.
* **CA-02.6 (PRD 3.1):** **Dado** o CNPJ `12.345.678/0001-00`, com dígitos verificadores errados, **Quando** valido com o tipo Informática, **Então** vejo o cartão INAPTO com o motivo `CNPJ inválido` **E** a linha CNPJ mostra `12.345.678/0001-00`, sem razão social.
* **CA-02.7 (premissa "muitos dados"):** **Dado** a empresa Atacadista Multisetor Exemplo Ltda, CNPJ `13.579.246/0001-01`, com 15 CNAEs secundários e apta pelo último, `4647-8/01` (SPEC-002, CA-01.4), **Quando** valido com o tipo Material de escritório, **Então** o cartão APTO mostra uma única linha `Ramo atendido por`, com `CNAE secundário 4647-8/01`, **E** nenhum outro CNAE da empresa aparece.

### US-03 — Corrigir a entrada antes da consulta
**Como** analista de homologação,  
**Quero** ser avisada na hora quando falta uma informação,  
**Para** corrigir sem esperar uma consulta.

* **CA-03.1 (PRD 3.4):** **Dado** o campo CNPJ vazio e o tipo Informática escolhido, **Quando** clico em Validar, **Então** vejo `Informe o CNPJ` abaixo do campo CNPJ, a área de resultado mostra `Nenhuma consulta foi feita. Corrija os campos acima.` **E** a Receita Federal não é consultada.
* **CA-03.2 (PRD 3.4):** **Dado** o CNPJ `11.222.333/0001-81` e nenhum tipo escolhido, **Quando** clico em Validar, **Então** vejo `Escolha o tipo de compra` abaixo da lista **E** a Receita Federal não é consultada.
* **CA-03.3 (PRD 3.4):** **Dado** o CNPJ vazio e nenhum tipo escolhido, **Quando** clico em Validar, **Então** vejo as duas mensagens, cada uma abaixo do seu campo.
* **CA-03.4 (PRD 3.4):** **Dado** que o cartão APTO da Tech Norte Informática Ltda está na tela, **Quando** apago o CNPJ e clico em Validar, **Então** o cartão APTO some **E** a área de resultado mostra `Nenhuma consulta foi feita. Corrija os campos acima.`
* **CA-03.5 (PRD 3.3):** **Dado** que a ferramenta recebe um pedido com o tipo `moveis`, que não está na lista, **Quando** a validação for pedida, **Então** vejo `Tipo de compra inválido` abaixo da lista **E** a Receita Federal não é consultada.
* **CA-03.6:** **Dado** que o cartão APTO da Tech Norte Informática Ltda está na tela, **Quando** troco o CNPJ ou o tipo de compra **sem** clicar em Validar, **Então** o cartão APTO continua na tela até eu clicar em Validar de novo.

### US-04 — Saber quando não foi possível verificar
**Como** analista de homologação,  
**Quero** entender por que a ferramenta não conseguiu verificar o fornecedor e poder tentar de novo,  
**Para** não confundir uma falha técnica com uma reprovação.

* **CA-04.1 (PRD 4.5):** **Dado** o CNPJ `22.111.000/0001-00` **E** a Receita Federal sem responder em 10 segundos (SPEC-001, CA-03.1), **Quando** valido com o tipo Informática, **Então** vejo o cartão NÃO VERIFICADO com `O fornecedor não foi aprovado nem reprovado.`, a causa `Tempo limite atingido: a Receita Federal não respondeu em 10 segundos.`, o CNPJ `22.111.000/0001-00`, o tipo `Informática`, o botão `Tentar novamente` **E** nenhuma linha de razão social.
* **CA-04.2 (PRD 4.1):** **Dado** o cartão NÃO VERIFICADO do CA-04.1 na tela **E** a Receita Federal respondendo normalmente na nova tentativa, **Quando** clico em `Tentar novamente`, **Então** a mesma validação é pedida de novo, com o mesmo CNPJ e o mesmo tipo, **E** vejo `Consultando a Receita Federal...` e, em seguida, o novo resultado.
* **CA-04.3 (PRD 4.1):** **Dado** que a Receita Federal está fora do ar e informa o erro `503` (SPEC-001, CA-03.3; SPEC-002, CA-05.3), **Quando** valido um CNPJ válido, **Então** a causa aparece exatamente como `A Receita Federal não respondeu corretamente (erro 503). Tente novamente.`, sem nenhuma alteração no texto.
* **CA-04.4 (PRD 4.4):** **Dado** a empresa Comercial Vale Azul Ltda com a Receita Federal informando abertura em `11/12/2026` (SPEC-002, CA-02.5), **Quando** valido com o tipo Informática, **Então** vejo o cartão NÃO VERIFICADO com a causa `Data de abertura inconsistente: a Receita Federal informou uma data posterior à consulta.`, exatamente como a SPEC-002 a informa, **E** nenhum motivo de reprovação.

### US-05 — Validação indisponível
**Como** analista de homologação,  
**Quero** saber quando a lista de tipos de compra está com problema,  
**Para** não pedir uma validação que não pode ser feita e avisar quem mantém a ferramenta.

* **CA-05.1 (PRD 5.3):** **Dado** que a lista de tipos de compra não existe ou está com erro, **Quando** abro a ferramenta, **Então** vejo o aviso `Não foi possível ler o arquivo de configuração` com o detalhe do problema, o formulário aparece desativado, a área de resultado mostra `Validação indisponível até o arquivo ser corrigido.` **E** nenhuma consulta pode ser pedida.

### US-06 — Janela estreita
**Como** analista de homologação,  
**Quero** que a tela se adapte a uma janela estreita, do tamanho de um celular,  
**Para** ler o resultado inteiro sem rolar para os lados.

* **CA-06.1:** **Dado** uma janela estreita, do tamanho de um celular, **Quando** abro a ferramenta, **Então** o campo CNPJ, a lista de tipos, o botão Validar e as linhas do resultado ficam em uma única coluna, **E** não é preciso rolar a tela para os lados.
* **CA-06.2:** **Dado** uma janela estreita, do tamanho de um celular, **E** um fornecedor com razão social de 70 caracteres e três motivos de reprovação, **Quando** vejo o cartão INAPTO, **Então** a razão social e cada motivo quebram linha dentro do cartão, sem nenhum texto cortado.

## 6. Invariantes de Domínio
1. **Status sempre escrito:** APTO, INAPTO e NÃO VERIFICADO aparecem sempre por extenso; a cor nunca é a única indicação.
2. **Textos sem reescrita:** motivos e causas aparecem exatamente como a SPEC-001 e a SPEC-002 os definem.
3. **Nenhuma consulta com campo a corrigir:** com CNPJ vazio, sem tipo ou com tipo inválido, a Receita Federal nunca é consultada.
4. **Uma consulta por vez:** enquanto a consulta está em andamento, a analista não consegue pedir outra.
5. **Tentar novamente só no NÃO VERIFICADO:** o botão não aparece nos cartões APTO e INAPTO e repete sempre o mesmo CNPJ e o mesmo tipo.
6. **Um resultado na tela:** só o resultado da última validação aparece; ele continua até a próxima validação.
7. **Privacidade:** nomes de sócios nunca aparecem na tela.
8. **Só o CNAE do ramo:** os CNAEs da empresa que não atenderam ao ramo nunca aparecem na tela.

## 7. Pré-condições e Tratamento de Erros
* **Pré-condição:** a lista de tipos de compra está disponível; sem ela, a tela fica no estado Validação indisponível (CA-05.1).
* **CNPJ vazio, sem tipo ou tipo inválido:** aviso abaixo do campo, sem consulta (US-03).
* **Falha técnica:** cartão NÃO VERIFICADO com a causa e o botão Tentar novamente (US-04).
* **CNPJ inválido:** não é erro de campo; é um resultado INAPTO com o motivo `CNPJ inválido` (CA-02.6).

## 8. Fora do Escopo (Restrições Negativas)
* **Não** decidir APTO, INAPTO ou NÃO VERIFICADO: isso é da SPEC-002.
* **Não** consultar a Receita Federal nem definir as causas de falha: isso é da SPEC-001.
* **Não** mostrar os CNAEs aceitos na lista de tipos de compra (alternativa B, descartada no MVP).
* **Não** mostrar todos os CNAEs da empresa nem permitir editá-los.
* **Não** validar vários CNPJs de uma vez.
* **Não** guardar, listar ou exportar validações anteriores.
* **Não** exigir login nem controlar acesso.
* **Não** oferecer aplicativo de celular nem acesso por outros aparelhos: a ferramenta só abre no computador da analista, e a tela apenas se adapta a janelas estreitas.