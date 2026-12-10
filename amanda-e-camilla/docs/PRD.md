# PRD — Desapega Aí

---

## 1. Dados do projeto

| **Campo**     | **Descrição**   |
| ------------- | --------------- |
| Projeto | Desapega Aí     |
| Tipo          | Aplicação web  |
| Situação      | Em planejamento |

---

## 2. Objetivo

- Permitir a publicação de produtos para venda ou doação.
- Facilitar a busca por produtos disponíveis.
- Conectar anunciantes e interessados.
- Incentivar o consumo consciente e o reaproveitamento de produtos.

---

## 3. Contexto e alinhamento estratégico

Muitas pessoas possuem produtos em bom estado que não utilizam mais, mas encontram dificuldades para encontrar interessados. Ao mesmo tempo, outras pessoas procuram produtos usados por preços acessíveis ou disponíveis para doação.

O Desapega Aí propõe conectar essas pessoas por meio de uma plataforma simples para anunciar, encontrar e reaproveitar produtos.

---

## 4. Premissas

- O usuário precisará criar uma conta para publicar anúncios.
- Cada anúncio deverá conter nome, descrição, categoria, condição e foto.
- O anunciante deverá escolher entre venda e doação.
- Produtos para venda deverão ter preço informado.
- Produtos para doação não terão preço.
- Os usuários serão responsáveis pelas informações dos anúncios.

---

## 5. Histórias e Critérios de Aceite

Cada história descreve quem é o usuário, o que deseja fazer e por quê.

### US01 — Cadastro de usuário

**História de usuário:**

Como visitante, quero criar uma conta na plataforma para poder publicar anúncios.

**Critérios de aceite:**

- **Dado que** estou na página de cadastro;
- **Quando** preencher meu nome, e-mail e senha com informações válidas;
- **Então** o sistema deverá criar minha conta.
- O sistema não deverá permitir o cadastro de e-mails duplicados.
- O sistema deverá validar os campos obrigatórios.

### US02 — Autenticação

**História de usuário:**

Como usuário cadastrado, quero acessar minha conta para utilizar minhas funcionalidades pessoais.

**Critérios de aceite:**

- **Dado que** possuo uma conta cadastrada;
- **Quando** informar minhas credenciais corretamente;
- **Então** o sistema deverá permitir meu acesso.
- O sistema deverá apresentar uma mensagem de erro caso as credenciais sejam inválidas.

### US03 — Publicação de produto

**História de usuário:**

Como anunciante, quero cadastrar um produto para disponibilizá-lo a outras pessoas.

**Critérios de aceite:**

- **Dado que** estou autenticado na plataforma;
- **Quando** preencher os campos obrigatórios e confirmar a publicação;
- **Então** o sistema deverá cadastrar o produto e disponibilizá-lo na listagem pública.
- O anúncio deverá conter nome, descrição, categoria, condição e pelo menos uma foto.
- O sistema deverá impedir a publicação com campos obrigatórios incompletos.

### US04 — Definição da modalidade do anúncio

**História de usuário:**

Como anunciante, quero escolher entre venda e doação para definir como desejo disponibilizar meu produto.

**Critérios de aceite:**

- **Dado que** estou cadastrando um produto;
- **Quando** selecionar a modalidade do anúncio;
- **Então** o sistema deverá identificar o produto como disponível para venda ou doação.
- Apenas uma modalidade poderá ser selecionada por anúncio.
- A seleção da modalidade deverá ser obrigatória.

### US05 — Definição do preço

**História de usuário:**

Como anunciante, quero informar o preço de um produto à venda para comunicar seu valor aos interessados.

**Critérios de aceite:**

- **Dado que** selecionei a modalidade de venda;
- **Quando** informar o preço do produto;
- **Então** o sistema deverá registrar e apresentar seu valor no anúncio.
- O preço deverá ser superior a zero.
- Produtos destinados à doação não deverão possuir preço.

### US06 — Edição de anúncio

**História de usuário:**

