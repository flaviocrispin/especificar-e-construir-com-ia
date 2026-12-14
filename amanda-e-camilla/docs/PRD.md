# PRD — Desapega Aí

> **Versão 2.0 — revisada em 14/12/2026.** Esta versão alinha o PRD ao protótipo navegável (`prototipo/`) e incorpora as decisões de negócio sobre pagamento simulado, entrega, retirada e frete. O protótipo é a referência visual e de fluxo. Quando uma decisão aprovada ainda não aparece no protótipo, o item está marcado com **⚠ Ajustar protótipo**.

---

## 1. Informações do projeto

| **Campo**  | **Descrição**                                                  |
| ---------- | -------------------------------------------------------------- |
| Projeto    | Desapega Aí                                                    |
| Tipo       | Aplicação web (projeto acadêmico)                              |
| Equipe     | Amanda e Camilla                                               |
| Situação   | Em especificação, com protótipo navegável produzido na Aula 04 |
| Protótipo  | `prototipo/` (ver seção 12)                                    |

---

## 2. Objetivo do produto

- Permitir a publicação de produtos usados para venda ou doação.
- Facilitar a busca por produtos disponíveis.
- Conectar anunciantes e interessados.
- Permitir que o comprador monte um pedido, escolha entre entrega e retirada e conclua o pedido com um **pagamento simulado**.
- Incentivar o consumo consciente e o reaproveitamento de produtos.

---

## 3. Contexto e problema

Muitas pessoas têm produtos em bom estado que não usam mais, mas têm dificuldade para encontrar interessados. Ao mesmo tempo, outras pessoas procuram produtos usados por preços acessíveis ou disponíveis para doação.

O Desapega Aí conecta essas pessoas em uma plataforma simples para anunciar, encontrar e reaproveitar produtos. O lema apresentado no protótipo resume a proposta: *"Vende, doa, acha. Desapega aí!"*.

---

## 4. Público-alvo e usuários

| **Perfil**                 | **Descrição**                                                                                                    |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Visitante                  | Pessoa sem conta ou sem sessão ativa. Vê a página inicial pública e pode criar conta ou entrar.                   |
| Usuário cadastrado         | Pessoa autenticada. Uma mesma conta pode atuar como interessado (comprador) e como anunciante.                    |
| Interessado / comprador    | Usuário que busca produtos, salva favoritos, faz perguntas, monta o carrinho, faz pedidos e pede doações.        |
| Anunciante (vendedor/doador) | Usuário que publica, edita, exclui e gerencia a disponibilidade dos próprios anúncios e informa o frete.        |

---

## 5. Premissas e regras de negócio

### 5.1 Premissas

- P01 — O usuário precisa criar uma conta para publicar anúncios, favoritar, perguntar, comprar e pedir doações.
- P02 — Os usuários são responsáveis pelas informações dos anúncios. Ao publicar, o anunciante confirma que as informações são verdadeiras.
- P03 — A plataforma não cobra taxas dos usuários.
- P04 — **O pagamento é apenas simulado.** Não há cobrança financeira real nem integração com bancos, cartões ou gateways de pagamento.
- P05 — A organização da entrega ou da retirada é responsabilidade do comprador e do anunciante. Não há integração com transportadoras.

### 5.2 Regras de negócio

**Anúncios**

- RN01 — Todo anúncio deve ter: pelo menos 1 foto (máximo 5), nome, descrição, categoria, condição e modalidade (venda ou doação).
- RN02 — Cada anúncio tem uma única modalidade: venda ou doação.
- RN03 — Anúncios de venda devem ter preço maior que zero.
- RN04 — Anúncios de doação não têm preço e são exibidos com a etiqueta "Grátis" (no detalhe) ou "Doação" (nos cards).
- RN05 — Categorias disponíveis: Moda, Casa, Infantil, Livros, Eletrônicos e Esporte e lazer.
- RN06 — Condições disponíveis: Novo com etiqueta, Seminovo, Usado e Com marcas de uso.
- RN07 — Apenas o proprietário pode editar, excluir ou alterar a disponibilidade de um anúncio.
- RN08 — Anúncios marcados como indisponíveis deixam de aparecer na listagem pública e continuam visíveis, sinalizados, em "Meus anúncios".
- RN09 — A exclusão de um anúncio é definitiva e exige confirmação.
- RN10 — Anúncios de venda devem informar o **valor do frete**, definido pelo vendedor. **⚠ Ajustar protótipo** (o formulário ainda não tem esse campo).

**Entrega, retirada e frete**

- RN11 — Para cada produto do pedido, o comprador escolhe entre **entrega** e **retirada**.
- RN12 — Entrega de produto vendido: o frete é o valor informado pelo vendedor no anúncio. O sistema não calcula o frete automaticamente.
- RN13 — Retirada: não há cobrança de frete.
- RN14 — Doação com entrega: o interessado paga **somente o frete**, de acordo com a distância. A forma de definir esse valor está pendente (Q26).
- RN15 — Doação com retirada: não há nenhum valor a pagar.
- RN16 — Cada produto vem de um anunciante diferente, por isso os fretes são somados item a item.
- RN17 — O valor total (produtos + fretes) deve ser apresentado antes da finalização do pedido.

**Pedidos e pagamento**

- RN18 — Somente produtos de venda entram no carrinho. Doações são pedidas diretamente na página do produto.
- RN19 — O pagamento é simulado. O comprador escolhe uma das formas fictícias: Pix, cartão de crédito, cartão de débito ou boleto.
- RN20 — Após uma simulação bem-sucedida, o sistema exibe a mensagem e o status **"Pagamento aprovado"**.
- RN21 — Nenhuma simulação gera cobrança real nem envia dados a instituições financeiras.
- RN22 — Para finalizar um pedido, o comprador informa um WhatsApp com DDD (mínimo de 10 dígitos).
- RN23 — Após o pedido, o anunciante é avisado e combina a entrega ou a retirada diretamente com o comprador.
- RN24 — Após o pedido, os anúncios envolvidos ficam reservados enquanto as partes conversam. A duração e as regras da reserva estão pendentes (Q14).

**Conta e perfil**

