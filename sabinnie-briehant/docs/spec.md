# Spec — Score de Aderência de Prospects

**Projeto:** Radar de Aderência de Prospects com IA · **Dupla:** Sabinnie e Briehant · **Data:** 16/12/2026
**Origem:** `docs/prd.md` e decisão da pergunta em aberto 4 (alternativa A, score parcial) · **Princípios:** `docs/constituicao.md`

> Esta spec descreve **o que** a funcionalidade faz e **como verificar**. Não contém decisões técnicas.
> Nesta versão as empresas vêm de uma **lista fixa de demonstração**. Parte dos casos reproduz padrões observados em registros reais da Receita Federal (CNAE, situação cadastral, UF e data de abertura), mas **CNPJ e nome são sempre fictícios**. A análise contextual de cada empresa também já vem registrada nessa lista.

---

## 1. Visão Geral e Objetivo (Por quê)

O time comercial (SDR, executivo de contas e gestor) prioriza prospects no CRM, em planilhas e por intuição. O critério muda de vendedor para vendedor e a triagem é lenta.

A funcionalidade calcula, para cada empresa, um **Score de Aderência de 0 a 100** a uma plataforma Source-to-Pay, com **regras fixas sobre dados públicos** e **explicação de cada ponto**. Com isso:

- todo o time prioriza pelo **mesmo critério**;
- qualquer pessoa consegue **conferir** de onde veio cada ponto;
- empresas inaptas para abordagem (não ativas ou com cadastro incompleto) **não disputam** o ranking.

**Sucesso nesta versão:** dada a lista de demonstração e uma data de referência, o ranking, as faixas e a composição de cada score batem exatamente com os exemplos desta spec.

## 2. Regras de Negócio e Faixas de Pontuação

### 2.1 Ordem de avaliação de cada empresa

0. **Busca por filtros (2.8):** só entram as empresas que atendem aos filtros informados.
1. **Gatekeeper cadastral:** situação cadastral diferente de **ATIVA** → empresa **descartada por situação**. Não é pontuada nem ranqueada.
2. **Cadastro completo:** sem **porte**, **capital social** (ausente ou R$ 0,00) ou **data de abertura** (ausente ou posterior à data de referência) → o item correspondente vale 0 na composição exibida e a empresa é **descartada por dados incompletos**, indo para a lista **"dados incompletos a revisar"** com o que faltou. Não é ranqueada.
3. **Score objetivo** (0 a 70) e **score contextual** (0 a 30).
4. **Faixa** e **posição no ranking**.

### 2.2 Score de aderência

**Score de aderência (0 a 100) = Score objetivo (0 a 70) + Score contextual (0 a 30).** Todos os pontos são números inteiros.

### 2.3 Score objetivo (70 pontos) — fonte: Receita Federal, cadastro CNPJ

**R1. Aderência do CNAE (até 30).** O enquadramento usa os **2 primeiros dígitos** do CNAE (divisão). Exceção: Jurídico usa os **3 primeiros** (`691`).

| Segmento | Divisões CNAE | Pontos |
|---|---|---|
| Manufatura | 10 a 33 | 30 |
| Distribuição (atacado) | 46 | 30 |
| Varejo | 47 | 30 |
| Saúde | 86, 87 | 30 |
| Serviços | 70 a 82 | 30 |
| Construção | 41 a 43 | 22 |
| Agronegócio | 01 a 03 | 22 |
| Logística | 49 a 53 | 15 |
| Serviços Financeiros | 64 a 66 | 15 |
| Jurídico | 691 | 15 |
| Educacional | 85 | 15 |
| Hotelaria | 55 | 15 |
| Qualquer outro | — | 0 |

- O CNAE principal vale os pontos do seu segmento.
- Cada CNAE secundário vale **metade** dos pontos do seu segmento, **arredondada para baixo** (30 → 15, 22 → 11, 15 → 7).
- O item vale o **maior** valor entre o principal e os secundários.

**R2. Capacidade financeira (até 25) = porte (até 15) + capital social (até 10).**

| Porte (Receita) | Pontos | | Capital social | Pontos |
|---|---|---|---|---|
| Demais (médio e grande) | 15 | | R$ 10.000.000,00 ou mais | 10 |
| EPP | 8 | | R$ 1.000.000,00 a R$ 9.999.999,99 | 7 |
| ME | 3 | | R$ 100.000,00 a R$ 999.999,99 | 4 |
| | | | Abaixo de R$ 100.000,00 | 1 |

