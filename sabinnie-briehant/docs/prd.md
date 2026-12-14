# Radar de Aderência de Prospects com IA

## Objetivos

- Ajudar o time comercial a **encontrar, qualificar e priorizar** empresas com maior potencial de se tornarem clientes de uma plataforma Source-to-Pay (S2P).
- Calcular, para cada empresa, um **score de 0 a 100** e uma **faixa de aderência** (alta, média ou baixa), acompanhados de justificativa e sugestão de abordagem.
- Oferecer **prospecção ativa**: buscar empresas ainda não avaliadas a partir de filtros combinados (ex.: empresas de grande porte, em São Paulo, no setor de indústria).
- Manter um **ranking** filtrável das empresas avaliadas, com histórico das avaliações.

**Indicadores de sucesso**

- Redução do tempo de triagem de prospects.
- Aumento da taxa de conversão dos prospects priorizados. Nesta versão a conversão não pode ser medida pela aplicação; ver *Perguntas em aberto*.

## Contexto

- **Produto de referência:** uma plataforma Source-to-Pay. A aplicação mede a aderência de empresas a esse tipo de plataforma.
- **Usuários:** SDR, executivo de contas e gestor comercial. Todos usam a aplicação da mesma forma; não há perfis de acesso nesta versão.
- **Situação atual:** a priorização de prospects é feita principalmente no CRM, complementada por planilhas e intuição. O critério varia entre vendedores e a triagem é lenta.
- **Natureza da aplicação:** ferramenta **interna** do time comercial para mapear e qualificar prospects. A empresa avaliada não preenche nem vê nada. A aderência representa a avaliação de potencial feita pela aplicação para apoiar o comercial; não é um interesse declarado pela empresa.
- **Uso do resultado:** depois de ver o resultado, o comercial segue seu fluxo fora da aplicação (CRM, contato etc.).

### Telas desta versão

1. **Prospecção / busca por filtros:** encontrar empresas novas, ainda não avaliadas.
2. **Preenchimento e qualificação:** dados da empresa, enriquecimento por CNPJ e cálculo da aderência.
3. **Ranking:** lista priorizada das empresas avaliadas, com filtros.

### Dados da empresa

| Campo | Formato | Obrigatório | Pontua? |
|---|---|---|---|
| Nome / razão social | Texto (enriquecido pelo CNPJ) | Sim | Não |
| CNPJ | 14 dígitos com dígito verificador | Sim | Não (usado em critério eliminatório) |
| Região | País, macrorregião, UF e município | Sim | **Não** (usada em filtros e mapeamento) |
| Porte | Vindo do enriquecimento | Não | Não (usado em filtros) |
| CNAE e situação cadastral | Vindos do enriquecimento | Não | Não (situação usada em critério eliminatório) |
| Segmento | Lista fechada, mais "Outro" e "Não sei" | Sim | **Sim** |
| Volume anual de compras | Valor numérico em R$ por ano | Sim (valor **ou** faixa) | **Sim** |
| Faixa de volume | Lista fechada (opcional) | Usada só se o valor em R$ não for informado | **Sim** (no lugar do valor) |
| Número de pedidos por mês | Número inteiro | Sim | **Sim** |

### Regra de pontuação (score base)

O score base é a **média simples, com pesos iguais**, de 3 critérios. Cada critério vale de 0 a 100 pontos.

**1. Segmento**

| Segmento | Peso qualitativo | Pontos |
|---|---|---|
| Manufatura | Alto | 100 |
| Distribuição | Alto | 100 |
| Varejo | Alto | 100 |
| Serviços | Alto | 100 |
| Saúde | Alto | 100 |
| Construção | Médio-alto | 75 |
| Agronegócio | Médio-alto | 75 |
| Logística | Médio | 50 |
| Serviços Financeiros | Médio | 50 |
| Jurídico | Médio | 50 |
| Educacional | Médio | 50 |
| Hotelaria | Médio | 50 |
| Outro (o comercial digita o nome) | — | 50 |
| Não sei | — | Dado ausente: sai do cálculo |