- RN25 — Cadastro: nome, e-mail e senha são obrigatórios. A senha deve ter no mínimo 8 caracteres.
- RN26 — Não é permitido cadastrar um e-mail que já tenha conta.
- RN27 — No perfil, nome, e-mail e WhatsApp são obrigatórios. Bairro/cidade e "Sobre você" são opcionais. "Sobre você" aceita até 160 caracteres.
- RN28 — O WhatsApp só aparece publicamente nos anúncios se o usuário ativar a opção "Mostrar meu WhatsApp nos anúncios". Com a opção desligada, o contato só aparece depois de um pedido.
- RN29 — Informações públicas do anunciante: nome, bairro/cidade, data de entrada na plataforma, quantidade de anúncios e, se autorizado, WhatsApp.
- RN30 — Para trocar a senha, o usuário informa a senha atual e uma nova senha de no mínimo 8 caracteres.
- RN31 — Ao excluir a conta, todos os anúncios do usuário saem do ar e os favoritos são apagados. A ação não pode ser desfeita.

---

## 6. Histórias de usuário e critérios de aceitação

> As histórias US01 a US14 vêm da versão 1.0 e foram revisadas. As histórias US15 a US29 são novas e cobrem funcionalidades presentes no protótipo ou aprovadas como decisão de negócio.

### 6.1 Cadastro e autenticação

#### US01 — Cadastro de usuário

Como visitante, quero criar uma conta na plataforma, para poder anunciar, favoritar e fazer pedidos.

**Critérios de aceitação:**

- **Dado que** estou na tela "Criar conta", **quando** preencho nome, e-mail e senha válidos e clico em "Criar conta", **então** a conta é criada e vejo a mensagem "Conta criada, {primeiro nome}!".
- A tela de sucesso informa que uma confirmação foi enviada para o e-mail cadastrado e oferece o botão "Entrar na minha conta".
- Campo vazio exibe a mensagem do campo: "Conta pra gente seu nome.", "Informe seu e-mail." ou "Crie uma senha.".
- E-mail em formato inválido exibe "Esse e-mail parece incompleto.".
- Senha com menos de 8 caracteres exibe "A senha precisa de pelo menos 8 caracteres.".
- E-mail já cadastrado exibe "Esse e-mail já tem conta. Quer entrar?".
- A tela tem um link "Entrar" para quem já tem conta.

#### US02 — Autenticação

Como usuário cadastrado, quero entrar na minha conta, para usar minhas funcionalidades pessoais.

**Critérios de aceitação:**

- **Dado que** tenho uma conta, **quando** informo e-mail e senha corretos e clico em "Entrar", **então** acesso a página principal logada ("Achados").
- Com e-mail ou senha vazios, o sistema exibe "Preencha e-mail e senha para entrar.".
- Com credenciais inválidas, o sistema exibe "E-mail ou senha incorretos. Ainda não tem conta? Crie uma abaixo.".
- A tela tem um link para "Criar conta".

#### US29 — Sair da conta *(nova)*

Como usuário autenticado, quero sair da minha conta, para encerrar minha sessão com segurança.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** clico em "Sair" no menu, **então** minha sessão é encerrada e volto para a página inicial pública.

### 6.2 Publicação e gerenciamento de anúncios

#### US03 — Publicação de produto

Como anunciante, quero cadastrar um produto, para disponibilizá-lo a outras pessoas.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** clico em "Anunciar produto", preencho os campos obrigatórios e clico em "Publicar anúncio", **então** o sistema abre a confirmação "Confirmar anúncio de venda" ou "Confirmar anúncio de doação".
- A confirmação mostra o resumo (nome, categoria, condição, quantidade de fotos e preço) e as opções "Revisar" e "Publicar agora".
- Ao clicar em "Publicar agora", vejo "Produto publicado!" e o anúncio aparece na página inicial e em "Meus anúncios".
- Os campos obrigatórios são marcados com * e são: fotos (1 a 5), nome, descrição, categoria, condição e modalidade.
- Se faltar algum campo, o sistema mostra o resumo "Faltam N coisas para publicar." e destaca cada campo em vermelho com sua mensagem.
- Durante o preenchimento, a "Prévia do anúncio" mostra como o card vai aparecer.

#### US04 — Definição da modalidade do anúncio

Como anunciante, quero escolher entre venda e doação, para definir como meu produto será disponibilizado.

**Critérios de aceitação:**

- **Dado que** estou cadastrando um produto, **quando** seleciono "Quero vender" ou "Quero doar", **então** o anúncio é identificado com essa modalidade.
- Apenas uma modalidade pode ser selecionada.
- Sem modalidade, o sistema exibe "Escolha se é venda ou doação.".

#### US05 — Definição do preço

Como anunciante, quero informar o preço de um produto à venda, para comunicar seu valor aos interessados.

**Critérios de aceitação:**

- **Dado que** selecionei "Quero vender", **então** o campo "Preço (R$)" é exibido e é obrigatório.
- Preço vazio exibe "Informe o preço."; preço igual ou menor que zero exibe "O preço precisa ser maior que zero.".
- **Dado que** selecionei "Quero doar", **então** o campo de preço não é exibido e aparece o aviso "Doações não têm preço. O anúncio aparece com a etiqueta 'Grátis'.".

#### US15 — Informação do frete no anúncio *(nova)* — ⚠ Ajustar protótipo

Como vendedor, quero informar o valor do frete no anúncio, para que o comprador saiba o custo total antes de fechar o pedido.

**Critérios de aceitação:**

- **Dado que** selecionei "Quero vender", **então** o formulário exibe o campo "Valor do frete (R$)".
- O valor informado aparece no detalhe do produto como "+ frete R$ X" e é usado no carrinho quando o comprador escolhe entrega.
- O frete não é somado quando o comprador escolhe retirada.
- A validação do campo (obrigatoriedade e valor mínimo) está pendente (Q25).

#### US06 — Edição de anúncio

Como anunciante, quero editar meus anúncios, para corrigir ou atualizar suas informações.

**Critérios de aceitação:**

- **Dado que** tenho um anúncio, **quando** clico em "Editar" em "Meus anúncios", **então** o formulário abre preenchido com os dados atuais. **⚠ Ajustar protótipo** (hoje abre o formulário vazio, com o título "Novo anúncio").
- Ao salvar, o anúncio é atualizado.
- As mesmas validações da publicação continuam valendo.
- Apenas o proprietário pode editar.

#### US07 — Exclusão de anúncio

Como anunciante, quero excluir meus anúncios, para remover produtos que não quero mais disponibilizar.

**Critérios de aceitação:**

- **Dado que** tenho um anúncio, **quando** clico em "Excluir", **então** o sistema pergunta "Excluir este anúncio?" e avisa que ele sai da página inicial e de "Meus anúncios" e que a ação não pode ser desfeita.
- "Manter anúncio" cancela; "Excluir" remove o anúncio.
- Apenas o proprietário pode excluir.

