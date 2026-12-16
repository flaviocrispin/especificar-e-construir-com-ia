# Radar de Aderência de Prospects com IA

## Objetivos

- Ajudar o time comercial a **encontrar, qualificar e priorizar** empresas com maior potencial de se tornarem clientes de uma plataforma Source-to-Pay (S2P).
- Fazer a prospecção de forma **autônoma**: o usuário informa só os critérios de busca; o sistema encontra as empresas, enriquece os dados cadastrais e entrega o ranking, sem preenchimento manual.
- Calcular, para cada empresa, um **score de aderência de 0 a 100** e uma **faixa** (alta, média ou baixa), alimentados **apenas por dados públicos verificáveis**, com justificativa objetiva e alertas.
- Manter o modelo **simples e explicável**: cada ponto do score pode ser rastreado até um dado público ou até a justificativa da IA.

**Indicadores de sucesso**

- Redução do tempo de triagem de prospects.
- Aumento da taxa de conversão dos prospects priorizados. Nesta versão a conversão não pode ser medida pela aplicação; ver *Perguntas em aberto*.

## Contexto

- **Produto de referência:** uma plataforma Source-to-Pay. A aplicação mede a aderência de empresas a esse tipo de plataforma.
- **Usuários:** SDR, executivo de contas e gestor comercial. Todos usam a aplicação da mesma forma; não há perfis de acesso nesta versão.
- **Situação atual:** a priorização de prospects é feita principalmente no CRM, complementada por planilhas e intuição. O critério varia entre vendedores e a triagem é lenta.
- **Natureza da aplicação:** ferramenta **interna** do time comercial. A empresa avaliada não preenche nem vê nada.
- **Por que só dados públicos:** métricas internas do prospect (como volume anual de compras ou pedidos por mês) não estão disponíveis antes do primeiro contato e não podem ser verificadas. O score usa proxies públicos da Receita Federal mais uma análise contextual da IA.
- **Uso do resultado:** depois de ver o ranking e o dossiê, o comercial segue seu fluxo fora da aplicação (CRM, contato etc.).

### Fluxo e telas desta versão

**Tela 1 — Filtros de busca.** O usuário informa apenas critérios de prospecção:

| Campo | Formato | Obrigatório |
|---|---|---|
| Região | Macrorregião, UF e/ou município | Pelo menos um nível |
| Segmento / CNAE | Segmento da lista (convertido em CNAEs) ou código CNAE | Sim |
| Porte desejado | Micro, Pequena e/ou Médio e grande (classificação da Receita: ME, EPP, Demais) | Sim (uma ou mais opções) |
| Solução ofertada | Frase curta, até 200 caracteres | Não (sem ela, usa a descrição padrão da plataforma S2P) |

**Tela 2 — Ranking e dossiê de qualificação.** O usuário **não preenche** dados da empresa. O sistema, sozinho:

1. busca as empresas que atendem aos filtros;
2. descarta as que não estão com situação cadastral **ATIVA** (gatekeeper);
3. enriquece os dados cadastrais de cada empresa por CNPJ: CNPJ, razão social, município, UF, porte, situação cadastral, QSA (quadro de sócios e administradores), CNAEs principal e secundários, capital social e data de abertura. A consulta usa uma API pública de CNPJ (ex.: BrasilAPI, com fallback para ReceitaWS);
4. calcula o score e exibe o **ranking** ordenado por aderência;
5. ao clicar numa empresa, abre o **dossiê** com os dados cadastrais, a composição do score, a justificativa em tópicos e os alertas.

### Modelo de pontuação

**Gatekeeper obrigatório:** só entra no ranking a empresa com **situação cadastral = ATIVA**. As demais (baixada, suspensa, inapta ou nula) são descartadas antes da pontuação, e a tela informa quantas foram descartadas.

**Score de aderência (0 a 100) = Score objetivo (0 a 70) + Score contextual (0 a 30)**

#### Score objetivo (70 pontos): dados da Receita, regra fixa

**1. Aderência do CNAE (30 pts).** O CNAE principal vale a pontuação do seu segmento. Um CNAE secundário vale **metade** da pontuação do segmento dele. Usa-se o maior dos dois valores. CNAE fora da tabela vale 0.