**2. Volume anual de compras**

| Volume anual (R$) | Pontos |
|---|---|
| Abaixo de R$ 50 mil (e maior que zero) | Eliminatório (ver abaixo) |
| De R$ 50 mil até R$ 5 mi | 25 |
| Acima de R$ 5 mi até R$ 50 mi | 50 |
| Acima de R$ 50 mi até R$ 200 mi | 75 |
| Acima de R$ 200 mi | 100 |
| Zero, negativo ou não informado (sem faixa) | Dado ausente: sai do cálculo |

**3. Número de pedidos por mês** (quanto maior, maior a pontuação; faixas provisórias)

| Pedidos/mês | Pontos |
|---|---|
| 1 a 50 | 25 |
| 51 a 200 | 50 |
| 201 a 1.000 | 75 |
| Acima de 1.000 | 100 |
| Zero ou não informado | Dado ausente: sai do cálculo |

**Faixas de aderência**

| Score | Aderência |
|---|---|
| 0 a 49 | Baixa |
| 50 a 70 | Média |
| 71 a 100 | Alta |

**Critérios eliminatórios:** se qualquer um deles se aplicar, o score base é 0 e a aderência é baixa.

- CNPJ inválido (dígito verificador incorreto).
- CNPJ inativo na Receita Federal (baixado, suspenso ou inapto).
- Volume anual de compras abaixo do piso mínimo (provisório: R$ 50 mil por ano).

### Os dois scores exibidos

| Nome na tela | O que é | Descrição exibida ao usuário |
|---|---|---|
| **Score base (regra)** | Resultado da regra fixa sobre os 3 critérios | "Calculado por regra fixa a partir de segmento, volume anual e pedidos/mês. Mesmos dados, mesmo resultado." |
| **Score atual (potencial)** | Score base mais o ajuste da IA, dentro dos limites | "Score base ajustado pela IA em ±X pontos com base em reanálise. Veja o motivo na justificativa." |

Entre os dois scores aparece o ajuste de forma explícita (ex.: **"Ajuste da IA: +8"**). Quando não há ajuste, o score atual (potencial) aparece como "—" e a tela mostra "sem ajuste da IA".

## Premissas

**Gerais**

1. A aplicação é interna e usada apenas pelo time comercial. Não há login nem perfis nesta versão.
2. Para testes e simulação, os dados podem ser fictícios.
3. Pesos, pontos e faixas ficam fixos no código nesta versão.

**Cálculo do score base**

4. A média, já com eventual redução, é arredondada para inteiro (0,5 arredonda para cima) e limitada entre 0 e 100. Assim, nenhum score cai entre duas faixas.
5. Se o valor em R$ do volume anual for informado, ele prevalece sobre a faixa de volume. A faixa só é usada quando não há valor.
6. "Não sei", volume zerado, negativo ou não informado (sem faixa) e pedidos/mês zerado ou não informado são **dados ausentes**:
   - o critério sai do cálculo e seu peso é redistribuído entre os demais (média dos critérios válidos);
   - aplica-se uma **redução** ao score (provisório: −10 pontos por critério ausente), de modo que só empresas com dados completos alcançam os scores mais altos;
   - a empresa entra na categoria **"dados incompletos a revisar"** e a justificativa informa o que falta preencher.
7. Se nenhum dos 3 critérios for válido, não há score calculado. A empresa fica apenas na categoria "dados incompletos a revisar".
8. No segmento "Outro", o comercial digita o nome do segmento. O texto vale só para aquela avaliação: não é reaproveitado como opção nem como sugestão em avaliações futuras.

**Enriquecimento**

9. O CNPJ é consultado numa API pública de dados da Receita Federal para preencher razão social, UF/município, CNAE, porte e situação cadastral. O porte usado nos filtros vem daí.
10. Se a consulta falhar, o comercial preenche os dados manualmente e a empresa também entra na categoria "dados incompletos a revisar".