#### US08 — Gerenciamento de disponibilidade

Como anunciante, quero marcar um produto como indisponível, para evitar novos contatos após a venda ou a doação.

**Critérios de aceitação:**

- **Dado que** tenho um anúncio disponível, **quando** clico em "Marcar como indisponível", **então** o status muda para "Indisponível", o item fica esmaecido em "Meus anúncios" e sai da listagem pública.
- **Quando** clico em "Marcar como disponível", **então** o anúncio volta a "Disponível" e reaparece na listagem pública.
- Apenas o proprietário pode alterar a disponibilidade.

#### US14 — Visualização dos meus anúncios

Como anunciante, quero ver todos os meus anúncios, para acompanhar e gerenciar minhas publicações.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** acesso "Meus anúncios", **então** vejo somente os anúncios publicados por mim.
- O topo mostra um resumo (por exemplo, "1 anúncio · 1 disponível") e o botão "Anunciar produto".
- Cada anúncio mostra foto, nome, categoria, condição, modalidade, preço, status ("Disponível" ou "Indisponível") e as ações "Editar", "Marcar como indisponível/disponível" e "Excluir".
- Sem anúncios, vejo "Você ainda não anunciou nada" e o botão "Anunciar meu primeiro produto".

### 6.3 Descoberta de produtos

#### US09 — Visualização de produtos

Como visitante ou usuário, quero ver os produtos disponíveis, para encontrar itens do meu interesse.

**Critérios de aceitação:**

- **Dado que** acesso a página inicial sem login, **então** vejo a seção "Achados da semana" com cards de produtos e posso filtrar por categoria.
- **Dado que** estou autenticado, **então** a página "Achados" mostra a listagem completa com busca e filtros.
- Cada card mostra foto, nome, preço (ou "Doação"), preço anterior riscado quando houver redução, condição e localização.
- Apenas anúncios disponíveis aparecem.

#### US10 — Busca de produtos

Como interessado, quero buscar produtos por palavras-chave, para encontrar itens específicos.

**Critérios de aceitação:**

- **Dado que** estou em "Achados", **quando** digito um termo no campo de busca e clico em "Buscar", **então** vejo os produtos cujo nome ou descrição contém o termo.
- O sistema mostra a quantidade de resultados.
- Sem resultados, vejo "Nada por aqui com esses filtros" e o botão "Limpar busca e filtros".

#### US11 — Filtragem de produtos

Como interessado, quero filtrar produtos por categoria, condição e modalidade, para encontrar itens adequados às minhas necessidades.

**Critérios de aceitação:**

- **Dado que** estou em "Achados", **quando** seleciono uma categoria (chips), uma condição e/ou a modalidade ("Só venda", "Só doação"), **então** vejo apenas os produtos que atendem a todos os filtros.
- Os filtros podem ser combinados entre si e com a busca.
- Com algum filtro ativo, aparece o botão "Limpar filtros", que remove busca e filtros.

#### US12 — Visualização dos detalhes de um produto

Como interessado, quero ver os detalhes de um produto, para avaliar se tenho interesse.

**Critérios de aceitação:**

- **Dado que** estou em "Achados", **quando** clico em um card, **então** vejo a página do produto.
- A página mostra: fotos, modalidade, condição, categoria, nome, preço (ou "Grátis"), preço anterior quando houver, frete ("+ frete R$ X") para venda, descrição, localização, tempo de publicação e dados públicos do anunciante (nome, data de entrada e quantidade de anúncios).
- Para venda, há o botão "Adicionar ao carrinho"; para doação, o botão "Quero a doação".
- Há o atalho de navegação "Achados / categoria / produto".

#### US16 — Favoritos *(nova)*

Como interessado, quero salvar produtos nos favoritos, para encontrá-los depois e acompanhar mudanças de preço.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** clico no coração de um card ou da página do produto, **então** o produto é salvo nos favoritos e o coração fica preenchido.
- Clicar novamente remove o produto dos favoritos.
- O menu "Favoritos" mostra a quantidade de favoritos.
- A página "Meus favoritos" lista os produtos salvos. Sem favoritos, vejo "Nenhum favorito ainda" e o botão "Ver achados".

#### US17 — Imperdíveis: aviso de baixa de preço nos favoritos *(nova)*

Como interessado, quero ser avisado quando um produto favorito baixar de preço, para aproveitar a oportunidade.

**Critérios de aceitação:**

- **Dado que** tenho favoritos que ficaram mais baratos, **quando** acesso "Achados", **então** vejo a seção "Imperdíveis pra você — Baixou o preço do que você salvou!" com esses produtos.
- Cada item mostra o preço atual, o preço anterior riscado e o percentual de desconto.
- A seção pode ser percorrida lateralmente e tem o link "Ver todos os favoritos".
- O aviso é exibido dentro da plataforma (seção Imperdíveis e página de favoritos). Não há alerta fora da plataforma.

#### US18 — Sugestões de produtos *(nova)*

Como interessado, quero ver sugestões de produtos, para descobrir itens relacionados ao meu interesse.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** acesso "Achados", **então** vejo a seção "Sugeridos pra você — Com base no que você viu e comprou".
- A seção indica as categorias que embasam a sugestão (por exemplo, "Você olhou bastante Moda e Infantil por aqui.").
- Busca e filtros se aplicam às sugestões.
- O critério de sugestão está pendente (Q27).

### 6.4 Contato com o anunciante

#### US13 — Contato com o anunciante

Como interessado, quero falar com o anunciante, para tirar dúvidas antes de comprar ou pedir uma doação.

**Critérios de aceitação:**

- **Dado que** estou na página de um produto, **quando** clico em "Fazer uma pergunta", **então** abre a janela "Pergunte para {anunciante}" com o produto indicado.
- Posso usar perguntas rápidas ("Ainda está disponível?", "Aceita oferta?", "Pode enviar mais fotos?") ou escrever a minha.
- Ao enviar sem texto, vejo "Escreva sua pergunta antes de enviar.".
- Ao enviar, vejo "Pergunta enviada! {anunciante} vai responder no seu e-mail.".
- A comunicação é feita em uma única mensagem, sem conversa em tempo real dentro da plataforma.
- Se o anunciante autorizou, o WhatsApp dele aparece nos anúncios. Caso contrário, o contato só é liberado depois de um pedido. **⚠ Ajustar protótipo** (a página do produto ainda não mostra o WhatsApp).

### 6.5 Carrinho, pedido e pagamento

