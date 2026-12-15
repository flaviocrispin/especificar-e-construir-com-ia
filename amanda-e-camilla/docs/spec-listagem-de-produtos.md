# Especificação — Listagem de produtos

| Campo | Valor |
|---|---|
| Versão | 1.0 |
| Situação | Rascunho, aguardando aprovação |
| Data | 15/12/2026 |
| Fase | MVP |
| Origem | [PRD_v2.0](PRD_v2.0.md): US09; RN08, RN31, RN44 e RN45; RF-DES-01, RF-DES-02 e RF-DES-13 |
| Regras invioláveis | [Constituição](../../constitution.md): INV-07, INV-09, INV-10 e INV-14 |

Esta especificação diz **o que** a listagem faz e **por quê**. Ela não traz decisões técnicas.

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
- publicar, editar, excluir e mudar a disponibilidade (US03 a US08 e US14).

**Fase 2:**

- ordenar a lista e mostrar a distância até o produto (US31);
- "Imperdíveis pra você" (US17);
- "Sugeridos pra você" (US18).

**Não incluído nesta versão:**

- dividir a lista em páginas ou carregar aos poucos;
- atualizar a lista sozinha enquanto a página está aberta;
- link "Ver todos" da vitrine, que aparece no protótipo, porque visitantes só veem a vitrine.

## 6. Decisões tomadas nesta especificação

O PRD não definia estes pontos. A equipe decidiu em 15/12/2026:

| Ponto | Decisão |
|---|---|
| Produtos da vitrine | Os 8 mais recentes, de qualquer data |
| Quantidade em "Achados" | Todos de uma vez |
| Lista vazia e falha ao carregar | Mensagens dos critérios CS20 a CS22 |

Estes pontos seguem o comportamento atual do protótipo:

- a categoria é escolhida entre todos os produtos, não só entre os 8 exibidos (CS04);
- clicar em um produto da vitrine não abre nada (CS06).

Não há questões em aberto.