| Segmento | Peso | Exemplos de divisões CNAE (provisório) | Pontos (CNAE principal) |
|---|---|---|---|
| Manufatura | Alto | 10 a 33 | 30 |
| Distribuição (atacado) | Alto | 46 | 30 |
| Varejo | Alto | 47 | 30 |
| Saúde | Alto | 86, 87 | 30 |
| Serviços | Alto | 70 a 82 | 30 |
| Construção | Médio-alto | 41 a 43 | 22 |
| Agronegócio | Médio-alto | 01 a 03 | 22 |
| Logística | Médio | 49 a 53 | 15 |
| Serviços Financeiros | Médio | 64 a 66 | 15 |
| Jurídico | Médio | 69.1 | 15 |
| Educacional | Médio | 85 | 15 |
| Hotelaria | Médio | 55 | 15 |

**2. Capacidade financeira (25 pts) = porte (até 15) + capital social (até 10).** Faixas provisórias.

| Porte (Receita) | Pontos | | Capital social | Pontos |
|---|---|---|---|---|
| Demais (médio e grande) | 15 | | R$ 10 mi ou mais | 10 |
| EPP | 8 | | R$ 1 mi a menos de R$ 10 mi | 7 |
| ME | 3 | | R$ 100 mil a menos de R$ 1 mi | 4 |
| | | | Menos de R$ 100 mil | 1 |

**3. Maturidade operacional (15 pts): tempo desde a data de abertura.** Faixas provisórias.

| Tempo de abertura | Pontos |
|---|---|
| 10 anos ou mais | 15 |
| 5 a menos de 10 anos | 10 |
| 2 a menos de 5 anos | 5 |
| Menos de 2 anos | 0 |

#### Score contextual (30 pontos): IA

A IA avalia a **aderência semântica** entre a atividade real da empresa e a solução ofertada. A atividade real vem da razão social, do nome fantasia e das descrições dos CNAEs principal e secundários. A solução ofertada é a frase da Tela 1 ou, sem ela, a descrição padrão da plataforma S2P.

A IA devolve:
- **pontos** de 0 a 30, em número inteiro;
- **justificativa objetiva em tópicos** (2 a 5 tópicos);
- **alertas de atenção** (0 a 3). Ex.: "CNAE principal genérico", "empresa aberta há menos de 2 anos", "capital social baixo para o porte".

#### Faixas de aderência

| Score de aderência | Faixa |
|---|---|
| 0 a 49 | Baixa |
| 50 a 70 | Média |
| 71 a 100 | Alta |

#### Os scores exibidos

| Nome na tela | O que é | Descrição exibida ao usuário |
|---|---|---|
| **Score objetivo (Receita)** | Soma da regra fixa: CNAE + capacidade financeira + maturidade, de 0 a 70 | "Calculado por regra fixa com dados públicos da Receita Federal. Mesmos dados, mesmo resultado." |
| **Score contextual (IA)** | Pontos da IA, de 0 a 30 | "Avaliado pela IA comparando a atividade da empresa com a solução ofertada. Veja os tópicos e alertas." |
| **Score de aderência** | Soma dos dois, de 0 a 100; define a faixa e a ordem do ranking | "Objetivo + contextual." |

## Premissas

**Gerais**

1. A aplicação é interna e usada apenas pelo time comercial. Não há login nem perfis nesta versão.
2. Para testes e simulação, os dados podem ser fictícios.
3. Pesos, pontos, faixas e a tabela CNAE → segmento ficam fixos no código nesta versão.
4. Nenhum dado da empresa é digitado pelo usuário. Todos vêm da busca, da API de CNPJ ou da IA.

**Busca e enriquecimento**

5. A busca por filtros usa uma base pública que permita filtrar por região, CNAE e porte. Candidata: os dados abertos de CNPJ da Receita Federal. A fonte ainda está em aberto.
6. Cada empresa encontrada é enriquecida por CNPJ na BrasilAPI. Se a BrasilAPI falhar, o sistema tenta a ReceitaWS. Se ambas falharem, a empresa vai para **"dados incompletos a revisar"**, sem score.
7. Os dados enriquecidos e a análise da IA ficam guardados por **30 dias**. Uma busca dentro desse prazo reaproveita o resultado; depois dele, o sistema reconsulta e recalcula.
8. O QSA é exibido no dossiê, mas **não pontua**.