**R3. Maturidade operacional (até 15).** Conta-se o número de **anos completos** entre a data de abertura e a **data de referência** do cálculo. A empresa completa o ano no dia do aniversário da abertura.

| Anos completos | Pontos |
|---|---|
| 10 ou mais | 15 |
| 5 a 9 | 10 |
| 2 a 4 | 5 |
| 0 a 1 | 0 |

### 2.4 Score contextual (30 pontos) — fonte: análise contextual (IA)

**R4.** Cada empresa pode trazer uma **análise contextual registrada** com: pontos, tópicos de justificativa e alertas de atenção. A análise só é **aceita** se:

- os pontos forem um número inteiro de 0 a 30;
- houver de 2 a 5 tópicos de justificativa;
- houver no máximo 3 alertas.

**R5.** Sem análise, ou com análise recusada, a empresa recebe o selo **"análise da IA pendente"**, o score contextual conta como 0 e o score de aderência é o **score objetivo apenas (máximo 70)**. A faixa e a posição usam esse valor (alternativa A).

**R6.** A análise contextual **nunca altera** o score objetivo.

### 2.5 Faixas de aderência

| Score de aderência | Faixa |
|---|---|
| 0 a 49 | Baixa |
| 50 a 70 | Média |
| 71 a 100 | Alta |

### 2.6 Ranking

**R7.** Entram no ranking apenas empresas ativas e com cadastro completo. A ordem é:

1. maior score de aderência;
2. em empate, maior score objetivo;
3. persistindo o empate, maior capital social;
4. persistindo o empate, menor CNPJ.

### 2.7 Explicação exibida

**R8.** Para cada empresa ranqueada, a composição mostra:

- os pontos de cada item com a fonte: CNAE, porte, capital social e tempo de abertura, todos com a fonte "Receita Federal — cadastro CNPJ";
- o score contextual com a fonte "Análise contextual (IA)", os tópicos e os alertas, ou o selo "análise da IA pendente";
- o score objetivo, o score de aderência e a faixa.

**R9.** Os três scores aparecem com estes nomes e descrições:

| Nome | Descrição |
|---|---|
| Score objetivo (Receita) | "Calculado por regra fixa com dados públicos da Receita Federal. Mesmos dados, mesmo resultado." |
| Score contextual (IA) | "Avaliado pela IA comparando a atividade da empresa com a solução ofertada. Veja os tópicos e alertas." |
| Score de aderência | "Objetivo + contextual." |

### 2.8 Busca por filtros

Cada empresa da lista de demonstração tem **UF** e **município**. A **macrorregião** vem da UF:

| Macrorregião | UFs |
|---|---|
| Norte | AC, AM, AP, PA, RO, RR, TO |
| Nordeste | AL, BA, CE, MA, PB, PE, PI, RN, SE |
| Centro-Oeste | DF, GO, MS, MT |
| Sudeste | ES, MG, RJ, SP |
| Sul | PR, RS, SC |

**R10. Filtros.** Todos são opcionais. Filtro vazio ou "Todos/Todas" não restringe nada.

| Filtro | Aceita | Uma empresa atende quando… |
|---|---|---|
| Macrorregião | Uma das 5 macrorregiões | a UF dela pertence à macrorregião |
| UF | Uma ou várias siglas | a UF dela está entre as informadas |
| Município | Um nome | o município dela é o informado |
| Segmento ou CNAE | O nome de um segmento da tabela R1 **ou** um código CNAE, com ou sem máscara, de 2 a 7 dígitos | **Nome:** o CNAE principal ou algum secundário pertence ao segmento. **Código:** o CNAE principal ou algum secundário começa com os dígitos informados |
| Porte | Um ou vários portes | o porte dela está entre os informados |

Quando há mais de um filtro, a empresa precisa atender a **todos**.

**R11. Comparação tolerante.** Nomes, siglas e portes são comparados sem diferenciar maiúsculas de minúsculas, acentos e espaços extras. No código CNAE, pontos, hífens e barras são ignorados. Sinônimos de porte:

| Informado | Equivale a |
|---|---|
| MEI, ME, Micro, Microempresa | ME |
| EPP, Pequena | EPP |
| Demais, Médio, Grande, Médio e grande, Médio/Grande | Demais |

**R12. Coerência entre UF e macrorregião.** Se uma UF informada não pertence à macrorregião informada, **vale a UF**. A macrorregião deixa de filtrar e o resultado avisa: "UF DF pertence ao Centro-Oeste; macrorregião Sul desconsiderada".

**R13. Busca sem resultado: relaxamento com aviso.** Se nenhuma empresa dos filtros chegar ao **ranking**, os filtros são relaxados um a um, nesta ordem, até alguma chegar:

1. remove o município;
2. remove o porte;
3. troca as UFs pela(s) macrorregião(ões) delas;
4. remove a macrorregião;
5. troca o código CNAE pelo segmento a que ele pertence, se houver;
6. remove o segmento ou CNAE.

A cada passo aplicado, o resultado mostra um aviso, por exemplo: "Nenhuma empresa no ranking para município Campinas; filtro de município removido". O resultado também informa os **filtros efetivamente usados** e é marcado como **resultado aproximado**.

**Os dados das empresas nunca são alterados para combinar com o filtro.** UF, município, CNAE e porte exibidos são sempre os da empresa, e o score continua o mesmo.

**R14. Sem filtro.** Sem nenhum filtro, ou com todos em "Todos/Todas", entram todas as empresas da lista. Elas cobrem as 5 macrorregiões, todos os segmentos da tabela R1 e os 3 portes.

## 3. Jornadas e Histórias de Usuário com Critérios de Aceite

**Jornada principal.** O comercial abre o resultado da lista de demonstração:

0. se quiser, filtra por região, segmento ou CNAE e porte (HS8 a HS10);
1. vê quantas empresas foram descartadas por situação e quantas estão em "dados incompletos a revisar";
2. percorre o ranking por faixa;
3. abre a composição do score de uma empresa para preparar a abordagem.

### HS1 — Gatekeeper cadastral (PRD H2)
**Como** comercial, **quero** que empresas não ativas fiquem de fora, **para** não gastar tempo com quem não pode comprar.

- **Dado** uma empresa com situação "BAIXADA", "SUSPENSA", "INAPTA" ou "NULA", **quando** o resultado é gerado, **então** ela não aparece no ranking, não recebe score e o contador "N empresas descartadas (situação cadastral diferente de ATIVA)" a inclui.
- **Dado** uma empresa não ativa e com capital social ausente, **quando** o resultado é gerado, **então** ela conta só como descartada por situação, e não em "dados incompletos a revisar".
- **Dado** que nenhuma empresa é ativa, **quando** o resultado é gerado, **então** vejo "Nenhuma empresa ativa encontrada".

### HS2 — Score objetivo (PRD H3)
**Como** gestor comercial, **quero** um score objetivo por regra fixa, **para** que todo o time priorize pelo mesmo critério.

- **Dado** CNAE principal da divisão 22 (30), porte "Demais" (15), capital de R$ 12 mi (10) e 18 anos de abertura (15), **quando** o score é calculado, **então** o score objetivo é **70**.
- **Dado** porte ME (3), capital de R$ 50 mil (1), 3 anos de abertura (5) e CNAE principal de Hotelaria (15), **quando** o score é calculado, **então** o score objetivo é **24**.
- **Dado** CNAE principal fora da tabela e um secundário de Varejo, **quando** o score é calculado, **então** o item CNAE vale **15**.
- **Dado** CNAE principal fora da tabela e um secundário de Construção, **quando** o score é calculado, **então** o item CNAE vale **11**. Com secundário de Logística, vale **7**.
- **Dado** CNAE principal de Construção (22) e um secundário de Varejo (15), **quando** o score é calculado, **então** o item CNAE vale **22**.
- **Dado** CNAE principal 6911-7/01 (Jurídico), **quando** o score é calculado, **então** o item CNAE vale **15**. **Dado** CNAE principal 6920-6/01 (divisão 69, fora de `691`), **então** vale **0**.
- **Dado** capital de exatamente R$ 10.000.000,00, **então** o item capital vale **10**. Com R$ 9.999.999,99, vale **7**. Com R$ 100.000,00, vale **4**. Com R$ 99.999,99, vale **1**.
- **Dado** data de referência 16/12/2026 e abertura em 16/12/2016, **então** o item maturidade vale **15**. Com abertura em 17/12/2016, a empresa tem 9 anos completos e o item vale **10**.
- **Dado** os mesmos dados e a mesma data de referência, **quando** o score é calculado de novo, **então** o resultado é idêntico.

### HS3 — Score contextual e alternativa A (PRD H4)
**Como** executivo de contas, **quero** a análise contextual somada ao score, **para** não priorizar empresas que só parecem aderentes pelo CNAE.

- **Dado** score objetivo 70 e análise aceita com 24 pontos, **quando** o resultado é exibido, **então** o score de aderência é **94** e a faixa é **alta**.
- **Dado** uma análise com 31 pontos, ou com 1 tópico, ou com 4 alertas, **quando** ela é avaliada, **então** é recusada e a empresa fica com o selo "análise da IA pendente".
- **Dado** score objetivo 70 e nenhuma análise, **quando** o resultado é exibido, **então** o score de aderência é **70**, a faixa é **média** e a posição no ranking é calculada com 70.