**Ajuste da IA (Score atual (potencial))**

11. A IA nunca substitui a regra: o score base é sempre calculado pela regra determinística e permanece visível.
12. A IA reanalisa cada empresa **periodicamente, a cada 30 dias**, e pode ajustar o score base em **até ±15 pontos**, gerando o Score atual (potencial). O resultado é limitado entre 0 e 100.
13. O ajuste pode mudar a faixa de aderência. Nesse caso a mudança é destacada na tela.
14. A IA só se baseia nos dados do cadastro, do enriquecimento e nos campos preenchidos pelo comercial.
15. Todo ajuste precisa vir com justificativa (motivo e quantidade de pontos). Ajuste sem justificativa é descartado.
16. A IA não ajusta empresas eliminadas. Uma eliminação só deixa de valer quando uma nova consulta traz dados alterados que deixam de atender ao critério eliminatório (ex.: CNPJ reativado). Nesse caso a regra recalcula o score base e a IA volta a poder ajustar.
17. A faixa de aderência exibida e a ordem do ranking usam o Score atual (potencial) quando ele existe; caso contrário, o score base.

**Justificativa e falhas da IA**

18. A IA gera a justificativa do resultado e uma sugestão de abordagem comercial.
19. Se a IA falhar, o sistema mostra o score base com uma justificativa simples gerada pela própria regra (pontos de cada critério, dados ausentes e eliminatórios aplicados).

**Ranking e histórico**

20. O ranking é ordenado pelo score, do maior para o menor. Em caso de empate, vem primeiro o maior volume anual e, depois, a avaliação mais recente.
21. Toda avaliação é salva em histórico. Avaliações repetidas da mesma empresa não são tratadas de forma especial nesta versão.

## Histórias com critérios de aceite

### H1 — Prospecção ativa por filtros
**Como** SDR, **quero** buscar empresas ainda não avaliadas combinando filtros, **para** encontrar novos prospects sem depender de listas externas.

- **Dado** que estou na tela de prospecção, **quando** seleciono porte "grande", região "São Paulo" e segmento "Manufatura" e busco, **então** vejo uma lista de empresas que atendem a todos os filtros e ainda não foram avaliadas.
- **Dado** que a busca retornou empresas, **quando** escolho uma delas, **então** sou levado ao preenchimento e qualificação com os dados conhecidos já preenchidos.
- **Dado** que nenhuma empresa atende aos filtros, **quando** busco, **então** vejo a mensagem "Nenhuma empresa encontrada para os filtros selecionados".

### H2 — Enriquecimento automático por CNPJ
**Como** comercial, **quero** que os dados cadastrais sejam preenchidos a partir do CNPJ, **para** qualificar a empresa mais rápido.

- **Dado** um CNPJ válido e ativo, **quando** informo o CNPJ, **então** razão social, UF/município, CNAE, porte e situação cadastral são preenchidos automaticamente.
- **Dado** que a consulta à Receita falha ou não responde, **quando** informo o CNPJ, **então** vejo um aviso de falha, posso preencher os dados manualmente e a empresa é marcada como "dados incompletos a revisar".

### H3 — Cálculo do score base
**Como** comercial, **quero** que a aplicação calcule o score base com uma regra fixa, **para** ter um critério objetivo e igual para todo o time.

- **Dado** segmento "Manufatura" (100), volume anual de R$ 30 mi (50) e 300 pedidos/mês (75), **quando** a qualificação é calculada, **então** o Score base (regra) é 75 e a aderência é "alta".
- **Dado** os mesmos dados, **quando** a qualificação é calculada novamente, **então** o score base é exatamente o mesmo.
- **Dado** que o valor em R$ e uma faixa de volume foram informados, **quando** o score é calculado, **então** é usado o valor em R$.
- **Dado** que só a faixa de volume foi informada, **quando** o score é calculado, **então** a faixa é usada para pontuar o volume.
- **Dado** segmento "Outro" com o nome digitado, **quando** o score é calculado, **então** o segmento vale 50 pontos.