**Cálculo**

9. O score objetivo é determinístico: os mesmos dados públicos sempre geram os mesmos pontos.
10. Se porte, capital social ou data de abertura vierem vazios da API, aquele item vale 0 na composição exibida e a empresa **sai do ranking**, indo para **"dados incompletos a revisar"** com a lista do que faltou. Capital social de R$ 0,00 conta como vazio; data de abertura posterior à data de referência conta como inválida. Empresa sem CNAE segue no ranking, com o item CNAE valendo 0. *Decisão de 16/12/2026, registrada na `spec.md`.*
11. A IA só usa dados públicos da empresa e a frase da solução. Ela não altera o score objetivo.
12. A resposta da IA é validada antes de ser gravada: pontos inteiros entre 0 e 30, e pelo menos um tópico de justificativa. Resposta fora disso é descartada.
13. Se a IA falhar ou tiver a resposta descartada, a empresa aparece com o **score objetivo apenas**, com o selo "análise da IA pendente". **A faixa e a posição no ranking são calculadas sobre esse score parcial (máximo 70).** Assim, a empresa não chega à faixa alta até a análise da IA terminar. *Decisão de 16/12/2026: alternativa A da pergunta em aberto 4. A alternativa B (projeção proporcional para 100) foi descartada porque promoveria empresas sem a análise semântica; o motivo completo está na pergunta 4.*

**Ranking e histórico**

14. O ranking é ordenado pelo score de aderência, do maior para o menor. Em caso de empate, vem primeiro o maior score objetivo e, depois, o maior capital social.
15. Toda busca é salva com data, critérios usados e o ranking resultante, para consulta posterior.

## Histórias com critérios de aceite

### H1 — Definir critérios de prospecção (Tela 1)
**Como** SDR, **quero** informar só os critérios de busca, **para** começar a prospecção sem preencher dados de empresas.

- **Dado** que estou na Tela 1, **quando** informo região "SP", segmento "Manufatura" e porte "Médio e grande" e clico em buscar, **então** sou levado à Tela 2 com o ranking dessas empresas.
- **Dado** que deixei a solução ofertada em branco, **quando** busco, **então** a IA usa a descrição padrão da plataforma S2P.
- **Dado** que não informei região, segmento ou porte, **quando** tento buscar, **então** vejo qual campo falta e a busca não é feita. *Na versão de demonstração do laboratório os filtros são opcionais: sem filtro aparece o panorama completo, e uma busca sem resultado é relaxada com aviso (`spec.md`, seção 2.8). Decisão de 16/12/2026.*
- **Dado** uma frase de solução com mais de 200 caracteres, **quando** digito, **então** o campo não aceita o excedente.

### H2 — Busca, gatekeeper e enriquecimento automáticos
**Como** comercial, **quero** que o sistema encontre e complete os dados das empresas sozinho, **para** não perder tempo com cadastro manual.

- **Dado** uma busca com resultados, **quando** a Tela 2 carrega, **então** cada empresa aparece com CNPJ, razão social, município, UF, porte e situação cadastral, sem nenhum campo para digitar.
- **Dado** uma empresa com situação "BAIXADA", "SUSPENSA", "INAPTA" ou "NULA", **quando** a busca é processada, **então** ela não entra no ranking e o contador "N empresas descartadas (situação cadastral diferente de ATIVA)" é atualizado.
- **Dado** que a BrasilAPI falha para um CNPJ, **quando** o enriquecimento roda, **então** o sistema consulta a ReceitaWS e a empresa segue normalmente se a consulta der certo.
- **Dado** que BrasilAPI e ReceitaWS falham para um CNPJ, **quando** o enriquecimento roda, **então** a empresa aparece em "dados incompletos a revisar", sem score.
- **Dado** que nenhuma empresa atende aos filtros, **quando** busco, **então** vejo "Nenhuma empresa ativa encontrada para os filtros selecionados".

