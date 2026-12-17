# Especificação — Listagem de produtos

| Campo | Valor |
|---|---|
| Versão | 1.0 |
| Situação | Em revisão: aguarda aprovação de Amanda (seção "Aprovação") |
| Autoria | Amanda e Camilla |
| Data | 15/12/2026, atualizada em 17/12/2026 |
| Fase | MVP |
| Origem | [PRD_v1.0](PRD.md): US09 e US11 (parcial: grupo "Tipo"); RN08, RN31 e RN44; RF-DES-02, RF-DES-04 (parcial), RF-DES-05 (parcial) e RF-DES-13 |
| Regras invioláveis | [Constituição](constituicao.md), princípios 3 e 4; invariantes INV-07, INV-08, INV-09, INV-10 e INV-14 no [TechDesign 1.0](TechDesign.md#14-invariantes-de-domínio) |
| Protótipo | `prototipo/`: "Achados" e o menu lateral "Filtros" no Fluxo 2 |
| Plano e tarefas | [plano.md](plano.md) e [task.md](task.md) |

Esta especificação diz **o que** a listagem faz e **por quê**. Ela não traz decisões técnicas: rotas, dados, testes e dependências estão no [plano](plano.md). A seção 10 mostra onde cada item exigido pelo CLAUDE.md (seção 6.2) está respondido.

**Objetivo:** mostrar a quem entrou na conta todos os produtos disponíveis, do mais recente para o mais antigo, para que encontre o que quer. A pessoa pode ver só uma categoria pelo botão "Filtros". Sem login, não há listagem.

## 1. Por quê

Muitas pessoas têm produtos em bom estado parados em casa, e outras procuram usados baratos ou doações. A listagem é onde elas se encontram: sem ela, um anúncio publicado não é visto por ninguém.

Quem entra na conta quer ver tudo o que está disponível e decidir rápido o que vale abrir. Por isso, "Achados" é a primeira página depois do login, e cada produto mostra o essencial para a decisão: foto, nome, preço ou doação, condição e localização. Quem já sabe o tipo de produto que procura escolhe a categoria em "Filtros" e vê só ela.

Neste MVP, o login é a porta de entrada: sem ele, não há listagem. A vitrine pública para visitantes ("Achados da semana") é da Fase 2 no PRD.

## 2. Onde a listagem aparece

| Página | Quem vê | O que mostra |
|---|---|---|
| **"Achados"**, página principal | Usuário que fez login | Todos os produtos disponíveis, de uma vez, com o filtro por categoria no botão "Filtros" |
| Página inicial | Ninguém vê lista nela | Leva para "Achados" quem fez login, e para o login quem não fez |

O produto mais recente vem primeiro, e não há opção de mudar a ordem.

## 3. Jornadas do usuário

### J1 — Usuário vê o que está disponível

1. A pessoa entra na conta e chega em "Achados".
2. Enquanto a lista não chega, vê "Carregando produtos...".
3. Percorre todos os produtos disponíveis, do mais recente para o mais antigo.
4. Compara preço, condição e localização nos próprios cards.
5. Clica em um produto para ver os detalhes.

### J2 — Anunciante confere o próprio anúncio

1. A pessoa publica um produto e abre "Achados".
2. Vê o anúncio no começo da lista, como qualquer outra pessoa veria.
3. Depois, marca o anúncio como indisponível e abre "Achados" de novo. O produto não está mais lá.

### J3 — Algo não sai como esperado

1. Se não houver produtos, a pessoa vê uma mensagem no lugar da lista.
2. Se a lista não carregar, a pessoa é avisada e pode tentar novamente sem sair da página.

### J4 — Usuário procura um tipo de produto

1. Em "Achados", a pessoa clica em "Filtros" e abre o menu lateral.
2. No grupo "Tipo", escolhe "Livros" e vê no rodapé quantos resultados vai encontrar.
3. Clica em "Aplicar filtros" e passa a ver só os livros, com a etiqueta "Livros" acima da lista.
4. Tira a etiqueta para voltar a ver tudo.

## 4. Critérios de sucesso

### Página "Achados"

**CS01 — Ver todos os produtos disponíveis**
- **Dado que** fiz login e há 30 produtos disponíveis
- **Quando** abro "Achados"
- **Então** vejo os 30 produtos na mesma lista, do mais novo para o mais antigo

**CS02 — Sem login, nenhuma listagem**
- **Dado que** não fiz login
- **Quando** abro a página inicial ou tento abrir "Achados"
- **Então** não vejo lista de produtos e sou levado para o login

**CS03 — Abrir um produto**
- **Dado que** fiz login e estou em "Achados"
- **Quando** clico em um produto
- **Então** sou levado à página de detalhes desse produto

**CS04 — Meu próprio anúncio**
- **Dado que** fiz login e acabei de publicar um produto
- **Quando** abro "Achados"
- **Então** vejo meu anúncio em primeiro lugar, se ninguém publicou outro depois

**CS05 — Quantidade de produtos**
- **Dado que** fiz login e a lista de "Achados" carregou
- **Quando** olho acima da lista
- **Então** vejo quantos produtos ela tem: "1 produto" ou "N produtos"

### Filtro por categoria (botão "Filtros")

**CS06 — Abrir o menu de filtros**
- **Dado que** estou em "Achados"
- **Quando** clico em "Filtros"
- **Então** abre o menu lateral "Filtros" com o grupo "Tipo", com as opções "Tudo", "Moda", "Casa", "Infantil", "Livros", "Eletrônicos" e "Esporte e lazer", e a opção que está valendo vem marcada

**CS07 — Ver quantos resultados antes de aplicar**
- **Dado que** o menu "Filtros" está aberto
- **Quando** escolho uma opção de "Tipo"
- **Então** só ela fica marcada, o rodapé mostra quantos produtos ela tem ("1 resultado" ou "N resultados"), e a lista não muda até eu clicar em "Aplicar filtros". "Limpar tudo" volta a marcar "Tudo"

**CS08 — Filtrar por categoria**
- **Dado que** escolhi "Livros" no menu "Filtros"
- **Quando** clico em "Aplicar filtros"
- **Então** o menu fecha e vejo somente os produtos disponíveis de "Livros", todos, do mais novo para o mais antigo; acima da lista aparecem a etiqueta removível "Livros" e "Limpar filtros", e o botão "Filtros" mostra "1"

**CS09 — Fechar sem aplicar**
- **Dado que** o menu "Filtros" está aberto e mudei a opção escolhida
- **Quando** fecho o menu pelo "×", pela tecla Esc ou clicando fora dele
- **Então** a lista continua como estava

**CS10 — Tirar o filtro**
- **Dado que** há uma categoria aplicada
- **Quando** clico no "×" da etiqueta ou em "Limpar filtros"
- **Então** a etiqueta e o número do botão "Filtros" somem, e volto a ver todos os produtos disponíveis

**CS11 — Categoria sem produtos**
- **Dado que** não há produtos disponíveis na categoria escolhida
- **Quando** aplico o filtro
- **Então** vejo "Nada por aqui com esses filtros" e o botão "Limpar filtros", que volta a mostrar todos

### Informações de cada produto

**CS12 — Produto à venda**
- **Dado que** há uma jaqueta à venda por R$ 89
- **Quando** vejo o card dela
- **Então** encontro foto, nome, "R$ 89", localização (bairro e cidade) e a condição em uma etiqueta no canto inferior direito da foto

**CS13 — Produto para doação**
- **Dado que** há um produto para doação
- **Quando** vejo o card dele
- **Então** encontro "Doação" no lugar do preço

**CS14 — Produto que baixou de preço**
- **Dado que** um produto custava R$ 120 e agora custa R$ 89
- **Quando** vejo o card dele
- **Então** encontro "R$ 89" e o preço anterior, "R$ 120", riscado

**CS15 — Produto sem redução de preço**
- **Dado que** o preço de um produto nunca mudou ou aumentou
- **Quando** vejo o card dele
- **Então** encontro somente o preço atual

**CS16 — Dados privados**
- **Dado que** há produtos publicados
- **Quando** vejo "Achados", com ou sem filtro
- **Então** não encontro e-mail, WhatsApp nem CEP de quem anunciou

### Disponibilidade

**CS17 — Produto indisponível**
- **Dado que** um produto foi marcado como indisponível
- **Quando** abro ou atualizo "Achados", com ou sem filtro
- **Então** o produto não aparece

**CS18 — Produto disponível de novo**
- **Dado que** um produto indisponível voltou a ficar disponível
- **Quando** abro ou atualizo "Achados"
- **Então** o produto aparece na posição da sua data de publicação original

**CS19 — Produto excluído**
- **Dado que** um anúncio foi excluído
- **Quando** abro ou atualizo "Achados"
- **Então** o produto não aparece

### Carregamento, lista vazia e falha

**CS20 — Carregando**
- **Dado que** abri "Achados" ou apliquei um filtro
- **Quando** os produtos ainda não chegaram
- **Então** vejo "Carregando produtos..." e espaços reservados no lugar dos cards

**CS21 — Nenhum produto**
- **Dado que** não há produtos disponíveis e não escolhi categoria
- **Quando** a lista termina de carregar
- **Então** vejo "Ainda não há produtos por aqui."

**CS22 — Falha ao carregar**
- **Dado que** abri "Achados" ou apliquei um filtro
- **Quando** os produtos não podem ser carregados
- **Então** vejo "Não foi possível carregar os produtos." e o botão "Tentar novamente"

**CS23 — Tentar novamente**
- **Dado que** vejo a mensagem de falha
- **Quando** clico em "Tentar novamente" e os produtos carregam
- **Então** a mensagem some e vejo a lista, com o filtro que estava aplicado, sem precisar recarregar a página

### Acessibilidade

**CS24 — Avisos para leitores de tela**
- **Dado que** uso um leitor de tela
- **Quando** a lista está carregando, está vazia ou falha
- **Então** a mensagem correspondente é anunciada

**CS25 — Uso pelo teclado**
- **Dado que** navego só pelo teclado
- **Quando** uso o botão "Filtros", as opções e os botões do menu, as etiquetas e os produtos de "Achados"
- **Então** consigo acionar cada um e vejo qual está em foco; com o menu aberto, o foco fica dentro dele

## 5. Fora do escopo

**No MVP, mas em outra especificação:**

- busca por palavras (US10) e os grupos "Condição" e "Venda ou doação" do menu "Filtros" (US11), com a combinação entre busca e filtros;
- página de detalhes do produto (US12);
- cadastro e login (US01 e US02);
- favoritar e página "Meus favoritos" (US16);
- "Imperdíveis pra você" (US17), que depende dos favoritos;
- publicar, editar, excluir e mudar a disponibilidade (US03 a US08 e US14).

**Fase 2:**

- vitrine pública "Achados da semana" para visitantes (US09, primeiro critério; RF-DES-01; RN45);
- ordenar a lista e mostrar a distância até o produto (US31);
- "Sugeridos pra você" (US18).

**Não incluído nesta versão:**

- dividir a lista em páginas ou carregar aos poucos;
- atualizar a lista sozinha enquanto a página está aberta;
- escolher mais de uma categoria ao mesmo tempo (o protótipo também marca uma só).

### 5.1 Prévia visual na página "Achados"

Por decisão da dupla em 17/12/2026, a página "Achados" mostra o visual do protótipo, inclusive partes de outras specs, **sem funcionamento**. Nada abaixo salva ou busca; os critérios destas partes continuam nas specs de cada funcionalidade.

| Parte da tela | Origem no protótipo | O que acontece hoje | Onde será especificada |
|---|---|---|---|
| Topo com "Achados", "Favoritos" e menu da conta com "Meus pedidos" e "Meus anúncios" | Protótipo do MVP, Fluxo 2 | "Achados" funciona; os outros não abrem nada | Favoritos (US16), pedidos e anúncios |
| Campo de busca e "Buscar" | Protótipo do MVP, Fluxo 2 | Não buscam | Busca (US10) |
| Coração nos cards | Protótipo do MVP, Fluxo 2 | Muda de cor ao clicar, mas nada é salvo e some ao recarregar | Favoritos (US16) |
| Faixa "Imperdíveis pra você", com carrossel e régua do coração | Protótipo completo (Fase 2), Fluxo 2 | Mostra os produtos que baixaram de preço, de qualquer pessoa, e não só os favoritos. Não muda com o filtro | Imperdíveis (US17), no MVP |

O botão "Filtros" não é prévia: o grupo "Tipo" funciona (CS06 a CS11). Os grupos "Condição" e "Venda ou doação" não aparecem no menu, porque são de outra spec.

`[SUPOSIÇÃO - VALIDAR]` A Constituição (princípio 5) diz que o que está fora do escopo da spec não deve ser implementado. A dupla tratou estas partes como prévia visual, sem regra de negócio. A US17 ("Imperdíveis") é do MVP, mas só funciona de verdade depois da spec de favoritos (US16) e da sua própria spec. A US18 ("Sugeridos pra você") continua na Fase 2 e não aparece na tela. Os textos da prévia estão no [CLAUDE.md](../CLAUDE.md), seção "Textos da prévia visual".

## 6. Decisões tomadas nesta especificação

O PRD não definia estes pontos. A equipe decidiu:

| Ponto | Decisão |
|---|---|
| Quantidade em "Achados" (15/12/2026) | Todos de uma vez, com ou sem categoria |
| Lista vazia e falha ao carregar (15/12/2026) | Mensagens dos critérios CS21 a CS23 |
| Login no MVP (16/12/2026) | O login é de outra funcionalidade. Até ela existir, a aplicação considera a pessoa logada, para que "Achados" possa ser usada e demonstrada. O CS02 continua valendo: sem login, não há lista |
| Página inicial (17/12/2026) | Não mostra lista. Leva para "Achados" quem fez login e para o login quem não fez |
| Filtro por categoria (17/12/2026) | Só o grupo "Tipo" do menu lateral da US11 (variante A), com uma categoria por vez. Os textos são os do protótipo e da US11: "Filtros", "Tipo", "Tudo", "Limpar tudo", "N resultados", "Aplicar filtros", "Fechar filtros", "Tirar filtro …", "Limpar filtros" e "Nada por aqui com esses filtros". O PRD pede "Limpar busca e filtros" no vazio, mas, como a busca é de outra spec, o botão usa "Limpar filtros" |
| Quantidade acima da lista (17/12/2026) | "1 produto" ou "N produtos", como no protótipo (CS05) |
| Prévia visual (17/12/2026) | A página "Achados" mostra partes de outras specs só como visual, sem funcionamento (seção 5.1) |
| Mensagens de erro que não aparecem na tela (16/12/2026) | "Não autorizado." quando alguém sem login pede a lista de "Achados" (CS02); "Categoria inválida." quando a categoria pedida não é uma das 6 do PRD; "Erro interno." quando acontece uma falha inesperada. Na tela, a pessoa vê só as mensagens dos critérios CS21 a CS23 e CS11 |

Não há questões em aberto.

## 7. Dados pessoais

A listagem não coleta nenhum dado. A categoria escolhida não é guardada. Os cards mostram só dados do anúncio: foto, nome, preço, condição, categoria e bairro e cidade informados no anúncio (RN43). Nome, e-mail, WhatsApp e CEP de quem anunciou não aparecem (CS16).

## 8. Invariantes afetadas

| Invariante | O que garante | Critérios |
|---|---|---|
| INV-07 | Anúncio indisponível não aparece na listagem | CS17, CS18 |
| INV-08 | Anúncio excluído não volta a aparecer | CS19 |
| INV-09 | E-mail, WhatsApp e CEP não aparecem | CS16 |
| INV-10 | Sem login, nenhuma listagem | CS02 |
| INV-14 | Do mais recente para o mais antigo, sem opção de ordenar, também com filtro | CS08, CS01, CS04, CS18 |

## 9. Suposições

- O preço anterior (CS14) é registrado pela funcionalidade de edição de anúncio quando o preço baixa. Se ela não registrar, o card mostra só o preço atual (CS15).
- O protótipo não compartilha estado entre pranchetas. Por isso, a jornada J2 (ver o próprio anúncio em "Achados") só pode ser verificada no produto, não no protótipo.
- Quando a spec da busca (US10) e a dos outros grupos de filtros forem escritas, elas acrescentam grupos ao mesmo menu "Filtros" e combinam com a categoria. Esta spec não decide como.

## 10. Conformidade com o CLAUDE.md (seção 6.2)

O conteúdo de uma spec está no [CLAUDE.md](../CLAUDE.md), seção 6.2, que guarda a numeração do antigo Art. 6.2 da Constituição. Os itens 10 e 11 ficam no plano, para que esta spec continue dizendo só o quê e o porquê.

| Item da seção 6.2 | Onde está |
|---|---|
| 1. Identificação | Cabeçalho |
| 2. Objetivo | Abertura |
| 3. Histórias, regras, requisitos e fase | Cabeçalho ("Origem" e "Fase") |
| 4. Fora do escopo, inclusive Fase 2 | Seção 5 |
| 5. Critérios Dado/Quando/Então com as mensagens do PRD | Seção 4. As mensagens de CS21 a CS23 estão no PRD_v1.0 desde a revisão de 15/12/2026 (US09); a de CS11, na US10 |
| 6. Telas e quem pode acessar cada uma | Seção 2. As rotas estão no [plano](plano.md), seção 3.2 |
| 7. Dados pessoais envolvidos | Seção 7. O armazenamento está no [plano](plano.md), seção 1.1 |
| 8. Erros e casos de borda | Jornada J3, CS18, CS21 a CS23, CS09 e CS11 |
| 9. Invariantes afetadas | Seção 8. Como cada uma é garantida está no [plano](plano.md), seção 1 |
| 12. Questões em aberto e suposições | Seções 6 e 9 |
| 10 e 11 (no plano). Plano de testes e dependências novas | Seção 11 e [task.md](task.md); [plano](plano.md), seção 7: só `pytest`, de desenvolvimento |

## 11. Rastreabilidade

Situação em 17/12/2026. Mostra como cada critério e cada invariante é verificado.

- **Teste automático:** função de [`tests/test_listagem.py`](../tests/test_listagem.py). Os 17 casos passam.
- **Roteiro:** linha de [`tests/roteiro-tela.md`](../tests/roteiro-tela.md). Em 17/12/2026, o agente de IA executou o roteiro a pedido de Camilla e as 15 linhas passaram; ainda falta Amanda executá-lo ou conferi-lo.
- **Futuro:** teste automático que ficou para depois (README, "O que fica para depois").
- **Tarefa:** a tarefa do [task.md](task.md) que construiu o critério.

| Critério | Tarefa | Teste automático (`test_listagem.py`) | Roteiro | Futuro |
|---|---|---|---|---|
| CS01 | T08, T14 | `test_cs01_achados_nao_tem_limite` | | API com login |
| CS02 | T14, T17 | | 1 | API (401) e páginas (303) |
| CS03 | T20, T21 | | 2 | |
| CS04 | T08 | `test_inv14_cs18_mais_recente_primeiro_e_desempate_por_id` (ordem) | | |
| CS05 | T18, T19 | | 3 | |
| CS06 | T18 | | 4 | |
| CS07 | T18 | | 5 | |
| CS08 | T07, T13, T18 | `test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem` | 6 | Filtro pela API |
| CS09 | T18 | | 7 | |
| CS10 | T18 | | 8 | |
| CS11 | T07, T18 | `test_cs21_sem_produtos_devolve_lista_vazia_sem_erro` (categoria sem produtos) | 9 | |
| CS12 | T04, T05 | `test_cs12_cs13_formatar_preco` | | |
| CS13 | T04, T05 | `test_cs12_cs13_formatar_preco`, `test_cs13_doacao_mostra_doacao_no_lugar_do_preco` | | |
| CS14 | T05 | `test_cs14_cs15_preco_anterior_so_quando_baixou` | | |
| CS15 | T05 | `test_cs14_cs15_preco_anterior_so_quando_baixou` | | |
| CS16 | T03, T16 | `test_inv09_cs16_card_sem_dados_do_anunciante` | | Respostas da API |
| CS17 | T06 | `test_inv07_cs17_indisponivel_nao_aparece_em_nenhuma_lista` | | |
| CS18 | T06 | `test_inv14_cs18_mais_recente_primeiro_e_desempate_por_id` | | |
| CS19 | T09 | | | Leitura sem cache |
| CS20 | T19, T21 | | 10 | |
| CS21 | T08, T19, T21 | `test_cs21_sem_produtos_devolve_lista_vazia_sem_erro` | 11 | |
| CS22 | T10, T15, T21 | | 12 | Arquivo ausente ou corrompido; 503 |
| CS23 | T19, T21 | | 13 | |
| CS24 | T18, T21 | | 14 | |
| CS25 | T18, T20, T21 | | 15 | |
| INV-07 | T06 | `test_inv07_cs17_indisponivel_nao_aparece_em_nenhuma_lista` | | |
| INV-08 | T09 | | | Leitura sem cache (CS19) |
| INV-09 | T03, T16 | `test_inv09_cs16_card_sem_dados_do_anunciante` | | Respostas da API |
| INV-10 | T14, T17 | | 1 | Rotas com login |
| INV-14 | T06 | `test_inv14_cs18_mais_recente_primeiro_e_desempate_por_id`, `test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem` | | |
| Categoria inválida (seção 6) | T07, T13 | `test_achados_categoria_invalida_gera_erro` | | API (400) |

## Aprovação (CLAUDE.md, seção 6.3)

Checklist preenchido por Camilla, que escreveu o texto atual. Quem aprova é Amanda (CLAUDE.md, seção 6.1, passo 4). Ao aprovar, ela marca a linha final e muda a "Situação" no cabeçalho.

| Pergunta | Resposta |
|---|---|
| Tudo o que ela propõe está no PRD_v1.0? | Sim: US09 e US11 (grupo "Tipo"). Ressalva: a quantidade "N produtos" (CS05) vem do protótipo; no PRD, a quantidade de resultados aparece na US10 (seção 6) |
| Nada da Fase 2 entrou no MVP? | Sim. A vitrine pública é da Fase 2 (seção 5). A faixa "Imperdíveis" é da US17, que está no MVP |
| Nenhum princípio ou invariante é violado? | Sim, com a ressalva da prévia visual e do princípio 5, marcada como `[SUPOSIÇÃO - VALIDAR]` (seção 5.1) |
| Cada critério pode ser verificado por um teste? | Sim. Os de tela, por enquanto, pelo roteiro manual (seção 11) |
| Cada tela diz quem pode acessá-la? | Sim (seção 2) |
| Os dados pessoais envolvidos são só os permitidos na fase? | Sim (seção 7) |
| Nenhuma decisão técnica entrou na spec? | Sim. Rotas e menu `<dialog>` estão no plano |
| Nenhuma questão em aberto impede a construção? | Sim (seção 6) |

O código foi construído antes desta aprovação, o que desvia do CLAUDE.md, seção 6.1 (registrado em [revisao.md](revisao.md), "Aceito com ressalva"). Se Amanda pedir mudanças, a spec, os testes e o código são ajustados antes da entrega.

- [ ] Aprovada por Amanda em __/__/2026, depois de executar o [roteiro manual](../tests/roteiro-tela.md) e revisar o código (CLAUDE.md, seção 6.4)

## Histórico

- **1.0 (15/12/2026, atualizada em 17/12/2026):** primeira versão. A listagem é a página "Achados", só com login, com o filtro por categoria no botão "Filtros". Aguarda aprovação de Amanda.