### H4 — Faixas de aderência sem ambiguidade
**Como** gestor comercial, **quero** que cada score caia em uma única faixa, **para** não haver dúvida na priorização.

- **Dado** um score de 49, **quando** o resultado é exibido, **então** a aderência é "baixa".
- **Dado** um score de 50 ou de 70, **quando** o resultado é exibido, **então** a aderência é "média".
- **Dado** um score de 71, **quando** o resultado é exibido, **então** a aderência é "alta".
- **Dado** uma média de 70,5, **quando** o score é arredondado, **então** o score é 71 e a aderência é "alta".

### H5 — Dados incompletos a revisar
**Como** comercial, **quero** saber quais dados faltam e qual o impacto deles, **para** completar a qualificação numa etapa futura.

- **Dado** segmento "Não sei", volume de R$ 30 mi (50) e 300 pedidos/mês (75), **quando** o score é calculado, **então** a média dos critérios válidos é 62,5, a redução de 10 pontos leva a 52,5, o score base é 53 e a aderência é "média".
- **Dado** um critério ausente, **quando** o resultado é exibido, **então** vejo o aviso "dados incompletos a revisar" e a justificativa lista o que falta preencher.
- **Dado** que nenhum dos 3 critérios é válido, **quando** tento calcular, **então** nenhum score é exibido e a empresa fica apenas na categoria "dados incompletos a revisar".
- **Dado** uma empresa em "dados incompletos a revisar", **quando** preencho os dados que faltavam e recalculo, **então** a redução deixa de ser aplicada e a empresa sai dessa categoria.

### H6 — Critérios eliminatórios
**Como** comercial, **quero** que empresas sem condição mínima sejam descartadas automaticamente, **para** não gastar tempo com elas.

- **Dado** um CNPJ com dígito verificador inválido, **quando** a qualificação é calculada, **então** o score base é 0, a aderência é "baixa" e a justificativa informa "CNPJ inválido".
- **Dado** um CNPJ com situação baixada, suspensa ou inapta, **quando** a qualificação é calculada, **então** o score base é 0, a aderência é "baixa" e a justificativa informa a situação cadastral.
- **Dado** um volume anual de R$ 30 mil, **quando** a qualificação é calculada, **então** o score base é 0, a aderência é "baixa" e a justificativa informa "volume abaixo do piso mínimo".
- **Dado** uma empresa eliminada, **quando** a reanálise periódica roda, **então** a IA não aplica ajuste.

### H7 — Justificativa e sugestão de abordagem
**Como** executivo de contas, **quero** entender por que a empresa recebeu aquele resultado e como abordá-la, **para** preparar o contato.

- **Dado** um score calculado, **quando** o resultado é exibido, **então** vejo a aderência, o Score base (regra), a justificativa gerada pela IA e uma sugestão de abordagem.
- **Dado** que a IA está indisponível ou falha, **quando** o resultado é exibido, **então** vejo o score base com uma justificativa simples gerada pela regra (pontos de cada critério, dados ausentes e eliminatórios) e um aviso de que a análise da IA não está disponível.

### H8 — Score atual (potencial) por reanálise periódica
**Como** gestor comercial, **quero** que a IA reavalie as empresas periodicamente, **para** que o potencial reflita mudanças nos dados.