### H3 — Score objetivo com dados da Receita
**Como** gestor comercial, **quero** um score objetivo calculado por regra fixa com dados públicos, **para** que todo o time priorize pelo mesmo critério.

- **Dado** uma empresa com CNAE principal da divisão 22 (Manufatura, 30), porte "Demais" (15), capital social de R$ 12 mi (10) e aberta há 18 anos (15), **quando** o score é calculado, **então** o Score objetivo (Receita) é 70.
- **Dado** uma empresa com CNAE principal fora da tabela e CNAE secundário de Varejo (30 ÷ 2), **quando** o score é calculado, **então** o item CNAE vale 15.
- **Dado** uma empresa ME (3), com capital social de R$ 50 mil (1), aberta há 3 anos (5) e CNAE principal de Hotelaria (15), **quando** o score é calculado, **então** o Score objetivo (Receita) é 24.
- **Dado** os mesmos dados públicos, **quando** o score é calculado de novo, **então** o score objetivo é exatamente o mesmo.

### H4 — Score contextual via IA
**Como** executivo de contas, **quero** saber se a atividade real da empresa combina com a solução que vendo, **para** não priorizar empresas que só parecem aderentes pelo CNAE.

- **Dado** uma empresa enriquecida e a solução ofertada, **quando** a IA analisa, **então** o dossiê mostra o Score contextual (IA) de 0 a 30, de 2 a 5 tópicos de justificativa e até 3 alertas de atenção.
- **Dado** o exemplo de H3 com score objetivo 70 e score contextual 24, **quando** o resultado é exibido, **então** o score de aderência é 94 e a faixa é "alta".
- **Dado** que a IA devolve pontos fora de 0 a 30 ou nenhum tópico, **quando** a resposta é validada, **então** ela é descartada e a empresa fica com o selo "análise da IA pendente".
- **Dado** que a IA está indisponível, **quando** o ranking é exibido, **então** a empresa aparece só com o score objetivo e o selo "análise da IA pendente".
- **Dado** uma empresa com score objetivo 70 e análise da IA pendente, **quando** o ranking é exibido, **então** o score de aderência é 70, a faixa é "média" e a posição é calculada com 70.

### H5 — Faixas de aderência sem ambiguidade
**Como** gestor comercial, **quero** que cada score caia numa única faixa, **para** não haver dúvida na priorização.

- **Dado** um score de aderência de 49, **quando** o resultado é exibido, **então** a faixa é "baixa".
- **Dado** um score de aderência de 50 ou de 70, **quando** o resultado é exibido, **então** a faixa é "média".
- **Dado** um score de aderência de 71, **quando** o resultado é exibido, **então** a faixa é "alta".

### H6 — Ranking ordenado e filtrável (Tela 2)
**Como** comercial, **quero** ver as empresas em ordem de aderência, **para** decidir quem abordar primeiro.

- **Dado** uma busca processada, **quando** abro a Tela 2, **então** as empresas aparecem em ordem decrescente de score de aderência, com faixa, score objetivo e score contextual visíveis em cada linha.
- **Dado** duas empresas com o mesmo score de aderência, **quando** o ranking é exibido, **então** vem primeiro a de maior score objetivo e, persistindo o empate, a de maior capital social.
- **Dado** o ranking aberto, **quando** filtro por faixa ou por "dados incompletos a revisar", **então** vejo apenas as empresas correspondentes, na mesma ordem.

### H7 — Dossiê de qualificação
**Como** executivo de contas, **quero** abrir o dossiê de uma empresa, **para** preparar o contato com dados confiáveis.

- **Dado** uma empresa no ranking, **quando** clico nela, **então** vejo CNPJ, razão social, município, UF, porte, situação cadastral, QSA, CNAEs, capital social e data de abertura.
- **Dado** o dossiê aberto, **quando** olho a pontuação, **então** vejo os pontos de cada item do score objetivo (CNAE, capacidade financeira, maturidade), o score contextual com os tópicos e os alertas, e o total.
- **Dado** o dossiê aberto, **quando** leio os rótulos, **então** "Score objetivo (Receita)", "Score contextual (IA)" e "Score de aderência" aparecem cada um com sua descrição.