#### US19 — Carrinho *(nova)*

Como comprador, quero adicionar produtos de venda ao carrinho, para fechar um pedido com vários itens.

**Critérios de aceitação:**

- **Dado que** estou em um produto de venda, **quando** clico em "Adicionar ao carrinho", **então** o produto é incluído e vejo o aviso "Adicionado ao carrinho!" com o atalho "Ver carrinho".
- Se o produto já está no carrinho, o botão mostra "Já está no carrinho" e leva ao carrinho.
- O menu "Carrinho" mostra a quantidade de itens.
- Cada item mostra anunciante, localização, nome, preço, frete, subtotal e a ação "Remover".
- O resumo mostra a soma dos produtos, a soma dos fretes e o total, com os botões "Enviar pedido" e "Continuar procurando".
- Com o carrinho vazio, vejo "Seu carrinho está vazio" e o botão "Ver achados".
- Produtos de doação não entram no carrinho.

#### US20 — Escolha entre entrega e retirada *(nova)* — ⚠ Ajustar protótipo

Como comprador, quero escolher entre entrega e retirada para cada produto, para decidir como vou receber o item.

**Critérios de aceitação:**

- **Dado que** tenho produtos no carrinho, **então** cada item oferece as opções "Entrega" e "Retirada".
- Com "Entrega", o frete informado pelo vendedor é somado ao subtotal do item.
- Com "Retirada", o frete do item é R$ 0 e não é somado.
- O resumo e o total são atualizados a cada mudança.
- O CEP para entrega é solicitado somente quando pelo menos um item tiver "Entrega".
- A combinação de dia, horário e local é feita entre comprador e anunciante, fora do fluxo da plataforma.

#### US21 — Finalização do pedido *(nova; revisa o fluxo "Enviar pedido" do protótipo)*

Como comprador, quero revisar e confirmar meu pedido, para garantir que os dados e o valor total estão corretos.

**Critérios de aceitação:**

- **Dado que** clico em "Enviar pedido" no carrinho, **então** vejo a tela de finalização com o resumo dos itens (nome, anunciante, forma de recebimento, frete e subtotal) e o total.
- Informo "Seu WhatsApp para contato" (obrigatório), o CEP para entrega (quando houver entrega) e, se quiser, um "Recado para quem anuncia".
- WhatsApp com menos de 10 dígitos exibe "Informe um WhatsApp com DDD, por exemplo (11) 91234-5678.".
- O botão "Voltar" retorna ao carrinho sem perder os itens.
- O total é exibido antes da confirmação.
- Ao confirmar, sigo para o pagamento simulado (US22).
- **⚠ Ajustar protótipo:** remover o texto "O pagamento é combinado direto com cada pessoa que anuncia. O Desapega Aí não cobra taxas nem processa pagamentos.", que contradiz a decisão de pagamento simulado.

#### US22 — Simulação de pagamento *(nova)* — ⚠ Ajustar protótipo

Como comprador, quero simular o pagamento dentro da plataforma, para concluir o pedido sem sair do fluxo.

**Critérios de aceitação:**

- **Dado que** confirmei o pedido, **então** escolho uma forma de pagamento: Pix, cartão de crédito, cartão de débito ou boleto.
- A tela informa claramente que o pagamento é uma simulação e que não haverá cobrança real.
- **Quando** concluo a simulação com sucesso, **então** vejo a mensagem "Pagamento aprovado" e o pedido recebe o status "Pagamento aprovado".
- A tela de conclusão informa que os anunciantes foram avisados e vão chamar o comprador no WhatsApp informado para combinar a entrega ou a retirada.
- O carrinho é esvaziado após a conclusão.
- Os campos de cada forma de pagamento simulada e o comportamento em caso de falha estão pendentes (Q28).

#### US23 — Pedido de doação *(nova)*

Como interessado, quero pedir um produto em doação, para recebê-lo sem pagar pelo item.

**Critérios de aceitação:**

- **Dado que** estou em um produto de doação, **quando** clico em "Quero a doação", **então** vejo a tela "Pedir esta doação" com o resumo do produto.
- Escolho entre "Entrega" e "Retirada". **⚠ Ajustar protótipo**.
- Com "Retirada", o total é "Grátis".
- Com "Entrega", o valor a pagar é somente o frete, de acordo com a distância (RN14; forma de cálculo pendente em Q26).
- Informo meu WhatsApp (obrigatório, com DDD) e, se quiser, um recado.
- Ao clicar em "Confirmar pedido de doação", vejo "Pedido de doação enviado!" e o aviso de que o doador vai me chamar no WhatsApp.

#### US24 — Meus pedidos e status *(nova)* — ⚠ Ajustar protótipo

Como comprador, quero ver meus pedidos e o status de cada um, para acompanhar o que comprei ou pedi em doação.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** acesso "Meus pedidos", **então** vejo a lista dos meus pedidos de compra e de doação.
- Cada pedido mostra data, produtos, anunciante, forma de recebimento (entrega ou retirada), valor total e status.
- Pedidos com pagamento simulado concluído mostram o status "Pagamento aprovado".
- Os demais status (por exemplo, para doação com retirada ou para pedido concluído) estão pendentes (Q29).
- Sem pedidos, o sistema mostra um estado vazio com atalho para "Achados".

### 6.6 Avisos (notificações)

#### US25 — Avisos de pedidos e perguntas *(nova)*

Como anunciante, quero ser avisado quando alguém fizer um pedido ou uma pergunta sobre meu anúncio, para responder e combinar a negociação.

**Critérios de aceitação:**

- **Dado que** um interessado conclui um pedido ou um pedido de doação, **então** o anunciante é avisado com o WhatsApp do interessado e o recado, se houver.
- **Dado que** um interessado envia uma pergunta, **então** o anunciante recebe a pergunta e a resposta chega ao interessado por e-mail.
- O canal do aviso ao anunciante está pendente (Q03).

> O aviso de baixa de preço dos favoritos está na US17. A confirmação de cadastro por e-mail está na US01.

### 6.7 Perfil e conta

#### US26 — Visualização do perfil *(nova)*

Como usuário, quero ver meu perfil, para conferir meus dados e o que aparece nos anúncios.

**Critérios de aceitação:**

- **Dado que** clico no meu avatar no menu, **então** vejo "Meu perfil" com foto, nome, cidade, data de entrada e "Sobre você".
- O bloco "Dados da conta" mostra e-mail, WhatsApp e senha mascarada.
- O bloco "O que aparece nos anúncios" mostra nome, cidade e WhatsApp, ou "Oculto — só aparece após um pedido".
- O bloco "Resumo" mostra a quantidade de produtos anunciados, favoritos salvos e compras combinadas, com o link "Ir para meus anúncios".