### HS4 — Faixas sem ambiguidade (PRD H5)
- **Dado** score de aderência 49, **então** a faixa é "baixa".
- **Dado** 50 ou 70, **então** a faixa é "média".
- **Dado** 71, **então** a faixa é "alta".

### HS5 — Ranking ordenado e filtrável (PRD H6)
**Como** comercial, **quero** as empresas em ordem de aderência, **para** decidir quem abordar primeiro.

- **Dado** o resultado gerado, **quando** vejo o ranking, **então** as empresas aparecem em ordem decrescente de score de aderência, com faixa, score objetivo e score contextual em cada linha.
- **Dado** duas empresas com o mesmo score de aderência, **então** vem primeiro a de maior score objetivo e, persistindo o empate, a de maior capital social.
- **Dado** duas empresas com mesmo score de aderência, mesmo score objetivo e mesmo capital social, **então** vem primeiro a de menor CNPJ.
- **Dado** o ranking, **quando** filtro por uma faixa, **então** vejo só as empresas dessa faixa, na mesma ordem relativa.

### HS6 — Composição explicada (PRD H7)
**Como** executivo de contas, **quero** ver de onde veio cada ponto, **para** confiar no score e preparar o contato.

- **Dado** uma empresa ranqueada, **quando** abro a composição, **então** vejo os pontos de CNAE, porte, capital social e tempo de abertura, cada um com a fonte "Receita Federal — cadastro CNPJ", o score contextual com a fonte "Análise contextual (IA)", os tópicos e os alertas, e o total.
- **Dado** a composição aberta, **então** a soma dos itens exibidos é igual ao score de aderência exibido.
- **Dado** a composição aberta, **então** os três scores aparecem com os nomes e descrições da regra R9.

### HS7 — Dados incompletos a revisar (PRD H8, alterada)
**Como** comercial, **quero** saber quando um dado público veio faltando, **para** não confiar num score incompleto.

- **Dado** uma empresa ativa sem capital social, **quando** o resultado é gerado, **então** ela **não entra no ranking**, aparece em "dados incompletos a revisar" com "capital social não informado pela Receita" e o item capital aparece com 0.
- **Dado** uma empresa ativa sem data de abertura, ou sem porte, **então** acontece o mesmo, com o motivo correspondente.
- **Dado** uma empresa ativa sem capital e sem porte, **então** ela aparece uma única vez em "dados incompletos a revisar", com os dois motivos.
- **Dado** uma empresa ativa com capital social de R$ 0,00, **então** ela é tratada como sem capital social.
- **Dado** data de referência 16/12/2026 e abertura em 01/01/2027, **então** a empresa vai para "dados incompletos a revisar" com "data de abertura inválida".
- **Dado** uma empresa ativa sem nenhum CNAE, com porte, capital e data de abertura, **então** o item CNAE vale 0 e ela **continua** no ranking.

### HS8 — Buscar por região, segmento ou CNAE e porte (PRD H1, versão de demonstração)
**Como** SDR, **quero** filtrar os prospects por região, segmento ou CNAE e porte, **para** focar no meu território e no meu tipo de cliente.

- **Dado** o filtro macrorregião "Nordeste", **então** só aparecem empresas de AL, BA, CE, MA, PB, PE, PI, RN ou SE.
- **Dado** os filtros UF "SP" e "MG", **então** só aparecem empresas dessas duas UFs.
- **Dado** o filtro município "sao paulo" (minúsculo, sem acento), **então** aparecem as empresas de "São Paulo".
- **Dado** o filtro "Saúde", **então** só aparecem empresas com CNAE principal ou secundário nas divisões 86 ou 87.
- **Dado** o filtro "6201-5/01" ou "6201501", **então** aparecem as mesmas empresas: as que têm um CNAE começando por 6201501.
- **Dado** o filtro "47", **então** aparecem as empresas com algum CNAE na divisão 47.
- **Dado** o filtro de porte "MEI", **então** aparecem as empresas de porte ME. Com "Médio/Grande", aparecem as de porte Demais.
- **Dado** os filtros macrorregião "Sul" e UF "DF", **então** valem as empresas do DF e o resultado avisa que a macrorregião Sul foi desconsiderada.