### H8 — Dados incompletos a revisar
**Como** comercial, **quero** saber quando um dado público veio faltando, **para** não confiar num score incompleto sem perceber.

- **Dado** uma empresa sem capital social na API, **quando** o score é calculado, **então** o item capital social vale 0, a empresa **não entra no ranking**, aparece em "dados incompletos a revisar" e o dossiê informa "capital social não informado pela Receita".
- **Dado** uma empresa que nenhuma das duas APIs conseguiu consultar, **quando** o ranking é exibido, **então** ela aparece em "dados incompletos a revisar", sem score.

### H9 — Histórico e reaproveitamento de buscas
**Como** gestor comercial, **quero** consultar buscas anteriores, **para** acompanhar os prospects sem refazer tudo.

- **Dado** uma busca concluída, **quando** ela termina, **então** fica salva com data, critérios e ranking.
- **Dado** uma empresa enriquecida e analisada há menos de 30 dias, **quando** ela aparece numa nova busca, **então** o sistema reaproveita os dados e a análise, sem nova consulta.
- **Dado** uma empresa analisada há 30 dias ou mais, **quando** ela aparece numa nova busca, **então** o sistema reconsulta a API, recalcula o score objetivo e refaz a análise da IA.

## Perguntas em aberto

1. **Fonte da busca por filtros:** a BrasilAPI e a ReceitaWS consultam por CNPJ, não por filtros. Qual base usar para encontrar as empresas por região, CNAE e porte? *(Candidata: dados abertos de CNPJ da Receita Federal, importados periodicamente.)*
2. **Tabela CNAE → segmento:** as divisões CNAE de cada segmento estão corretas e completas?
3. **Faixas provisórias:** os pontos de porte, capital social e tempo de abertura estão calibrados?
4. ~~**Score sem a IA:** quando a IA falha, a faixa deve ser calculada sobre o score parcial (máximo 70, nunca "alta") ou sobre o score objetivo proporcional a 100?~~ **Resolvida em 16/12/2026: alternativa A, score parcial** (ver premissa 13).
   - **Comparação:** as duas alternativas foram desenhadas lado a lado no protótipo.
   - **Motivo:** a alternativa A é conservadora (nenhuma empresa sobe sem a análise completa), usa uma única escala e é mais simples de construir e explicar.
   - **Custo aceito:** uma falha da IA pode rebaixar temporariamente um bom prospect.
   - **Revisão:** reavaliar se o teste de clique mostrar que bons prospects estão sendo deixados de lado.
5. **Descrição padrão da solução:** qual texto da plataforma S2P a IA usa quando a frase não é informada?
6. **Limites e custo por busca:** quantas empresas uma busca processa no máximo, dado o limite de requisições das APIs públicas (a ReceitaWS gratuita aceita poucas consultas por minuto) e o custo de IA por empresa?
7. **QSA e LGPD:** o QSA traz nomes de pessoas físicas. Como exibir e guardar esses dados de acordo com a LGPD?
8. **Medição da eficácia:** sem integração com o CRM, não há dados de fechamento para saber se a priorização aumenta a conversão. Como e quando medir?
9. **Tempo de triagem:** como medir a redução do tempo de triagem (linha de base atual e forma de coleta)?
10. **Tela de administração:** quando entrará, e quem poderá alterar pesos, faixas e a tabela CNAE → segmento?

## Fora do escopo

- Preenchimento ou cadastro manual de dados da empresa.
- Métricas internas do prospect (volume anual de compras, faixa de volume, pedidos por mês ou similares).
- Integrações além da base de busca, da API pública de CNPJ (BrasilAPI com fallback ReceitaWS) e do provedor de IA.
- Integração com CRM (HubSpot, Salesforce etc.).
- Login, autenticação e perfis de acesso.
- Importação em lote (CSV).
- Notificações (e-mail, Slack etc.).
- Tela de administração para editar pesos, faixas e a tabela CNAE → segmento (registrada em *Perguntas em aberto*).
- Formulário preenchido pela própria empresa prospectada ou qualquer forma de interesse declarado por ela.
- Uso do QSA na pontuação.
- Medição automática de conversão.