#### US27 — Edição do perfil e da senha *(nova)*

Como usuário, quero editar meu perfil e minha senha, para manter meus dados atualizados.

**Critérios de aceitação:**

- **Dado que** clico em "Editar perfil", **então** posso trocar a foto (JPG ou PNG, até 5 MB) e editar nome*, e-mail*, WhatsApp*, bairro e cidade, "Sobre você" (até 160 caracteres, com contador) e a opção "Mostrar meu WhatsApp nos anúncios".
- Em "Alterar senha", deixar os campos em branco mantém a senha atual.
- Erros: "Informe seu nome.", "Informe seu e-mail.", "Esse e-mail parece incompleto.", "Informe o WhatsApp com DDD.", "Informe a senha atual para trocar.", "Senha atual incorreta.", "Informe a nova senha." e "A nova senha precisa de pelo menos 8 caracteres.".
- Com erros, o sistema mostra "Falta corrigir N campos." e destaca os campos.
- Ao salvar com sucesso, volto ao perfil e vejo "Perfil atualizado!".
- "Cancelar" descarta as alterações.

#### US28 — Exclusão de conta *(nova)*

Como usuário, quero excluir minha conta, para deixar de usar a plataforma.

**Critérios de aceitação:**

- **Dado que** estou em "Editar perfil", **quando** clico em "Excluir minha conta", **então** o sistema pergunta "Excluir sua conta?" e avisa que meus anúncios saem do ar, meus favoritos são apagados e a ação não pode ser desfeita.
- "Manter conta" cancela; "Excluir conta" exclui a conta e mostra "Conta excluída" com o botão "Voltar ao início".

---

## 7. Requisitos funcionais

> Identificação por módulo. A coluna "Protótipo" indica se o comportamento já está no protótipo (Sim), está parcialmente (Parcial) ou é uma decisão aprovada que ainda precisa ser prototipada (Não).

### 7.1 Conta e acesso (RF-CON)

| **ID**    | **Requisito**                                                                                                                  | **US** | **Protótipo** |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ | ------ | ------------- |
| RF-CON-01 | Permitir cadastro com nome, e-mail e senha, validando campos obrigatórios, formato de e-mail, senha mínima e e-mail duplicado. | US01   | Sim           |
| RF-CON-02 | Enviar confirmação de cadastro para o e-mail informado.                                                                        | US01   | Sim (mensagem) |
| RF-CON-03 | Permitir login com e-mail e senha e exibir mensagens para campos vazios e credenciais inválidas.                               | US02   | Parcial (protótipo aceita qualquer credencial) |
| RF-CON-04 | Permitir encerrar a sessão pela opção "Sair".                                                                                  | US29   | Sim           |
| RF-CON-05 | Exibir o perfil do usuário com dados da conta, dados públicos e resumo de atividade.                                           | US26   | Sim           |
| RF-CON-06 | Permitir editar foto, nome, e-mail, WhatsApp, bairro/cidade, "Sobre você" e a exibição do WhatsApp, com validação.             | US27   | Sim           |
| RF-CON-07 | Permitir trocar a senha mediante a senha atual.                                                                                | US27   | Sim           |
| RF-CON-08 | Permitir excluir a conta com confirmação, retirando do ar os anúncios e apagando os favoritos.                                  | US28   | Sim           |

### 7.2 Anúncios (RF-ANU)

| **ID**    | **Requisito**                                                                                                         | **US**       | **Protótipo** |
| --------- | --------------------------------------------------------------------------------------------------------------------- | ------------ | ------------- |
| RF-ANU-01 | Permitir publicar anúncio com fotos (1 a 5), nome, descrição, categoria, condição e modalidade.                       | US03, US04   | Sim           |
| RF-ANU-02 | Exibir o campo de preço obrigatório (maior que zero) apenas para venda e ocultá-lo para doação.                       | US05         | Sim           |
| RF-ANU-03 | Exibir o campo de valor do frete para anúncios de venda.                                                              | US15         | Não           |
| RF-ANU-04 | Exibir a prévia do card durante o preenchimento.                                                                      | US03         | Sim           |
| RF-ANU-05 | Pedir confirmação antes da publicação, com resumo do anúncio e as opções "Revisar" e "Publicar agora".                | US03         | Sim           |
| RF-ANU-06 | Listar em "Meus anúncios" apenas os anúncios do usuário, com status e ações.                                          | US14         | Sim           |
| RF-ANU-07 | Permitir editar o anúncio com o formulário preenchido.                                                                | US06         | Parcial (formulário abre vazio) |
| RF-ANU-08 | Permitir excluir o anúncio com confirmação.                                                                           | US07         | Sim           |
| RF-ANU-09 | Permitir alternar entre "Disponível" e "Indisponível", retirando o anúncio indisponível da listagem pública.          | US08         | Sim           |

### 7.3 Descoberta (RF-DES)

| **ID**    | **Requisito**                                                                                         | **US** | **Protótipo** |
| --------- | ----------------------------------------------------------------------------------------------------- | ------ | ------------- |
| RF-DES-01 | Exibir a vitrine "Achados da semana" na página inicial pública, com filtro por categoria.             | US09   | Sim           |
| RF-DES-02 | Exibir a listagem "Achados" para usuários autenticados, somente com anúncios disponíveis.             | US09   | Sim           |
| RF-DES-03 | Buscar por termo no nome e na descrição e exibir a quantidade de resultados.                          | US10   | Sim           |
| RF-DES-04 | Filtrar por categoria, condição e modalidade, de forma combinada, com opção de limpar.                | US11   | Sim           |
| RF-DES-05 | Exibir estado vazio quando a busca ou os filtros não tiverem resultados.                              | US10   | Sim           |
| RF-DES-06 | Exibir a página de detalhes do produto com todas as informações previstas na US12.                    | US12   | Sim           |
| RF-DES-07 | Permitir adicionar e remover favoritos e listar os favoritos, com contador no menu.                   | US16   | Sim           |
| RF-DES-08 | Exibir a seção "Imperdíveis" com favoritos que baixaram de preço, mostrando preço anterior e desconto. | US17   | Sim           |
| RF-DES-09 | Exibir a seção "Sugeridos pra você" com produtos sugeridos.                                           | US18   | Sim           |

### 7.4 Contato e avisos (RF-COM)