### HS9 — Demonstração nunca termina vazia (relaxamento com aviso)
**Como** comercial em uma demonstração, **quero** sempre ver empresas parecidas com o que pedi, **para** não ficar com uma tela vazia, sabendo exatamente o que foi relaxado.

- **Dado** um município sem nenhuma empresa no ranking, mas com empresas na mesma UF, **então** o município é removido, aparecem as empresas da UF e o aviso diz qual filtro saiu.
- **Dado** uma combinação que só encontra empresas depois de relaxar mais de um filtro, **então** os avisos aparecem na ordem da R13, um por filtro relaxado.
- **Dado** qualquer combinação de filtros, **quando** a lista tem ao menos uma empresa ranqueável, **então** o ranking não fica vazio.
- **Dado** um resultado aproximado, **então** UF, município, CNAE, porte e score de cada empresa são exatamente os da empresa, sem nenhuma adaptação.
- **Dado** filtros que encontram empresas de imediato, **então** não há aviso e o resultado não é marcado como aproximado.

### HS10 — Sem filtro, um panorama variado
- **Dado** nenhum filtro, ou todos em "Todos/Todas", **então** o ranking traz empresas das 5 macrorregiões, de todos os segmentos da tabela R1 e dos 3 portes.

## 4. Invariantes de Domínio

1. Toda empresa da lista termina em **exatamente um** destes grupos: ranking, descartadas por situação ou dados incompletos a revisar.
2. Nenhuma empresa com situação diferente de ATIVA tem score.
3. Score objetivo de 0 a 70. Score contextual de 0 a 30. Score de aderência de 0 a 100. Todos inteiros.
4. Score de aderência = score objetivo + score contextual. A soma dos itens da composição é igual ao total exibido.
5. Cada item respeita o seu máximo: CNAE 30, porte 15, capital 10, maturidade 15.
6. Todo score de aderência cai em **uma única** faixa.
7. Empresa com "análise da IA pendente" tem score contextual 0 e **nunca** está na faixa alta.
8. Mesmos dados e mesma data de referência produzem o mesmo resultado: scores, faixas, ordem e grupos.
9. O ranking está sempre em ordem não crescente de score de aderência.
10. A busca nunca altera dados de empresa. O score de uma empresa é o mesmo com ou sem filtros.
11. Todo relaxamento de filtro é informado em um aviso. Sem aviso, todas as empresas exibidas atendem a todos os filtros informados.
12. Os mesmos filtros, a mesma lista e a mesma data de referência produzem os mesmos avisos e o mesmo ranking.

## 5. Pré-condições e Tratamento de Erros

| Situação | Comportamento esperado |
|---|---|
| Data de referência não informada | O cálculo não é feito e a mensagem diz que a data de referência é obrigatória. |
| Situação cadastral ausente | A empresa é tratada como não ativa e descartada por situação. |
| Porte, capital social ou data de abertura ausente | A empresa vai para "dados incompletos a revisar", com o motivo (HS7). |
| CNAE principal e secundários ausentes ou fora da tabela | O item CNAE vale 0 e a empresa segue normalmente. |
| Análise contextual fora das regras R4 | A análise é recusada e a empresa recebe o selo "análise da IA pendente" (R5). |
| Capital social igual a R$ 0,00 | Tratado como **ausente**: dados incompletos a revisar, com "capital social não informado pela Receita". |
| Data de abertura posterior à data de referência | Tratada como **inválida**, com o mesmo efeito de ausente: "data de abertura inválida". |
| Lista sem nenhuma empresa ativa | O sistema mostra "Nenhuma empresa ativa encontrada". |
| Macrorregião, UF, porte ou segmento não reconhecido | O filtro não encontra empresas e é relaxado pela R13, com aviso que cita o valor: "segmento 'Tecnologia' não reconhecido". |
| UF fora da macrorregião informada | Vale a UF, com aviso (R12). |

## 6. Fora do Escopo (Restrições Negativas)

Nesta versão a funcionalidade **não**:

- busca empresas reais: a busca por filtros (2.8) roda só sobre a lista de demonstração;
- adapta dados de empresa para combinar com um filtro;
- consulta dados reais de CNPJ nem bases públicas da Receita, e não usa fallback entre fontes;
- chama um modelo de IA: a análise contextual vem registrada na lista de demonstração;
- guarda histórico de buscas nem reaproveita análises por 30 dias (PRD H9);
- permite digitar ou cadastrar dados de empresa;
- usa métricas internas do prospect (volume de compras, pedidos por mês);
- pontua pelo QSA;
- integra com CRM nem envia notificações;
- tem login, perfis, tela de administração de pesos, ou importação em lote;
- mede conversão.