Como anunciante, quero editar meus anúncios para corrigir ou atualizar suas informações.

**Critérios de aceite:**

- **Dado que** possuo um anúncio cadastrado;
- **Quando** alterar suas informações e salvar;
- **Então** o sistema deverá atualizar o anúncio.
- Apenas o proprietário poderá editar o anúncio.
- Os campos obrigatórios deverão permanecer válidos.

### US07 — Exclusão de anúncio

**História de usuário:**

Como anunciante, quero excluir meus anúncios para remover produtos que não desejo mais disponibilizar.

**Critérios de aceite:**

- **Dado que** possuo um anúncio cadastrado;
- **Quando** solicitar e confirmar sua exclusão;
- **Então** o sistema deverá removê-lo da listagem pública.
- Apenas o proprietário poderá excluir o anúncio.
- O sistema deverá solicitar confirmação antes da exclusão.

### US08 — Gerenciamento de disponibilidade

**História de usuário:**

Como anunciante, quero marcar um produto como indisponível para evitar novos contatos após sua venda ou doação.

**Critérios de aceite:**

- **Dado que** possuo um produto anunciado;
- **Quando** alterar sua disponibilidade;
- **Então** o sistema deverá atualizar o status do anúncio.
- Apenas o proprietário poderá alterar sua disponibilidade.
- Produtos indisponíveis não deverão ser apresentados como disponíveis para negociação.

### US09 — Visualização de produtos

**História de usuário:**

Como visitante, quero visualizar os produtos disponíveis na plataforma para encontrar itens do meu interesse.

**Critérios de aceite:**

- **Dado que** estou acessando a plataforma;
- **Quando** acessar a listagem de produtos;
- **Então** o sistema deverá apresentar os anúncios disponíveis.
- Cada anúncio deverá apresentar foto, nome, modalidade e preço, quando aplicável.
- A visualização não deverá exigir autenticação.

### US10 — Busca de produtos

**História de usuário:**

Como interessado, quero buscar produtos por palavras-chave para encontrar itens específicos.

**Critérios de aceite:**

- **Dado que** estou na listagem de produtos;
- **Quando** inserir um termo no campo de busca;
- **Então** o sistema deverá apresentar os produtos compatíveis com a pesquisa.
- Caso não existam resultados, o sistema deverá informar ao usuário.

### US11 — Filtragem de produtos

**História de usuário:**

Como interessado, quero filtrar produtos por categoria, condição e modalidade para encontrar itens adequados às minhas necessidades.

**Critérios de aceite:**

- **Dado que** estou visualizando a listagem de produtos;
- **Quando** selecionar um ou mais filtros;
- **Então** o sistema deverá apresentar apenas os produtos que atendam aos critérios selecionados.
- O usuário deverá conseguir combinar diferentes filtros.
- O usuário deverá conseguir remover os filtros aplicados.

### US12 — Visualização dos detalhes de um produto

**História de usuário:**

Como interessado, quero visualizar os detalhes de um produto para avaliar se tenho interesse em adquiri-lo.

**Critérios de aceite:**

- **Dado que** estou visualizando a listagem de produtos;
- **Quando** selecionar um anúncio;
- **Então** o sistema deverá apresentar suas informações detalhadas.
- Deverão ser exibidos nome, descrição, foto, categoria, condição, modalidade e preço, quando aplicável.

### US13 — Contato com o anunciante

**História de usuário:**

Como interessado, quero entrar em contato com o anunciante para negociar a compra ou solicitar a doação de um produto.

**Critérios de aceite:**

- **Dado que** estou visualizando um produto disponível;
- **Quando** selecionar a opção de contato;
- **Então** o sistema deverá disponibilizar um meio de comunicação com o anunciante responsável pelo produto.
- O contato deverá estar associado ao anunciante correto.

### US14 — Visualização dos meus anúncios

**História de usuário:**

Como anunciante, quero visualizar todos os meus anúncios para acompanhar e gerenciar minhas publicações.