| **ID**    | **Requisito**                                                                                               | **US** | **Protótipo** |
| --------- | ----------------------------------------------------------------------------------------------------------- | ------ | ------------- |
| RF-COM-01 | Permitir enviar uma pergunta ao anunciante a partir do produto, com perguntas rápidas e validação de texto. | US13   | Sim           |
| RF-COM-02 | Encaminhar a pergunta ao anunciante e informar que a resposta chega por e-mail.                             | US13, US25 | Sim (mensagem) |
| RF-COM-03 | Exibir o WhatsApp do anunciante nos anúncios somente quando ele autorizar.                                  | US13   | Parcial (só no perfil) |
| RF-COM-04 | Avisar o anunciante a cada pedido ou pedido de doação, com o WhatsApp e o recado do interessado.            | US25   | Sim (mensagem) |

### 7.5 Carrinho, pedido e pagamento (RF-PED)

| **ID**    | **Requisito**                                                                                                     | **US**     | **Protótipo** |
| --------- | ----------------------------------------------------------------------------------------------------------------- | ---------- | ------------- |
| RF-PED-01 | Permitir adicionar produtos de venda ao carrinho, sem duplicar, com aviso de confirmação.                         | US19       | Sim           |
| RF-PED-02 | Exibir o carrinho com itens, frete por item, subtotais, totais e a opção de remover itens.                        | US19       | Sim           |
| RF-PED-03 | Permitir escolher "Entrega" ou "Retirada" para cada item e recalcular frete e total.                              | US20       | Não           |
| RF-PED-04 | Exibir a tela de finalização com resumo, total, WhatsApp obrigatório, CEP (apenas com entrega) e recado opcional. | US21       | Parcial (CEP sempre visível; sem escolha) |
| RF-PED-05 | Exibir a etapa de pagamento simulado com escolha entre Pix, cartão de crédito, cartão de débito e boleto.         | US22       | Não           |
| RF-PED-06 | Exibir "Pagamento aprovado" após a simulação bem-sucedida e registrar esse status no pedido.                      | US22, US24 | Não           |
| RF-PED-07 | Esvaziar o carrinho e exibir a tela de conclusão do pedido.                                                       | US22       | Sim           |
| RF-PED-08 | Permitir pedir doação direto da página do produto, com escolha de entrega ou retirada.                            | US23       | Parcial (sem escolha) |
| RF-PED-09 | Cobrar apenas o frete em doação com entrega e nenhum valor em doação com retirada.                                | US23       | Não           |
| RF-PED-10 | Reservar os anúncios envolvidos após o pedido.                                                                    | US21       | Sim (mensagem) |
| RF-PED-11 | Exibir "Meus pedidos" com a lista de pedidos e o status de cada um.                                               | US24       | Não           |

---

## 8. Requisitos não funcionais

| **ID**  | **Requisito**                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| RNF01 | **Plataforma:** aplicação web acessada pelo navegador, com layout para desktop (formato do protótipo).                                               |
| RNF02 | **Simulação de pagamento:** nenhuma tela ou integração pode gerar cobrança real. Os dados informados na simulação não são enviados a instituições financeiras. |
| RNF03 | **Acessibilidade:** campos com rótulo, foco visível, mensagens de erro anunciadas a leitores de tela e janelas de confirmação identificadas como diálogos. |
| RNF04 | **Usabilidade:** campos obrigatórios marcados com *, mensagens de erro junto ao campo, resumo da quantidade de erros no topo do formulário e confirmação antes de ações irreversíveis. |
| RNF05 | **Estados de tela:** listagens e áreas pessoais devem ter estado vazio com orientação e atalho (carrinho, favoritos, meus anúncios, meus pedidos e busca sem resultado). |
| RNF06 | **Privacidade:** e-mail e WhatsApp não aparecem publicamente, exceto o WhatsApp autorizado pelo usuário (RN28).                                         |
| RNF07 | **Segurança de acesso:** áreas pessoais (favoritos, carrinho, pedidos, meus anúncios e perfil) exigem autenticação. A senha é sempre exibida mascarada. |
| RNF08 | **Identidade visual:** a interface segue o design system "Desapega Aí" (`prototipo/ds/desapegaai/tokens.css`).                                        |

---

## 9. Fluxos principais

**F1 — Cadastro e acesso**
Página inicial → "Criar conta" → preencher nome, e-mail e senha → "Conta criada" → "Entrar na minha conta" → login → "Achados".

**F2 — Descoberta**
"Achados" → busca e/ou filtros → card do produto → página do produto → favoritar (opcional) → "Fazer uma pergunta" (opcional).

**F3 — Compra (venda)**
Página do produto → "Adicionar ao carrinho" → "Carrinho" → escolher entrega ou retirada por item ⚠ → conferir total → "Enviar pedido" → WhatsApp, CEP (se entrega) e recado → confirmar → escolher forma de pagamento simulado ⚠ → "Pagamento aprovado" ⚠ → conclusão do pedido → "Meus pedidos" ⚠.

**F4 — Doação**
Página do produto de doação → "Quero a doação" → escolher entrega ou retirada ⚠ → (entrega: pagar somente o frete ⚠) → WhatsApp e recado → "Confirmar pedido de doação" → "Pedido de doação enviado!".

**F5 — Anunciar**
"Meus anúncios" → "Anunciar produto" → preencher o formulário (com frete, se venda ⚠) → "Publicar anúncio" → confirmação → "Publicar agora" → "Produto publicado!".

**F6 — Gerenciar anúncios**
"Meus anúncios" → "Editar" | "Marcar como indisponível/disponível" | "Excluir" (com confirmação).

**F7 — Perfil**
Avatar → "Meu perfil" → "Editar perfil" → salvar → "Perfil atualizado!" | "Excluir minha conta" → confirmação → "Conta excluída".

> ⚠ = etapa aprovada que ainda precisa ser incluída no protótipo.

---

## 10. Funcionalidades fora do escopo

