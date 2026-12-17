# Especificação — Listagem de produtos

| Campo | Valor |
|---|---|
| Versão | 1.4 |
| Situação | Em revisão: a versão 1.4 aguarda aprovação de Amanda (a 1.3 foi concluída em 17/12/2026, aprovada por Camilla) |
| Autoria | Amanda |
| Data | 15/12/2026 |
| Fase | MVP |
| Origem | [PRD_v1.0](PRD_v1.0.md): US09; RN08, RN31, RN44 e RN45; RF-DES-01, RF-DES-02 e RF-DES-13 |
| Regras invioláveis | [Constituição](constituicao.md), princípios 3 e 4; invariantes INV-07, INV-08, INV-09, INV-10 e INV-14 no [TechDesign 1.0](TechDesign_1.0.md#14-invariantes-de-domínio) |
| Protótipo | `prototipo/`: vitrine no Fluxo 1, "Achados" no Fluxo 2 |
| Plano e tarefas | [plano.md](plano.md) e [task.md](task.md) |

Esta especificação diz **o que** a listagem faz e **por quê**. Ela não traz decisões técnicas: rotas, dados, testes e dependências estão no [plano](plano.md). A seção 10 mostra onde cada item exigido pelo CLAUDE.md (seção 6.2) está respondido.

**Objetivo:** mostrar os produtos disponíveis, do mais recente para o mais antigo, para que as pessoas encontrem o que querem. Sem login, a pessoa vê uma amostra de 8 produtos por categoria; com login, vê todos.

## 1. Por quê

Muitas pessoas têm produtos em bom estado parados em casa, e outras procuram usados baratos ou doações. A listagem é onde elas se encontram: sem ela, um anúncio publicado não é visto por ninguém.

Ela precisa atender a duas situações:

- **Quem ainda não tem conta** quer ver se há algo interessante antes de se cadastrar.
- **Quem já entrou** quer ver tudo o que está disponível e decidir rápido o que vale abrir.

Por isso, cada produto mostra o essencial para essa decisão: foto, nome, preço ou doação, condição e localização.

## 2. Onde a listagem aparece

| Lista | Quem vê | O que mostra |
|---|---|---|
| **"Achados da semana"**, na página inicial | Visitante, sem login | Os 8 produtos disponíveis mais recentes, com filtro por categoria |
| **"Achados"**, página principal | Usuário que fez login | Todos os produtos disponíveis, de uma vez |

Nas duas listas, o produto mais recente vem primeiro, e não há opção de mudar a ordem.

Quem fez login e abre a página inicial é levado direto para "Achados". A vitrine "Achados da semana" é a página inicial só de quem não fez login.

O nome "Achados da semana" não limita a data: a vitrine mostra os 8 mais recentes, mesmo que tenham sido publicados há mais de uma semana.

## 3. Jornadas do usuário

### J1 — Visitante conhece a loja

1. A pessoa abre a página inicial, sem fazer login.
2. Vê "Achados da semana", com a opção "Tudo" marcada e os 8 produtos mais recentes.
3. Escolhe a categoria "Casa" e passa a ver até 8 produtos dessa categoria.
4. Volta para "Tudo" ou decide criar uma conta para ver mais.

### J2 — Usuário vê o que está disponível

1. A pessoa entra na conta e chega em "Achados".
2. Enquanto a lista não chega, vê "Carregando produtos...".
3. Percorre todos os produtos disponíveis, do mais recente para o mais antigo.
4. Compara preço, condição e localização nos próprios cards.
5. Clica em um produto para ver os detalhes.

### J3 — Anunciante confere o próprio anúncio

1. A pessoa publica um produto e abre "Achados".
2. Vê o anúncio no começo da lista, como qualquer outra pessoa veria.
3. Depois, marca o anúncio como indisponível e abre "Achados" de novo. O produto não está mais lá.

### J4 — Algo não sai como esperado

1. Se não houver produtos, a pessoa vê uma mensagem no lugar da lista.
2. Se a lista não carregar, a pessoa é avisada e pode tentar novamente sem sair da página.

## 4. Critérios de sucesso

### Vitrine pública

**CS01 — Ver os mais recentes sem login**
- **Dado que** não fiz login e há 10 produtos disponíveis
- **Quando** abro a página inicial
- **Então** vejo "Achados da semana" com os 8 mais recentes, do mais novo para o mais antigo, e a opção "Tudo" marcada

**CS02 — Menos de 8 produtos**
- **Dado que** não fiz login e há 3 produtos disponíveis
- **Quando** abro a página inicial
- **Então** vejo os 3 produtos

**CS03 — Produtos com mais de uma semana**
- **Dado que** não fiz login e todos os produtos disponíveis foram publicados há mais de 7 dias
- **Quando** abro a página inicial
- **Então** vejo os 8 mais recentes normalmente

**CS04 — Filtrar por categoria**
- **Dado que** estou na vitrine, sem login
- **Quando** escolho a categoria "Livros"
- **Então** vejo somente produtos de "Livros", até os 8 mais recentes dessa categoria, mesmo os que não estavam entre os 8 de "Tudo"

**CS05 — Voltar para todas as categorias**
- **Dado que** escolhi uma categoria na vitrine
- **Quando** escolho "Tudo"
- **Então** volto a ver os 8 mais recentes de todas as categorias

**CS06 — Detalhe só com login**
- **Dado que** não fiz login
- **Quando** clico em um produto da vitrine
- **Então** continuo na página inicial, e os detalhes não abrem

### Página "Achados"

**CS07 — Ver todos os produtos disponíveis**
- **Dado que** fiz login e há 30 produtos disponíveis
- **Quando** abro "Achados"
- **Então** vejo os 30 produtos na mesma lista, do mais novo para o mais antigo

**CS08 — "Achados" exige login**
- **Dado que** não fiz login
- **Quando** tento abrir "Achados"
- **Então** não vejo a lista completa de produtos

**CS09 — Abrir um produto**
- **Dado que** fiz login e estou em "Achados"
- **Quando** clico em um produto
- **Então** sou levado à página de detalhes desse produto

**CS10 — Meu próprio anúncio**
- **Dado que** fiz login e acabei de publicar um produto
- **Quando** abro "Achados"
- **Então** vejo meu anúncio em primeiro lugar, se ninguém publicou outro depois

### Informações de cada produto

**CS11 — Produto à venda**
- **Dado que** há uma jaqueta à venda por R$ 89
- **Quando** vejo o card dela
- **Então** encontro foto, nome, "R$ 89", localização (bairro e cidade) e a condição em uma etiqueta no canto inferior direito da foto

**CS12 — Produto para doação**
- **Dado que** há um produto para doação
- **Quando** vejo o card dele
- **Então** encontro "Doação" no lugar do preço

**CS13 — Produto que baixou de preço**
- **Dado que** um produto custava R$ 120 e agora custa R$ 89
- **Quando** vejo o card dele
- **Então** encontro "R$ 89" e o preço anterior, "R$ 120", riscado

**CS14 — Produto sem redução de preço**
- **Dado que** o preço de um produto nunca mudou ou aumentou
- **Quando** vejo o card dele
- **Então** encontro somente o preço atual

**CS15 — Dados privados**
- **Dado que** há produtos publicados
- **Quando** vejo qualquer uma das listas, com ou sem login
- **Então** não encontro e-mail, WhatsApp nem CEP de quem anunciou

### Disponibilidade

**CS16 — Produto indisponível**
- **Dado que** um produto foi marcado como indisponível
- **Quando** abro ou atualizo qualquer uma das listas
- **Então** o produto não aparece

**CS17 — Produto disponível de novo**
- **Dado que** um produto indisponível voltou a ficar disponível
- **Quando** abro ou atualizo "Achados"
- **Então** o produto aparece na posição da sua data de publicação original

**CS18 — Produto excluído**
- **Dado que** um anúncio foi excluído
- **Quando** abro ou atualizo qualquer uma das listas
- **Então** o produto não aparece

### Carregamento, lista vazia e falha

**CS19 — Carregando**
- **Dado que** abri uma das listas
- **Quando** os produtos ainda não chegaram
- **Então** vejo "Carregando produtos..." e espaços reservados no lugar dos cards

**CS20 — Nenhum produto**
- **Dado que** não há produtos disponíveis, ou não há nenhum na categoria escolhida na vitrine
- **Quando** a lista termina de carregar
- **Então** vejo "Ainda não há produtos por aqui."

**CS21 — Falha ao carregar**
- **Dado que** abri uma das listas
- **Quando** os produtos não podem ser carregados
- **Então** vejo "Não foi possível carregar os produtos." e o botão "Tentar novamente"

**CS22 — Tentar novamente**
- **Dado que** vejo a mensagem de falha
- **Quando** clico em "Tentar novamente" e os produtos carregam
- **Então** a mensagem some e vejo a lista, sem precisar recarregar a página

### Acessibilidade

**CS23 — Avisos para leitores de tela**
- **Dado que** uso um leitor de tela
- **Quando** a lista está carregando, está vazia ou falha
- **Então** a mensagem correspondente é anunciada

**CS24 — Uso pelo teclado**
- **Dado que** navego só pelo teclado
- **Quando** percorro as categorias da vitrine ou os produtos de "Achados"
- **Então** consigo acionar cada um e vejo qual está em foco

## 5. Fora do escopo

**No MVP, mas em outra especificação:**

- busca por palavras (US10) e filtros da página "Achados" (US11), com as mensagens de "nenhum resultado";
- página de detalhes do produto (US12);
- favoritar e página "Meus favoritos" (US16);
- "Imperdíveis pra você" (US17), no MVP desde a revisão do PRD de 17/12/2026, que depende dos favoritos;
- publicar, editar, excluir e mudar a disponibilidade (US03 a US08 e US14).

**Fase 2:**

- ordenar a lista e mostrar a distância até o produto (US31);
- "Sugeridos pra você" (US18).

**Não incluído nesta versão:**

- dividir a lista em páginas ou carregar aos poucos;
- atualizar a lista sozinha enquanto a página está aberta;
- link "Ver todos" da vitrine, porque visitantes só veem a vitrine. Ele aparecia no protótipo completo e foi retirado do protótipo do MVP 1.0.

### 5.1 Prévia visual na página "Achados"

Por decisão da dupla em 17/12/2026, a página "Achados" mostra o visual do protótipo, inclusive partes de outras specs, **sem funcionamento**. Nada abaixo salva, busca ou filtra; os critérios destas partes continuam nas specs de cada funcionalidade.

| Parte da tela | Origem no protótipo | O que acontece hoje | Onde será especificada |
|---|---|---|---|
| Topo com "Achados", "Favoritos" e menu da conta com "Meus pedidos" e "Meus anúncios" | MVP 1.0, Fluxo 2 | "Achados" funciona; os outros não abrem nada | Favoritos (US16), pedidos e anúncios |
| Busca e "Filtros" | MVP 1.0, Fluxo 2 | Não buscam nem filtram | Busca (US10) e filtros (US11) |
| Coração nos cards | MVP 1.0, Fluxo 2 | Muda de cor ao clicar, mas nada é salvo e some ao recarregar | Favoritos (US16) |
| Faixa "Imperdíveis pra você", com carrossel e régua do coração | Protótipo completo (MVP 2.0), Fluxo 2 | Mostra os produtos que baixaram de preço, de qualquer pessoa, e não só os favoritos | Imperdíveis (US17), no MVP |

`[SUPOSIÇÃO - VALIDAR]` A Constituição (princípio 5) diz que o que está fora do escopo da spec não deve ser implementado. A dupla tratou estas partes como prévia visual, sem regra de negócio. Na revisão de 17/12/2026, o PRD_v1.0 trouxe a US17 ("Imperdíveis") da Fase 2 para o MVP; ela só funciona de verdade depois da spec de favoritos (US16) e da sua própria spec. A US18 ("Sugeridos pra você") continua na Fase 2 e não aparece na tela. Os textos da prévia estão no [CLAUDE.md](../CLAUDE.md), seção "Textos da prévia visual".

## 6. Decisões tomadas nesta especificação

O PRD não definia estes pontos. A equipe decidiu em 15/12/2026:

| Ponto | Decisão |
|---|---|
| Produtos da vitrine | Os 8 mais recentes, de qualquer data |
| Quantidade em "Achados" | Todos de uma vez |
| Lista vazia e falha ao carregar | Mensagens dos critérios CS20 a CS22 |
| Login no MVP (decidido em 16/12/2026) | O login é de outra funcionalidade. Até ela existir, a aplicação considera a pessoa logada, para que a vitrine e "Achados" possam ser usadas e demonstradas. O CS08 continua valendo: sem login, "Achados" não mostra a lista |
| Página inicial com login (decidido em 17/12/2026) | Quem fez login e abre a página inicial vai direto para "Achados". Com `--sem-login`, a página inicial continua sendo a vitrine (CS01 a CS06) |
| Prévia visual (decidido em 17/12/2026) | A página "Achados" mostra partes de outras specs só como visual, sem funcionamento (seção 5.1) |
| Mensagens de erro que não aparecem na tela (decidido em 16/12/2026) | "Não autorizado." quando alguém sem login pede a lista de "Achados" (CS08); "Categoria inválida." quando a categoria pedida não é uma das 6 do PRD; "Erro interno." quando acontece uma falha inesperada. Na tela, a pessoa vê só as mensagens dos critérios CS20 a CS22 |

Estes pontos seguem o comportamento atual do protótipo:

- a categoria é escolhida entre todos os produtos, não só entre os 8 exibidos (CS04);
- clicar em um produto da vitrine não abre nada (CS06).

Não há questões em aberto.

## 7. Dados pessoais

A listagem não coleta nenhum dado. Os cards mostram só dados do anúncio: foto, nome, preço, condição, categoria e bairro e cidade informados no anúncio (RN43). Nome, e-mail, WhatsApp e CEP de quem anunciou não aparecem (CS15).

## 8. Invariantes afetadas

| Invariante | O que garante | Critérios |
|---|---|---|
| INV-07 | Anúncio indisponível não aparece na listagem | CS16, CS17 |
| INV-08 | Anúncio excluído não volta a aparecer | CS18 |
| INV-09 | E-mail, WhatsApp e CEP não aparecem | CS15 |
| INV-10 | Sem login, só a vitrine com filtro por categoria | CS01 a CS06, CS08 |
| INV-14 | Do mais recente para o mais antigo, sem opção de ordenar | CS01, CS07, CS10, CS17 |

## 9. Suposições

- O preço anterior (CS13) é registrado pela funcionalidade de edição de anúncio quando o preço baixa. Se ela não registrar, o card mostra só o preço atual (CS14).
- O protótipo não compartilha estado entre pranchetas. Por isso, a jornada J3 (ver o próprio anúncio em "Achados") só pode ser verificada no produto, não no protótipo.

## 10. Conformidade com o CLAUDE.md (seção 6.2)

O conteúdo de uma spec está no [CLAUDE.md](../CLAUDE.md), seção 6.2, que guarda a numeração do antigo Art. 6.2 da Constituição. Os itens 10 e 11 ficam no plano, para que esta spec continue dizendo só o quê e o porquê.

| Item da seção 6.2 | Onde está |
|---|---|
| 1. Identificação | Cabeçalho |
| 2. Objetivo | Abertura |
| 3. Histórias, regras, requisitos e fase | Cabeçalho ("Origem" e "Fase") |
| 4. Fora do escopo, inclusive Fase 2 | Seção 5 |
| 5. Critérios Dado/Quando/Então com as mensagens do PRD | Seção 4. As mensagens de CS20 a CS22 estão no PRD_v1.0 desde a revisão de 15/12/2026 (US09). |
| 6. Telas e quem pode acessar cada uma | Seção 2. As rotas estão no [plano](plano.md), seções 3.2 e 4.2 |
| 7. Dados pessoais envolvidos | Seção 7. O armazenamento está no [plano](plano.md), seção 1.1 |
| 8. Erros e casos de borda | Jornada J4, CS02, CS03, CS17, CS20 a CS22 |
| 9. Invariantes afetadas | Seção 8. Como cada uma é garantida está no [plano](plano.md), seção 1 |
| 12. Questões em aberto e suposições | Seções 6 e 9 |
| 10 e 11 (no plano). Plano de testes e dependências novas | Seção 11 e [task.md](task.md); [plano](plano.md), seção 7: só `pytest`, de desenvolvimento |

## 11. Rastreabilidade

Situação em 17/12/2026. Mostra como cada critério e cada invariante foi verificado.

- **Teste automático:** função de [`tests/test_listagem.py`](../tests/test_listagem.py). Os 19 casos passam.
- **Roteiro:** linha de [`tests/roteiro-tela.md`](../tests/roteiro-tela.md), executado por Amanda em 17/12/2026. As 11 linhas passaram.
- **Futuro:** teste automático que ficou para depois (README, "O que fica para depois").
- **Tarefa:** a tarefa do [task.md](task.md) que construiu o critério.

| Critério | Tarefa | Teste automático (`test_listagem.py`) | Roteiro | Futuro |
|---|---|---|---|---|
| CS01 | T07 | `test_cs01_cs03_vitrine_mostra_os_8_mais_recentes_de_qualquer_data` | | |
| CS02 | T07 | `test_cs02_vitrine_com_menos_de_8` | | |
| CS03 | T07 | `test_cs01_cs03_vitrine_mostra_os_8_mais_recentes_de_qualquer_data` | | |
| CS04 | T07, T13 | `test_cs04_categoria_filtra_antes_de_cortar_em_8` | | Filtro pela API |
| CS05 | T07 | `test_cs04_categoria_filtra_antes_de_cortar_em_8` (parte "Tudo") | | |
| CS06 | T20, T21 | | 1 | |
| CS07 | T08, T14 | `test_cs07_achados_nao_tem_limite_de_8` | | API com login |
| CS08 | T14, T17 | | 11 | API (401) e página (303) |
| CS09 | T20, T21 | | 2 | |
| CS10 | T08 | `test_inv14_cs17_mais_recente_primeiro_e_desempate_por_id` (ordem) | | |
| CS11 | T04, T05 | `test_cs11_cs12_formatar_preco` | | |
| CS12 | T04, T05 | `test_cs11_cs12_formatar_preco`, `test_cs12_doacao_mostra_doacao_no_lugar_do_preco` | | |
| CS13 | T05 | `test_cs13_cs14_preco_anterior_so_quando_baixou` | | |
| CS14 | T05 | `test_cs13_cs14_preco_anterior_so_quando_baixou` | | |
| CS15 | T03, T16 | `test_inv09_cs15_card_sem_dados_do_anunciante` | | Respostas da API |
| CS16 | T06 | `test_inv07_cs16_indisponivel_nao_aparece_em_nenhuma_lista` | | |
| CS17 | T06 | `test_inv14_cs17_mais_recente_primeiro_e_desempate_por_id` | | |
| CS18 | T09 | | | Leitura sem cache |
| CS19 | T19, T21 | | 3, 4 | |
| CS20 | T08, T19, T21 | `test_cs20_sem_produtos_devolve_lista_vazia_sem_erro` | 5 | |
| CS21 | T10, T15, T21 | | 6 | Arquivo ausente ou corrompido; 503 |
| CS22 | T19, T21 | | 7 | |
| CS23 | T18, T21 | | 8 | |
| CS24 | T18, T20, T21 | | 9, 10 | |
| INV-07 | T06 | `test_inv07_cs16_indisponivel_nao_aparece_em_nenhuma_lista` | | |
| INV-08 | T09 | | | Leitura sem cache (CS18) |
| INV-09 | T03, T16 | `test_inv09_cs15_card_sem_dados_do_anunciante` | | Respostas da API |
| INV-10 | T13, T14, T17 | | 1, 11 | Rotas públicas e com login |
| INV-14 | T06 | `test_inv14_cs17_mais_recente_primeiro_e_desempate_por_id` | | |
| Categoria inválida (spec, seção 6) | T07, T13 | `test_vitrine_categoria_invalida_gera_erro` | | API (400) |

## Histórico

- **1.0 (15/12/2026):** primeira versão.
- **1.1 (15/12/2026):** autoria, objetivo, INV-08, dados pessoais, invariantes, suposições e conformidade com o Art. 6.2. Links do PRD e da Constituição corrigidos. Os critérios não mudaram.
- **1.2 (16/12/2026):** seção 6 registra que, no MVP, a pessoa é considerada logada, e as mensagens de erro que não aparecem na tela. Os critérios não mudaram.
- **1.3 (17/12/2026):** seção 11, com a rastreabilidade de cada critério (teste automático, roteiro manual ou trabalho futuro). A spec passa a "Concluída". Os critérios não mudaram.
- **1.4 (17/12/2026):** seção 10 alinhada ao CLAUDE.md (seção 6.2) e invariantes apontadas para o TechDesign 1.0. Quem fez login vai da página inicial direto para "Achados" (seções 2 e 6); nova seção 5.1, com a prévia visual da página "Achados". "Imperdíveis" (US17) sai da Fase 2 e vai para o MVP, em outra spec, acompanhando a revisão do PRD. Os critérios não mudaram. O roteiro manual precisa ser executado de novo. Aguarda aprovação de Amanda.