**Critérios de aceite:**

- **Dado que** estou autenticado na plataforma;
- **Quando** acessar a área de gerenciamento dos meus anúncios;
- **Então** o sistema deverá apresentar todos os produtos cadastrados por mim.
- Cada anúncio deverá apresentar seu status de disponibilidade.
- O usuário deverá ter acesso às opções de edição, exclusão e alteração de disponibilidade.
- O sistema não deverá apresentar anúncios de outros usuários nessa área.

---

## 6. Interação e design

Protótipo navegável: a ser produzido na Aula 04 (Claude Design).

---

## 7. Perguntas em aberto

- Q01 — O interessado precisará estar autenticado para entrar em contato com um anunciante?
- Q02 — Quais informações pessoais serão obrigatórias para criar uma conta?
- Q03 — Como será realizado o contato entre anunciante e interessado: WhatsApp, e-mail ou chat interno?
- Q04 — Os anúncios deverão apresentar a localização dos produtos?
- Q05 — Quais categorias de produtos estarão disponíveis?
- Q06 — Quais opções de condição do produto serão disponibilizadas?
- Q07 — Qual será a quantidade máxima de fotos por anúncio?
- Q08 — Haverá um limite de anúncios por usuário?
- Q09 — Produtos vendidos ou doados deverão ser ocultados ou sinalizados como indisponíveis?
- Q10 — Os anúncios precisarão de aprovação antes de serem publicados?
- Q11 — Quais tipos de produtos serão proibidos na plataforma?
- Q12 — Os usuários poderão denunciar anúncios ou outros usuários?
- Q13 — Os anúncios terão prazo de validade ou permanecerão publicados indefinidamente?
- Q14 — Será possível reservar um produto durante uma negociação?
- Q15 — Quais informações do anunciante estarão publicamente disponíveis?
- Q16 — A plataforma será destinada apenas a pessoas físicas ou também a empresas e instituições?
- Q17 — A plataforma atenderá uma região específica ou todo o território nacional?
- Q18 — A plataforma será totalmente gratuita ou possuirá alguma forma de monetização futuramente?
- Q19 — O usuário poderá excluir sua conta? O que acontecerá com seus anúncios?
- Q20 — Como os anúncios serão ordenados na listagem inicial?

---

## 8. Fora do escopo

- FS01 — Pagamentos integrados: a plataforma não realizará transações financeiras entre usuários.
- FS02 — Sistema de entrega e logística: a retirada ou entrega dos produtos será de responsabilidade dos envolvidos na negociação.
- FS03 — Chat interno: a comunicação entre os usuários deverá ocorrer por canais externos.
- FS04 — Avaliações e reputação: não haverá sistema de classificação ou avaliação dos usuários.
- FS05 — Aplicativo mobile nativo: a primeira versão será disponibilizada exclusivamente como aplicação web.
- FS06 — Recomendações personalizadas: não serão utilizados algoritmos de recomendação baseados no comportamento dos usuários.
- FS07 — Inteligência artificial: não haverá geração automática de descrições, classificação de produtos ou sugestões de preços por IA.
- FS08 — Geolocalização avançada: não haverá rastreamento em tempo real ou cálculo de rotas.
- FS09 — Integração com redes sociais: não haverá publicação automática de anúncios em plataformas externas.
- FS10 — Anúncios patrocinados: não haverá cobrança para destacar ou impulsionar anúncios.
- FS11 — Leilões: a plataforma não permitirá disputas de preço ou sistemas de lances.
- FS12 — Troca de produtos: a plataforma contemplará exclusivamente as modalidades de venda e doação.
- FS13 — Mediação de conflitos: a plataforma não realizará a intermediação de disputas comerciais entre usuários.
- FS14 — Notificações avançadas: não haverá alertas personalizados sobre novos produtos ou alterações de preços.
- FS15 — Relatórios e indicadores avançados: não serão disponibilizados dashboards de desempenho dos anúncios aos anunciantes.