| **ID** | **Item**                                    | **Situação nesta versão**                                                                                                                       |
| ------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| FS01   | Pagamentos reais                            | **Revisado.** Fora do escopo: cobrança real e integração com bancos, cartões ou gateways. O pagamento simulado está **no escopo** (US22).        |
| FS02   | Logística de entrega                        | **Revisado.** Fora do escopo: integração com transportadoras, cálculo automático de frete para vendas e rastreamento. A escolha entre entrega e retirada e o frete informado pelo vendedor estão **no escopo** (US15, US20). |
| FS03   | Chat interno                                | **Mantido e esclarecido.** Não há conversa em tempo real dentro da plataforma. O envio de uma pergunta com resposta por e-mail está **no escopo** (US13). |
| FS04   | Avaliações e reputação                      | Mantido.                                                                                                                                        |
| FS05   | Aplicativo mobile nativo                    | Mantido.                                                                                                                                        |
| FS06   | Recomendações personalizadas                | **Revisado.** A seção "Sugeridos pra você" está **no escopo** (US18). Continua fora do escopo o uso de inteligência artificial para recomendar (ver FS07). |
| FS07   | Inteligência artificial                     | Mantido: não haverá geração automática de descrições, classificação de produtos, sugestão de preços ou recomendações por IA.                    |
| FS08   | Geolocalização avançada                     | Mantido: não haverá rastreamento em tempo real nem cálculo de rotas.                                                                            |
| FS09   | Integração com redes sociais                | Mantido.                                                                                                                                        |
| FS10   | Anúncios patrocinados                       | Mantido.                                                                                                                                        |
| FS11   | Leilões                                     | Mantido.                                                                                                                                        |
| FS12   | Troca de produtos                           | Mantido: apenas venda e doação.                                                                                                                 |
| FS13   | Mediação de conflitos                       | Mantido.                                                                                                                                        |
| FS14   | Notificações avançadas                      | **Revisado.** O aviso de baixa de preço dos favoritos dentro da plataforma está **no escopo** (US17). Continuam fora do escopo: alertas sobre novos produtos, notificações push e central de notificações. |
| FS15   | Relatórios e indicadores avançados          | Mantido. O resumo simples do perfil (US26) não é considerado relatório.                                                                         |

---

## 11. Questões em aberto

### 11.1 Resolvidas

| **ID** | **Pergunta**                                                         | **Decisão**                                                                                                  | **Fonte**            |
| ------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------- |
| Q01    | O interessado precisa estar autenticado para contatar o anunciante?  | Sim. A pergunta e os pedidos só existem na área logada.                                                     | Protótipo            |
| Q02    | Quais dados são obrigatórios para criar conta?                       | Nome, e-mail e senha (mínimo de 8 caracteres).                                                              | Protótipo            |
| Q05    | Quais categorias estarão disponíveis?                                | Moda, Casa, Infantil, Livros, Eletrônicos e Esporte e lazer.                                                | Protótipo            |
| Q06    | Quais condições do produto?                                          | Novo com etiqueta, Seminovo, Usado e Com marcas de uso.                                                     | Protótipo            |
| Q07    | Quantidade máxima de fotos por anúncio?                              | De 1 a 5 fotos.                                                                                             | Protótipo            |
| Q09    | Produtos vendidos ou doados devem ser ocultados ou sinalizados?      | Saem da listagem pública e aparecem como "Indisponível" em "Meus anúncios".                                 | Protótipo            |
| Q15    | Quais informações do anunciante são públicas?                        | Nome, bairro/cidade, data de entrada, quantidade de anúncios e WhatsApp, se autorizado.                     | Protótipo            |
| Q19    | O usuário pode excluir a conta? O que acontece com os anúncios?      | Sim. Os anúncios saem do ar e os favoritos são apagados, sem possibilidade de desfazer.                     | Protótipo            |
| Q21    | Haverá pagamento dentro da plataforma?                               | Sim, apenas simulado, com Pix, cartão de crédito, cartão de débito ou boleto e status "Pagamento aprovado". | Decisão da equipe    |
| Q22    | Como o frete é definido na venda?                                    | Informado pelo vendedor no anúncio. Na retirada, não há frete.                                              | Decisão da equipe    |
| Q23    | A escolha entre entrega e retirada é por produto ou por pedido?      | Por produto.                                                                                                | Decisão da equipe    |
| Q24    | Haverá tela de acompanhamento de pedidos?                            | Sim, "Meus pedidos", com status.                                                                            | Decisão da equipe    |

### 11.2 Parcialmente resolvidas

| **ID** | **Pergunta**                                       | **O que já está definido**                                              | **O que falta decidir**                                                        |
| ------ | -------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Q03    | Como será o contato entre anunciante e interessado? | Pergunta pela plataforma com resposta por e-mail; negociação por WhatsApp. | Por qual canal o anunciante é avisado de pedidos e perguntas (e-mail, WhatsApp ou outro)? |
| Q04    | Os anúncios devem apresentar a localização?        | Sim, bairro e cidade aparecem nos cards e no detalhe.                   | O formulário de anúncio não pede localização: ela vem do perfil do anunciante? |
| Q14    | É possível reservar um produto durante a negociação? | O protótipo informa: "Os anúncios ficam reservados enquanto vocês conversam." | Por quanto tempo dura a reserva? Como é liberada? Após "Pagamento aprovado", o anúncio fica indisponível automaticamente? |

### 11.3 Pendentes

- Q08 — Haverá limite de anúncios por usuário?
- Q10 — Os anúncios precisarão de aprovação antes de serem publicados?
- Q11 — Quais tipos de produto serão proibidos na plataforma?
- Q12 — Os usuários poderão denunciar anúncios ou outros usuários?
- Q13 — Os anúncios terão prazo de validade?
- Q16 — A plataforma será apenas para pessoas físicas ou também para empresas e instituições?
- Q17 — A plataforma atenderá uma região específica ou todo o território nacional?
- Q18 — A plataforma terá alguma forma de monetização no futuro?
- Q20 — Como os anúncios serão ordenados na listagem inicial?
- Q25 — Validação do campo de frete: é obrigatório? Pode ser R$ 0 (frete grátis)?
- Q26 — **Frete de doação com entrega:** a regra é cobrar somente o frete "de acordo com a distância". Quem define esse valor (o doador no anúncio, o doador após o pedido ou o sistema)? Se for o sistema, isso altera a decisão "sem cálculo automático de frete" e exige uma fórmula. Esse frete é pago pela simulação de pagamento?
- Q27 — Qual é o critério da seção "Sugeridos pra você" (categorias vistas, compras anteriores ou outro)?
- Q28 — Quais campos cada forma de pagamento simulado exibe? O protótipo deve simular também um pagamento recusado?
- Q29 — Quais status, além de "Pagamento aprovado", um pedido pode ter (por exemplo, doação com retirada sem pagamento ou pedido concluído)? Quem altera o status?
- Q30 — O anunciante terá uma visão dos pedidos recebidos na plataforma, ou apenas o aviso?
- Q31 — "Esqueci minha senha": o link existe no protótipo, mas sem fluxo. Haverá recuperação de senha?
- Q32 — O WhatsApp é obrigatório no perfil, mas não é pedido no cadastro. Ele deve ser solicitado no cadastro ou apenas no primeiro pedido?
- Q33 — Visitantes podem abrir o detalhe dos produtos e usar a busca sem login? No protótipo, a vitrine pública não abre detalhes.
- Q34 — Quais estados de carregamento e de erro do servidor serão exibidos (por exemplo, carregamento da listagem e erro ao publicar)?