- **Dado** uma empresa avaliada há 30 dias, **quando** a reanálise periódica roda, **então** a IA pode gerar um Score atual (potencial) de até ±15 pontos em relação ao score base, limitado entre 0 e 100.
- **Dado** um ajuste da IA, **quando** o resultado é exibido, **então** vejo o "Score base (regra)", o "Ajuste da IA: ±X" e o "Score atual (potencial)", cada um com sua descrição.
- **Dado** que a IA propõe um ajuste sem justificativa, **quando** a reanálise termina, **então** o ajuste é descartado e o Score atual (potencial) não muda.
- **Dado** que o ajuste muda a faixa de aderência, **quando** o resultado é exibido, **então** a mudança de faixa aparece destacada.
- **Dado** uma empresa sem ajuste da IA, **quando** o resultado é exibido, **então** o Score atual (potencial) aparece como "—" com o texto "sem ajuste da IA".
- **Dado** uma empresa eliminada por CNPJ inativo, **quando** uma nova consulta mostra que o CNPJ foi reativado, **então** a regra recalcula o score base e a empresa volta a poder receber ajuste da IA.

### H9 — Ranking com filtros
**Como** comercial, **quero** ver as empresas avaliadas em ordem de prioridade e filtrá-las, **para** decidir quem abordar primeiro.

- **Dado** empresas avaliadas, **quando** abro o ranking, **então** elas aparecem em ordem decrescente de score (Score atual (potencial) quando existir; senão, Score base (regra)).
- **Dado** duas empresas com o mesmo score, **quando** o ranking é exibido, **então** vem primeiro a de maior volume anual e, depois, a avaliada mais recentemente.
- **Dado** o ranking aberto, **quando** filtro por região, segmento, porte e/ou faixa de aderência, **então** vejo apenas as empresas que atendem a todos os filtros, na mesma ordem.
- **Dado** empresas na categoria "dados incompletos a revisar", **quando** seleciono essa categoria no ranking, **então** vejo apenas essas empresas e o que falta em cada uma.

### H10 — Histórico de avaliações
**Como** gestor comercial, **quero** consultar as avaliações já feitas, **para** acompanhar a evolução dos prospects.

- **Dado** uma qualificação concluída, **quando** o resultado é gerado, **então** a avaliação é salva com data, dados informados, score base, ajuste da IA (se houver), aderência e justificativa.
- **Dado** uma empresa com várias avaliações, **quando** abro seu histórico, **então** vejo todas as avaliações da mais recente para a mais antiga.

## Perguntas em aberto

1. **Redução por dados incompletos:** quantos pontos descontar por critério ausente? *(Provisório: −10 por critério.)*
2. **Faixas de pedidos por mês:** quais são os limites corretos? *(Provisório: 1–50 = 25 · 51–200 = 50 · 201–1.000 = 75 · acima de 1.000 = 100.)*
3. **Piso eliminatório de volume:** qual é o valor mínimo de volume anual? *(Provisório: R$ 50 mil por ano.)*
4. **Fonte de dados da prospecção ativa:** a API pública da Receita consulta por CNPJ, não por filtros. Buscar empresas por porte, região e segmento exige outra base, como os dados abertos de CNPJ da Receita Federal. Qual fonte usar, e como converter CNAE em segmento?
5. **Opções da faixa de volume:** a lista fechada deve repetir as faixas da pontuação?
6. **Medição da eficácia:** sem integração com o CRM, não há dados de fechamento para saber se a priorização e os ajustes da IA aumentam a conversão. Como e quando medir?
7. **Tempo de triagem:** como medir a redução do tempo de triagem (linha de base atual e forma de coleta)?
8. **Tela de administração:** quando entrará, e quem poderá alterar pesos, regras e filtros?
9. **Custo da reanálise periódica:** qual o volume esperado de empresas reanalisadas a cada 30 dias, e qual o custo aceitável de IA por empresa?

## Fora do escopo

- Integração com CRM (HubSpot, Salesforce etc.).
- Login, autenticação e perfis de acesso.
- Importação em lote (CSV).
- Notificações (e-mail, Slack etc.).
- Tela de administração para editar pesos, regras e filtros (registrada em *Perguntas em aberto*).
- Formulário preenchido pela própria empresa prospectada ou qualquer forma de interesse declarado por ela.
- Reaproveitar o texto do segmento "Outro" como nova opção ou sugestão.
- Tratamento especial de avaliações duplicadas da mesma empresa.
- Medição automática de conversão.