---

## 12. Referência ao protótipo

Protótipo navegável produzido no Claude Design (Aula 04), em `prototipo/`:

| **Prancheta**                                         | **Arquivo**                       | **Conteúdo**                                                                 |
| ----------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------- |
| Fluxo 1 — Início, entrar e criar conta                | `artefatos/Main.dc.html`          | Página inicial pública, login, cadastro e conta criada.                      |
| Fluxo 2 — Login, achados, carrinho e compra           | `artefatos/Fluxo2.dc.html`        | Achados, Imperdíveis, sugestões, busca, filtros, favoritos, detalhe, pergunta, carrinho, finalização e pedido de doação. |
| Fluxo 3 — Meus anúncios e novo anúncio                | `artefatos/Fluxo3.dc.html`        | Meus anúncios, novo anúncio, confirmação, publicação, disponibilidade e exclusão. |
| Fluxo 4 — Meu perfil e edição                         | `artefatos/Fluxo4.dc.html`        | Perfil, edição, troca de senha e exclusão de conta.                          |
| Achados — página principal logada                     | `artefatos/Achados.dc.html`       | Mesma lógica do Fluxo 2, aberta direto em "Achados".                         |
| Exportação navegável (versão mais recente)            | `html/desapega-ai-prototipo.html` | Reúne as pranchetas e inclui a opção "Sair".                                 |

**Ajustes necessários no protótipo para refletir este PRD:** campo de frete no anúncio (US15); escolha entre entrega e retirada por item (US20, US23); remoção do texto "não processa pagamentos" (US21); etapa de pagamento simulado com "Pagamento aprovado" (US22); tela "Meus pedidos" (US24); edição com formulário preenchido (US06); WhatsApp autorizado visível no anúncio (US13); chip "Esporte e lazer" no filtro de categorias (RN05).

---

## 13. Rastreabilidade: protótipo × histórias × requisitos

| **Funcionalidade**                         | **Tela no protótipo**           | **História** | **Requisitos**             | **Situação no protótipo** |
| ------------------------------------------ | ------------------------------- | ------------ | -------------------------- | ------------------------- |
| Cadastro com validações                    | Fluxo 1 — Criar conta           | US01         | RF-CON-01, RF-CON-02       | Presente                  |
| Login                                      | Fluxo 1 / Fluxo 2 — Entrar      | US02         | RF-CON-03                  | Parcial                   |
| Sair                                       | Menu (exportação)               | US29         | RF-CON-04                  | Presente                  |
| Vitrine pública com categorias             | Fluxo 1 — Achados da semana     | US09         | RF-DES-01                  | Presente                  |
| Listagem logada                            | Fluxo 2 — Achados               | US09         | RF-DES-02                  | Presente                  |
| Busca                                      | Fluxo 2 — Achados               | US10         | RF-DES-03, RF-DES-05       | Presente                  |
| Filtros (categoria, condição, modalidade)  | Fluxo 2 — Achados               | US11         | RF-DES-04                  | Presente                  |
| Detalhe do produto                         | Fluxo 2 — Produto               | US12         | RF-DES-06                  | Presente                  |
| Favoritos                                  | Fluxo 2 — Coração / Favoritos   | US16         | RF-DES-07                  | Presente                  |
| Imperdíveis (baixa de preço)               | Fluxo 2 — Achados               | US17         | RF-DES-08                  | Presente                  |
| Sugeridos pra você                         | Fluxo 2 — Achados               | US18         | RF-DES-09                  | Presente                  |
| Pergunta ao anunciante                     | Fluxo 2 — Fazer uma pergunta    | US13         | RF-COM-01, RF-COM-02       | Presente                  |
| WhatsApp do anunciante no anúncio          | Fluxo 4 (configuração)          | US13         | RF-COM-03                  | Parcial                   |
| Aviso ao anunciante                        | Fluxo 2 — Conclusão             | US25         | RF-COM-04                  | Presente (mensagem)       |
| Carrinho                                   | Fluxo 2 — Carrinho              | US19         | RF-PED-01, RF-PED-02       | Presente                  |
| Entrega ou retirada por item               | —                               | US20         | RF-PED-03                  | Ausente (aprovado)        |
| Frete informado pelo vendedor              | Fluxo 2 (exibe) / Fluxo 3 (sem campo) | US15   | RF-ANU-03                  | Parcial                   |
| Finalização do pedido                      | Fluxo 2 — Enviar pedido         | US21         | RF-PED-04, RF-PED-10       | Parcial                   |
| Pagamento simulado e "Pagamento aprovado"  | —                               | US22         | RF-PED-05, RF-PED-06, RF-PED-07 | Ausente (aprovado)   |
| Pedido de doação                           | Fluxo 2 — Quero a doação        | US23         | RF-PED-08, RF-PED-09       | Parcial                   |
| Meus pedidos e status                      | —                               | US24         | RF-PED-11                  | Ausente (aprovado)        |
| Publicar anúncio                           | Fluxo 3 — Novo anúncio          | US03, US04, US05 | RF-ANU-01, 02, 04, 05  | Presente                  |
| Meus anúncios                              | Fluxo 3 — Meus anúncios         | US14         | RF-ANU-06                  | Presente                  |
| Editar anúncio                             | Fluxo 3 — Editar                | US06         | RF-ANU-07                  | Parcial                   |
| Excluir anúncio                            | Fluxo 3 — Excluir               | US07         | RF-ANU-08                  | Presente                  |
| Disponibilidade                            | Fluxo 3 — Marcar como indisponível | US08      | RF-ANU-09                  | Presente                  |
| Perfil                                     | Fluxo 4 — Meu perfil            | US26         | RF-CON-05                  | Presente                  |
| Editar perfil e senha                      | Fluxo 4 — Editar perfil         | US27         | RF-CON-06, RF-CON-07       | Presente                  |
| Excluir conta                              | Fluxo 4 — Excluir minha conta   | US28         | RF-CON-08                  | Presente                  |
