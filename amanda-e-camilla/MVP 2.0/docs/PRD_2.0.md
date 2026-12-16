# PRD 2.0 — Desapega Aí (incremento do MVP 2.0)

> **Versão 2.0, de 15/12/2026.** Este documento descreve **somente o que o MVP 2.0 acrescenta ao MVP 1.0** e o que muda nele. A base é o [PRD_v1.0](../../MVP%201.0/docs/PRD_v1.0.md): o que está lá continua valendo, a menos que este documento diga o contrário (seção 4).
>
> O MVP 2.0 é o que o PRD_v1.0 chama de **Fase 2**. O escopo completo do produto vem do protótipo completo (`MVP 2.0/prototipo/`) e do PRD v2.1, que está no histórico do git em `docs/PRD.md`. Os números das histórias (US), regras (RN), requisitos (RF), fluxos (F) e questões (Q) foram mantidos, para que cada número tenha o mesmo significado nos dois documentos.
>
> "2.0" é a versão do produto. Não é a revisão v2.0 do PRD, de 14/12/2026, citada no histórico (seção 13).

---

## 1. Informações do projeto

| **Campo**  | **Descrição**                                                                 |
| ---------- | ----------------------------------------------------------------------------- |
| Projeto    | Desapega Aí                                                                   |
| Tipo       | Aplicação web (projeto acadêmico)                                             |
| Equipe     | Amanda e Camilla                                                              |
| Versão     | MVP 2.0 (incremento)                                                          |
| Base       | [PRD_v1.0](../../MVP%201.0/docs/PRD_v1.0.md), escopo do MVP 1.0                |
| Situação   | Especificado. A construção começa depois da entrega do MVP 1.0.               |
| Protótipo  | `MVP 2.0/prototipo/`, que já mostra as telas do MVP 2.0 (seção 11)          |

---

## 2. Objetivo do incremento

No MVP 1.0, a pessoa publica, encontra, avalia e salva produtos, mas ainda não negocia pela plataforma. O MVP 2.0 acrescenta a negociação e completa a conta:

- Conectar anunciantes e interessados: perguntas públicas antes do pedido e conversa privada depois dele.
- Permitir que o comprador monte um pedido, escolha entre entrega e retirada, veja o frete calculado e conclua o pedido com um **pagamento simulado**.
- Permitir que o interessado peça uma doação.
- Permitir que comprador e anunciante acompanhem o andamento de cada pedido.
- Facilitar a busca pelos produtos mais próximos, com ordenação e distância.
- Completar a conta: sair, recuperar a senha, perfil, troca de senha e exclusão de conta.

---

## 3. Escopo do MVP 2.0

### 3.1 Funcionalidades acrescentadas

A numeração continua a do MVP 1.0, que tem as funcionalidades 1 a 10 (PRD_v1.0, seção 2.2).

| **Nº** | **Funcionalidade**                                   | **Histórias**              | **Requisitos**                                   |
| ------ | ---------------------------------------------------- | -------------------------- | ------------------------------------------------ |
| 11     | Sair da conta                                        | US29                       | RF-CON-04                                        |
| 12     | Recuperação de senha                                 | US02 (complemento)         | RF-CON-10                                        |
| 13     | Perfil, edição, troca de senha e exclusão de conta   | US26, US27, US28           | RF-CON-05 a 08                                   |
| 14     | Ordenação e distância                                | US31                       | RF-DES-10, RF-DES-11, RF-DES-12 (ordenação)      |
| 15     | Imperdíveis (baixa de preço nos favoritos)           | US17                       | RF-DES-08                                        |
| 16     | Sugeridos pra você                                   | US18                       | RF-DES-09                                        |
| 17     | Perguntas públicas e perguntas pendentes do anunciante | US13, US30               | RF-COM-01, RF-COM-02, RF-ANU-11                  |
| 18     | Frete calculado pela distância                       | US15                       | RF-ANU-03 (aviso), RF-PED-12                     |
| 19     | Carrinho e escolha entre entrega e retirada          | US19, US20                 | RF-PED-01 a 03                                   |
| 20     | Finalização do pedido e pagamento simulado           | US21, US22                 | RF-PED-04 a 07, RF-PED-10                        |
| 21     | Pedido de doação                                     | US23                       | RF-PED-08, RF-PED-09                             |
| 22     | Pedidos reais, detalhe e acompanhamento              | US24 (complemento)         | RF-PED-11 (pedidos reais), RF-PED-13, RF-PED-14  |
| 23     | Aviso de pedido ao anunciante                        | US25                       | RF-COM-04, RF-COM-03 (liberação do WhatsApp)     |
| 24     | Conversa do pedido e Mensagens                       | US32                       | RF-COM-05, RF-COM-06                             |
| 25     | Notificações (sininho)                               | US34                       | RF-COM-07, RF-COM-08                             |

**Apoio à navegação:** o menu do topo (US33, RF-CON-09) ganha o sininho, o carrinho e os itens do menu do avatar que faltavam.

**Complementos:** as histórias do MVP 1.0 que tinham trechos marcados como **[Fase 2]** estão completas na seção 6.6.

### 3.2 Limite do MVP 2.0

No fim do MVP 2.0, a pessoa consegue perguntar, comprar, pedir uma doação, pagar de forma simulada, combinar a entrega ou a retirada pelo chat e acompanhar o pedido. Fica de fora tudo o que está na seção 10.2 do PRD_v1.0 (FS01 a FS15), que continua valendo. Os trechos de lá marcados como "previsto para a Fase 2" passam a fazer parte deste escopo. O restante de cada item continua fora.

---

## 4. O que muda no MVP 1.0

Algumas decisões do PRD_v1.0 só existiam para o MVP 1.0 funcionar sem a negociação. No MVP 2.0, elas mudam assim:

| **Item do MVP 1.0**                         | **No MVP 1.0**                                                         | **No MVP 2.0**                                                                                                         |
| ------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Ordem da listagem (RN44)                    | Fixa: da publicação mais recente para a mais antiga.                  | A RN44 deixa de valer. Passa a valer a RN41, com "Relevância" como padrão. O critério de "Relevância" ainda depende da Q27. |
| Lista de pedidos (Q38)                      | Mostra pedidos de exemplo já cadastrados.                              | Mostra os pedidos reais, criados pelas histórias US19 a US23. Os pedidos de exemplo são retirados.                     |
| Contato entre as partes (Q39)               | Não existe.                                                            | Perguntas públicas antes do pedido (RN29 e RN30) e chat depois dele (RN32).                                            |
| Localização do anúncio (RN43)               | Campo de texto "Bairro e cidade", só exibido.                         | Passa a ser a origem do cálculo de distância e frete (RN12 e RN42). O formato precisa permitir esse cálculo (Q04).     |
| Recuperação de senha (Q31)                  | O link "Esqueci minha senha" não aparece.                             | O link aparece e leva ao fluxo de recuperação, que ainda precisa ser detalhado.                                        |
| Sair da conta                               | Não existe.                                                            | Opção "Sair" no menu do avatar (US29).                                                                                 |
| Dados pessoais coletados                    | Nome, e-mail e senha.                                                  | Também WhatsApp, CEP, foto de perfil, bairro/cidade do perfil e "Sobre você" (RN23, RN37 e US27). Ver Q40.             |
| Exclusão de anúncio (RN09)                  | Remove o anúncio.                                                      | Remove também as perguntas dele. Falta definir o que acontece com pedidos que já incluem o anúncio (Q41).              |
| Acesso de visitantes (RN45)                 | Só a vitrine "Achados da semana", com filtro por categoria.           | Sem mudança.                                                                                                           |

**Constituição:** as invariantes válidas somente durante o MVP 1.0 (INV-12 a INV-14) deixam de valer, e as invariantes da Fase 2 (INV-15 a INV-20) passam a valer. Essa troca precisa de emenda à constituição antes do início da construção.

---

## 5. Premissas e regras de negócio do MVP 2.0

O texto das premissas e das regras é o mesmo do PRD_v1.0.

### 5.1 Premissas e regras que passam a valer

**Premissas**

- P04 — **O pagamento é apenas simulado.** Não há cobrança financeira real nem integração com bancos, cartões ou gateways de pagamento.
- P05 — A entrega é feita pelo anunciante, e a retirada é combinada entre as partes pelo chat do pedido. Não há integração com transportadoras: o frete e o prazo são **estimados** pela plataforma, e o código de rastreio é informado pelo anunciante.

**Entrega, retirada e frete**

- RN11 — Para cada produto do pedido, o comprador escolhe entre **entrega** e **retirada**.
- RN12 — Entrega: a plataforma calcula o frete e o prazo estimado a partir do **CEP de entrega** do comprador e da localização do anunciante. Quanto maior a distância, maior o frete e o prazo.
- RN13 — Retirada: não há cobrança de frete.
- RN14 — Doação com entrega: o interessado paga **somente o frete**, calculado pela mesma regra da RN12, por meio do pagamento simulado.
- RN15 — Doação com retirada: não há nenhum valor a pagar.
- RN16 — Cada produto vem de um anunciante diferente, por isso os fretes são calculados e somados item a item.
- RN17 — O valor total (produtos + fretes) deve ser apresentado antes da finalização do pedido.
- RN18 — O CEP informado em qualquer etapa (página do produto, carrinho ou finalização) é reaproveitado nas outras, para o comprador não digitar de novo. O CEP precisa ter 8 números.

**Pedidos e pagamento**

- RN19 — Somente produtos de venda entram no carrinho. Doações são pedidas diretamente na página do produto.
- RN20 — O pagamento é simulado. O comprador escolhe uma das formas fictícias: Pix, cartão de crédito, cartão de débito ou boleto. Nenhum dado de cartão, Pix ou boleto é pedido.
- RN21 — Após uma simulação bem-sucedida, o sistema exibe "Pagamento aprovado!" e o pedido recebe o status **"Pagamento aprovado"**.
- RN22 — Nenhuma simulação gera cobrança real nem envia dados a instituições financeiras.
- RN23 — Para finalizar um pedido, o comprador informa um WhatsApp com DDD (mínimo de 10 dígitos). O WhatsApp fica visível só para os anunciantes do pedido.
- RN24 — Após o pedido, cada anunciante é avisado e as partes passam a conversar pelo **chat do pedido** (RN32).
- RN25 — Após o pedido, os anúncios envolvidos ficam reservados enquanto as partes conversam. A duração e as regras da reserva estão pendentes (Q14).
- RN28 — Quando o item é enviado, o pedido mostra o **código de rastreio** informado pelo anunciante.

**Conversa, perguntas e notificações**

- RN29 — **Perguntas são públicas:** qualquer usuário autenticado pode perguntar na página do produto. Perguntas e respostas ficam visíveis no anúncio, com o nome de quem perguntou e de quem anuncia.
- RN30 — Somente o anunciante responde às perguntas do próprio anúncio. A resposta não pode ser vazia.
- RN32 — **Chat do pedido:** a conversa privada entre comprador e anunciante só existe depois de um pedido. Há uma conversa por anunciante em cada pedido, e ela fica disponível para os dois lados.
- RN33 — Na lista de mensagens, cada conversa é identificada como "Você comprou" (conversa com quem vendeu) ou "Você vendeu" (conversa com quem comprou).
- RN34 — **Notificações dentro da plataforma (sininho):** o usuário recebe notificação de mensagem nova, de resposta a uma pergunta que fez e de pergunta nova em um anúncio seu. O contador de novas zera quando o usuário abre o sininho.

**Conta e perfil**

- RN37 — No perfil, nome, e-mail e WhatsApp são obrigatórios. Bairro/cidade e "Sobre você" são opcionais. "Sobre você" aceita até 160 caracteres.
- RN39 — Para trocar a senha, o usuário informa a senha atual e uma nova senha de no mínimo 8 caracteres.
- RN40 — Ao excluir a conta, todos os anúncios do usuário saem do ar e os favoritos são apagados. A ação não pode ser desfeita.

**Descoberta**

- RN41 — A listagem pode ser ordenada por: Relevância (padrão), Mais perto de você, Mais recentes, Menor preço e Maior preço.
- RN42 — Em "Mais perto de você", os cards mostram a distância aproximada até o produto (por exemplo, "Pinheiros, SP · 1,2 km"). A distância parte da localização do usuário (bairro/cidade do perfil ou CEP informado) e é aproximada (FS08).

### 5.2 Premissas e regras que se completam

Estas premissas e regras já valem no MVP 1.0, mas só em parte. O texto completo está no PRD_v1.0, seção 5.2.

| **ID**       | **No MVP 1.0**                                                         | **O MVP 2.0 acrescenta**                                                                                     |
| ------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| P01          | A conta é exigida para publicar e favoritar.                           | A conta é exigida também para perguntar, comprar, pedir doações e conversar.                                 |
| RN07         | Só o proprietário edita, exclui e muda a disponibilidade.              | Só o proprietário responde às perguntas do anúncio.                                                          |
| RN09         | A exclusão é definitiva e exige confirmação.                           | As perguntas do anúncio excluído também deixam de aparecer.                                                  |
| RN10         | O formulário não tem campo de frete.                                   | Aviso "O frete é calculado sozinho, pela distância entre você e quem comprar. Na retirada não tem frete." e indicação "frete pela distância" no anúncio de venda. |
| RN26, RN27   | Servem só para mostrar o status geral dos pedidos de exemplo.          | As etapas de cada item avançam de verdade e aparecem na linha do tempo do pedido.                            |
| RN31         | O WhatsApp não aparece nos anúncios, e não há contato entre as partes. | Antes do pedido, o contato é feito pelas perguntas públicas.                                                 |
| RN38         | Os dados públicos do anunciante aparecem no detalhe do produto.        | O WhatsApp é liberado para quem fizer um pedido com o anunciante.                                            |

### 5.3 Regra que deixa de valer

- RN44 (ordem fixa da listagem) é substituída pela RN41 (seção 4).

---

## 6. Histórias de usuário e critérios de aceitação

O texto das histórias e dos critérios é o mesmo do PRD_v1.0. As seções 6.1 a 6.5 trazem as histórias novas, e a seção 6.6, os complementos às histórias do MVP 1.0.

### 6.1 Conta e perfil

#### US29 — Sair da conta

Como usuário autenticado, quero sair da minha conta, para encerrar minha sessão com segurança.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** clico em "Sair" no menu do avatar, **então** minha sessão é encerrada e volto para a página inicial pública.

#### US26 — Visualização do perfil

Como usuário, quero ver meu perfil, para conferir meus dados e o que aparece nos anúncios.

**Critérios de aceitação:**

- **Dado que** escolho "Meu perfil" no menu do avatar, **então** vejo foto, nome, cidade, data de entrada e "Sobre você".
- O bloco "Dados da conta" mostra e-mail, WhatsApp e senha mascarada.
- O bloco "O que aparece nos anúncios" mostra nome e cidade. O WhatsApp aparece com a indicação "só aparece para quem fizer um pedido com você".
- O bloco "Resumo" mostra a quantidade de produtos anunciados, favoritos salvos e compras combinadas, com o link "Ir para meus anúncios".

#### US27 — Edição do perfil e da senha

Como usuário, quero editar meu perfil e minha senha, para manter meus dados atualizados.

**Critérios de aceitação:**

- **Dado que** clico em "Editar perfil", **então** posso trocar a foto (JPG ou PNG, até 5 MB) e editar nome*, e-mail*, WhatsApp*, bairro e cidade e "Sobre você" (até 160 caracteres, com contador).
- Não existe mais a opção "Mostrar meu WhatsApp nos anúncios" (RN31 e RN38).
- Em "Alterar senha", deixar os campos em branco mantém a senha atual.
- Erros: "Informe seu nome.", "Informe seu e-mail.", "Esse e-mail parece incompleto.", "Informe o WhatsApp com DDD.", "Informe a senha atual para trocar.", "Senha atual incorreta.", "Informe a nova senha." e "A nova senha precisa de pelo menos 8 caracteres.".
- Com erros, o sistema mostra "Falta corrigir N campos." e destaca os campos.
- Ao salvar com sucesso, volto ao perfil e vejo "Perfil atualizado!".
- "Cancelar" descarta as alterações.

#### US28 — Exclusão de conta

Como usuário, quero excluir minha conta, para deixar de usar a plataforma.

**Critérios de aceitação:**

- **Dado que** estou em "Editar perfil", **quando** clico em "Excluir minha conta", **então** o sistema pergunta "Excluir sua conta?" e avisa que meus anúncios saem do ar, meus favoritos são apagados e a ação não pode ser desfeita.
- "Manter conta" cancela; "Excluir conta" exclui a conta e mostra "Conta excluída" com o botão "Voltar ao início".

### 6.2 Anúncios

#### US15 — Frete calculado pela distância

Como comprador, quero ver o frete calculado para o meu CEP, para saber o custo e o prazo antes de fechar o pedido. Como anunciante, não quero precisar definir o frete.

**Critérios de aceitação:**

- O formulário de anúncio **não tem campo de frete**. Para venda, aparece o aviso de que o frete é calculado pela distância (RN10).
- Na página do produto de venda, o bloco "Calcular frete" pede o CEP: "Informe o seu CEP para ver o valor do frete e o prazo até você. Na retirada não tem frete.".
- Antes do CEP, o frete aparece como "a calcular".
- CEP sem 8 números exibe "Digite um CEP com 8 números.".
- Com o CEP válido, vejo o valor do frete e o prazo estimado (por exemplo, "2 a 5 dias úteis").
- O mesmo CEP é usado no carrinho e na finalização (RN18).
- O frete não é somado quando o comprador escolhe retirada.

#### US30 — Perguntas sobre meus anúncios

Como anunciante, quero ver e responder as perguntas pendentes sobre meus anúncios, para tirar as dúvidas de quem tem interesse.

**Critérios de aceitação:**

- Em "Meus anúncios", a área "Perguntas sobre seus anúncios" mostra **somente as perguntas ainda sem resposta**, com o contador "N sem resposta".
- Cada pergunta mostra:
  - um resumo do anúncio (miniatura, nome, categoria, condição, modalidade, preço e status);
  - quem perguntou, com foto (ou inicial), a etiqueta "Comprador(a)" e quando perguntou;
  - o texto da pergunta e o campo "Responder {nome}".
- Ao clicar em "Responder" com o campo vazio, vejo "Escreva a resposta antes de enviar.".
- Ao responder, vejo "Resposta enviada! Ela já aparece no anúncio.", a pergunta sai da lista e a resposta passa a aparecer na página do produto.
- Quem perguntou recebe uma notificação no sininho (US34).
- Sem perguntas pendentes, vejo "Tudo respondido! Quando chegar outra pergunta, ela aparece aqui."; sem nenhuma pergunta, vejo uma orientação sobre como a área funciona.
- Uma pergunta nova gera notificação no sininho, que leva direto a essa área.

### 6.3 Descoberta

#### US31 — Ordenação dos produtos

Como interessado, quero ordenar os produtos, para ver primeiro o que é mais perto, mais novo ou mais barato.

**Critérios de aceitação:**

- Ao lado da busca, o botão "Ordenar: {opção}" abre a lista: Relevância, Mais perto de você, Mais recentes, Menor preço e Maior preço (RN41).
- A opção escolhida fica marcada com um ✓; as outras não têm marca.
- "Mais perto de você" ordena do mais próximo para o mais distante e mostra a distância em cada card (RN42).
- "Mais recentes" usa a data de publicação, que aparece na página do produto ("Publicado há N dias").
- A ordenação existe em "Achados" e em "Meus favoritos", de forma independente.

#### US17 — Imperdíveis: aviso de baixa de preço nos favoritos

Como interessado, quero ser avisado quando um produto favorito baixar de preço, para aproveitar a oportunidade.

**Critérios de aceitação:**

- **Dado que** tenho favoritos que ficaram mais baratos, **quando** acesso "Achados", **então** vejo a seção "Imperdíveis pra você" com esses produtos.
- Cada item mostra o preço atual, o preço anterior riscado e o percentual de desconto.
- A seção pode ser percorrida lateralmente e tem o link "Ver todos os favoritos".
- O aviso é exibido dentro da plataforma. Não há alerta fora dela.

#### US18 — Sugestões de produtos

Como interessado, quero ver sugestões de produtos, para descobrir itens relacionados ao meu interesse.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** acesso "Achados", **então** vejo a seção "Sugeridos pra você — Com base no que você viu e comprou".
- Busca, filtros e ordenação se aplicam às sugestões.
- O critério de sugestão está pendente (Q27).

### 6.4 Perguntas, conversa e notificações

#### US13 — Perguntas públicas no anúncio

Como interessado, quero perguntar sobre um produto e ver as respostas no próprio anúncio, para tirar dúvidas antes de comprar ou pedir uma doação.

**Critérios de aceitação:**

- **Dado que** estou na página de um produto, **quando** clico em "Fazer uma pergunta", **então** abre a janela "Pergunte para {anunciante}" com o produto indicado.
- Posso usar perguntas rápidas ("Ainda está disponível?", "Aceita oferta?", "Pode enviar mais fotos?") ou escrever a minha.
- Ao enviar sem texto, vejo "Escreva sua pergunta antes de enviar.".
- Ao enviar, vejo "Pergunta enviada! {anunciante} vai responder aqui e você recebe um aviso no sininho.".
- A seção "Perguntas sobre este produto" mostra cada pergunta com foto (ou inicial) e nome de quem perguntou e, logo abaixo, a resposta com o nome de quem anuncia e a indicação "vendedor(a)".
- Enquanto não há resposta, aparece "Aguardando resposta de {anunciante}…".
- Quando o anunciante responde, recebo uma notificação no sininho que leva à página do produto.
- O WhatsApp do anunciante não aparece no anúncio (RN31).

#### US32 — Conversa do pedido e Mensagens

Como comprador ou anunciante, quero conversar com a outra pessoa depois do pedido, para combinar a entrega ou a retirada.

**Critérios de aceitação:**

- **Dado que** fiz um pedido, **então** é aberta uma conversa com cada anunciante do pedido, iniciada por uma mensagem do sistema.
- Em "Meus pedidos", cada item tem o botão "Falar com {anunciante}", que abre a conversa.
- A tela "Mensagens" (menu do avatar) mostra a lista de conversas e a conversa aberta.
- Cada conversa da lista mostra nome, pedido, trecho da última mensagem, horário, contador de não lidas e a etiqueta "Você comprou" ou "Você vendeu" (RN33). A etiqueta também aparece no topo da conversa.
- Em conversas de compra, há o atalho "Ver pedido".
- Ao enviar uma mensagem vazia, vejo "Escreva uma mensagem antes de enviar.".
- Quando a outra pessoa está escrevendo, aparece "está digitando…".
- Sem pedidos, não há conversa: "As conversas abrem depois de um pedido: com quem vendeu para você ou com quem comprou de você.".
- Mensagens novas aparecem no contador de "Mensagens" do menu, na foto de perfil e no sininho.

#### US34 — Notificações (sininho)

Como usuário, quero ver em um só lugar o que aconteceu na minha conta, para não perder mensagens, respostas e perguntas.

**Critérios de aceitação:**

- O menu do topo tem um sininho ao lado do carrinho, com o número de notificações novas.
- Os tipos de notificação são:
  - mensagem nova no chat de um pedido;
  - resposta a uma pergunta que fiz;
  - pergunta nova em um anúncio meu.
- Ao abrir o sininho, vejo o título "Notificações", um resumo das novas (por exemplo, "2 mensagens novas · 1 resposta nova") e a lista, da mais recente para a mais antiga. Cada item mostra ícone do tipo, texto, trecho e horário.
- Ao abrir o sininho, o número some. As notificações que eram novas continuam destacadas na lista até o próximo acesso.
- Clicar em uma notificação leva ao lugar certo:
  - mensagem → conversa;
  - resposta → página do produto;
  - pergunta → "Perguntas sobre seus anúncios".
- Sem notificações, vejo "Nada por aqui ainda.".

#### US25 — Aviso de pedido ao anunciante

Como anunciante, quero ser avisado quando alguém fizer um pedido de um anúncio meu, para combinar a negociação.

**Critérios de aceitação:**

- **Dado que** um interessado conclui um pedido ou um pedido de doação, **então** cada anunciante envolvido é avisado na plataforma (sininho e nova conversa em "Mensagens", com a etiqueta "Você vendeu").
- O aviso inclui o pedido, o WhatsApp do interessado e o recado, se houver.

### 6.5 Carrinho, pedido e pagamento

#### US19 — Carrinho

Como comprador, quero adicionar produtos de venda ao carrinho, para fechar um pedido com vários itens.

**Critérios de aceitação:**

- **Dado que** estou em um produto de venda, **quando** clico em "Adicionar ao carrinho", **então** o produto é incluído e vejo o aviso "Adicionado ao carrinho!" com o atalho "Ver carrinho".
- Se o produto já está no carrinho, o botão mostra "Já está no carrinho" e leva ao carrinho.
- O ícone do carrinho no menu mostra a quantidade de itens.
- O carrinho mostra o bloco "Entregar em" com o CEP de entrega. Sem CEP, aparece "Para onde vamos entregar?".
- Cada item mostra anunciante, localização, nome, preço, frete (ou "a calcular"), subtotal, a escolha entre "Entrega" e "Retirada" e um ícone de **lixeira** para remover o item.
- O resumo mostra a soma dos produtos, a soma dos fretes e o total, com os botões "Enviar pedido" e "Continuar procurando".
- Com o carrinho vazio, vejo "Seu carrinho está vazio" e o botão "Ver achados".
- Produtos de doação não entram no carrinho.

#### US20 — Escolha entre entrega e retirada

Como comprador, quero escolher entre entrega e retirada para cada produto, para decidir como vou receber o item.

**Critérios de aceitação:**

- **Dado que** tenho produtos no carrinho, **então** cada item oferece as opções "Entrega" e "Retirada".
- Com "Entrega", o frete calculado pela distância (RN12) é somado ao subtotal do item.
- Com "Retirada", o frete do item é R$ 0 e não é somado.
- O resumo e o total são atualizados a cada mudança.
- Se algum item tiver "Entrega" e não houver CEP, "Enviar pedido" não avança e o sistema pede o CEP de entrega.
- Dia, horário e local são combinados entre comprador e anunciante pelo chat do pedido (US32).

#### US21 — Finalização do pedido

Como comprador, quero revisar e confirmar meu pedido, para garantir que os dados e o valor total estão corretos.

**Critérios de aceitação:**

- **Dado que** clico em "Enviar pedido" no carrinho, **então** vejo a tela de finalização com o resumo dos itens (nome, anunciante, forma de recebimento, frete e subtotal) e o total.
- Informo "Seu WhatsApp para contato" (obrigatório), o CEP para entrega (já preenchido, quando informado antes, e pedido só se houver entrega) e, se quiser, um "Recado para quem anuncia".
- WhatsApp com menos de 10 dígitos exibe "Informe um WhatsApp com DDD, por exemplo (11) 91234-5678.".
- CEP inválido exibe "Informe o CEP com 8 números para a entrega.".
- O botão "Voltar" retorna ao carrinho sem perder os itens.
- O total é exibido antes da confirmação, com o aviso "Na próxima etapa você escolhe como pagar. É uma simulação: não há cobrança real.".
- Ao clicar em "Continuar para o pagamento", sigo para o pagamento simulado (US22).

#### US22 — Simulação de pagamento

Como comprador, quero simular o pagamento dentro da plataforma, para concluir o pedido sem sair do fluxo.

**Critérios de aceitação:**

- **Dado que** confirmei o pedido, **então** vejo a tela "Pagamento", com a etiqueta "Simulação" e o aviso "Este pagamento é uma simulação. Não há cobrança real e nenhum dado é enviado a banco, cartão ou boleto.".
- Escolho uma forma de pagamento: Pix, Cartão de crédito, Cartão de débito ou Boleto. Sem escolha, o sistema pede uma forma de pagamento.
- Cada forma mostra uma dica, por exemplo: "Na simulação, não pedimos número, validade nem código do cartão." e "Na simulação, o QR Code do Pix é só ilustrativo: nada é cobrado.".
- O resumo do pedido mostra os itens, o "Total a pagar" e o WhatsApp de contato.
- O botão "Simular pagamento de R$ X" conclui a simulação. Vejo "Pagamento aprovado!", o status do pedido "Pagamento aprovado" e o aviso de que os anúncios ficam reservados enquanto as partes conversam.
- A tela de conclusão oferece "Ver meus pedidos" e "Ver mais achados".
- O carrinho é esvaziado após a conclusão.
- A simulação de pagamento recusado não faz parte desta versão (Q28).

#### US23 — Pedido de doação

Como interessado, quero pedir um produto em doação, para recebê-lo sem pagar pelo item.

**Critérios de aceitação:**

- **Dado que** estou em um produto de doação, **quando** clico em "Quero a doação", **então** vejo a tela "Pedir esta doação" com o resumo do produto e o texto "O item é grátis. Na retirada você não paga nada; na entrega, paga só o frete, calculado pela distância.".
- Escolho entre "Retirada (grátis)" e "Entrega (só o frete)".
- Com "Retirada", o total é "Grátis", aparece "Doação com retirada: nenhum valor a pagar." e o botão "Confirmar pedido de doação" conclui o pedido com "Pedido de doação enviado!".
- Com "Entrega", informo o CEP e o botão "Continuar para o pagamento do frete" leva ao pagamento simulado (US22) só do frete.
- Informo meu WhatsApp (obrigatório, com DDD) e, se quiser, um recado.

### 6.6 Complementos às histórias do MVP 1.0

Estas histórias já estão no MVP 1.0. Aqui aparecem só os critérios que entram no MVP 2.0, que no PRD_v1.0 estão marcados com **[Fase 2]**. Quando só uma parte do critério é nova, a parte nova aparece no fim, em itálico.

#### US02 — Autenticação

- A tela tem o link "Esqueci minha senha", que leva à recuperação de senha. O fluxo e as mensagens ainda precisam ser detalhados (seção 10).

#### US33 — Menu do topo

- O menu do topo mostra "Achados", "Favoritos" (com contador), o sininho de notificações (US34), o ícone do carrinho e a foto de perfil. *Novo: sininho e carrinho.*
- O carrinho aparece só como ícone, com um contador da quantidade de produtos. Sem produtos, o contador não aparece e o rótulo acessível é "Carrinho vazio".
- Clicar na foto de perfil abre um menu com nome e e-mail e os itens "Meu perfil", "Meus pedidos", "Mensagens" (com contador de não lidas), "Meus anúncios" e "Sair". *Novo: "Meu perfil", "Mensagens" e "Sair".*
- Clicar fora do menu ou abrir o sininho fecha o menu. *Novo: o sininho.*

#### US03 — Publicação de produto

- A confirmação mostra o resumo (nome, categoria, condição, quantidade de fotos, preço e "frete calculado pela distância", se for venda) e as opções "Revisar" e "Publicar agora". *Novo: o texto "frete calculado pela distância".*

#### US07 — Exclusão de anúncio

- "Manter anúncio" cancela; "Excluir" remove o anúncio e as perguntas dele. *Novo: a remoção das perguntas.*

#### US14 — Visualização dos meus anúncios

- Cada anúncio mostra foto, nome, categoria, condição, modalidade, "frete pela distância" (venda), preço e status ("Disponível" ou "Indisponível"). *Novo: "frete pela distância".*
- Abaixo da lista fica a área "Perguntas sobre seus anúncios" (US30).

#### US09 — Visualização de produtos

- **Dado que** estou autenticado, **então** a página "Achados" mostra a listagem completa com busca, filtros e ordenação. *Novo: a ordenação (US31), que substitui a ordem fixa do MVP 1.0 (RN44).*

#### US11 — Filtragem de produtos

- Os filtros podem ser combinados entre si, com a busca e com a ordenação. *Novo: a combinação com a ordenação.*

#### US12 — Visualização dos detalhes de um produto

- Para venda, a página mostra o bloco "Calcular frete" (US15).
- Os dados públicos do anunciante vêm com o aviso "Depois do pedido, vocês conversam pelo chat".
- Para venda, há o botão "Adicionar ao carrinho"; para doação, o botão "Quero a doação".
- A página mostra o botão "Fazer uma pergunta" e a seção "Perguntas sobre este produto" (US13).

#### US16 — Favoritos

- A página "Meus favoritos" lista os produtos salvos, com **busca, filtros e ordenação próprios** (os mesmos de "Achados"), a contagem "N favoritos" e etiquetas removíveis. *Novo: a ordenação.*

#### US24 — Meus pedidos e acompanhamento

- A lista mostra os pedidos reais do usuário, de compra e de doação. *Substitui o critério do MVP 1.0 que mostrava pedidos de exemplo.*
- Cada pedido mostra número, tipo (Compra ou Doação), data, produtos, anunciantes, total e status geral (RN27), com o botão "Ver detalhes". *Novo: o botão "Ver detalhes".*
- O detalhe do pedido mostra, para cada item, uma linha do tempo com as etapas da RN26 e as datas das etapas já concluídas.
- Para entrega, o detalhe mostra o CEP de entrega e, depois de "Enviado", o código de rastreio. Para retirada, mostra quando o item foi retirado.
- Cada item tem o botão "Falar com {anunciante}" (US32).
- No protótipo, o botão "Simular próxima etapa (protótipo)" avança o item. No produto, quem avança as etapas é o anunciante (Q29).

---

## 7. Requisitos funcionais

### 7.1 Requisitos novos

| **ID** | **Requisito** | **US** | **Protótipo** |
| --- | --- | --- | --- |
| RF-CON-04 | Permitir encerrar a sessão pela opção "Sair". | US29 | Sim |
| RF-CON-05 | Exibir o perfil do usuário com dados da conta, dados públicos e resumo de atividade. | US26 | Sim |
| RF-CON-06 | Permitir editar foto, nome, e-mail, WhatsApp, bairro/cidade e "Sobre você", com validação. | US27 | Sim |
| RF-CON-07 | Permitir trocar a senha mediante a senha atual. | US27 | Sim |
| RF-CON-08 | Permitir excluir a conta com confirmação, retirando do ar os anúncios e apagando os favoritos. | US28 | Sim |
| RF-CON-10 | Recuperar a senha a partir de "Esqueci minha senha". | US02 | Não |
| RF-ANU-11 | Listar as perguntas pendentes dos anúncios do usuário, com resumo do anúncio, e permitir respondê-las. | US30 | Sim |
| RF-DES-08 | Exibir a seção "Imperdíveis" com favoritos que baixaram de preço, mostrando preço anterior e desconto. | US17 | Sim |
| RF-DES-09 | Exibir a seção "Sugeridos pra você" com produtos sugeridos. | US18 | Sim |
| RF-DES-10 | Ordenar por relevância, distância, data de publicação e preço (menor e maior). | US31 | Sim |
| RF-DES-11 | Exibir a distância aproximada nos cards ao ordenar por "Mais perto de você". | US31 | Sim (distâncias simuladas) |
| RF-COM-01 | Permitir enviar uma pergunta ao anunciante a partir do produto, com perguntas rápidas e validação de texto. | US13 | Sim |
| RF-COM-02 | Exibir perguntas e respostas na página do produto, com quem perguntou e quem respondeu. | US13 | Sim |
| RF-COM-04 | Avisar o anunciante a cada pedido ou pedido de doação, com o WhatsApp e o recado do interessado. | US25 | Sim (sininho e conversa) |
| RF-COM-05 | Criar uma conversa por anunciante a cada pedido e permitir trocar mensagens, com validação de mensagem vazia. | US32 | Sim (respostas automáticas) |
| RF-COM-06 | Exibir "Mensagens" com lista de conversas, não lidas e etiqueta "Você comprou" ou "Você vendeu". | US32 | Sim |
| RF-COM-07 | Exibir o sininho com contador de novas, resumo por tipo e lista de notificações com link para o destino. | US34 | Sim |
| RF-COM-08 | Zerar o contador ao abrir o sininho, mantendo destacadas as notificações que eram novas. | US34 | Sim |
| RF-PED-01 | Permitir adicionar produtos de venda ao carrinho, sem duplicar, com aviso de confirmação. | US19 | Sim |
| RF-PED-02 | Exibir o carrinho com CEP de entrega, itens, frete por item, subtotais, totais e remoção pelo ícone de lixeira. | US19 | Sim |
| RF-PED-03 | Permitir escolher "Entrega" ou "Retirada" para cada item e recalcular frete e total. | US20 | Sim |
| RF-PED-04 | Exibir a tela de finalização com resumo, total, WhatsApp obrigatório, CEP (apenas com entrega) e recado opcional. | US21 | Sim |
| RF-PED-05 | Exibir a etapa de pagamento simulado com escolha entre Pix, cartão de crédito, cartão de débito e boleto. | US22 | Sim |
| RF-PED-06 | Exibir "Pagamento aprovado" após a simulação bem-sucedida e registrar esse status no pedido. | US22, US24 | Sim |
| RF-PED-07 | Esvaziar o carrinho e exibir a tela de conclusão do pedido. | US22 | Sim |
| RF-PED-08 | Permitir pedir doação direto da página do produto, com escolha de entrega ou retirada. | US23 | Sim |
| RF-PED-09 | Cobrar apenas o frete em doação com entrega e nenhum valor em doação com retirada. | US23 | Sim |
| RF-PED-10 | Reservar os anúncios envolvidos após o pedido. | US21 | Sim (mensagem) |
| RF-PED-12 | Calcular frete e prazo pela distância entre o CEP de entrega e a localização do anunciante. | US15, US20 | Sim (estimativa simulada por região) |
| RF-PED-13 | Exibir o detalhe do pedido com linha do tempo por item, CEP de entrega e código de rastreio. | US24 | Sim |
| RF-PED-14 | Permitir ao anunciante avançar as etapas do item e informar o código de rastreio. | US24 | Não (no protótipo, botão de simulação) |

### 7.2 Requisitos que se completam

| **ID**    | **No MVP 1.0**                                    | **O MVP 2.0 acrescenta**                                             |
| --------- | ------------------------------------------------- | -------------------------------------------------------------------- |
| RF-CON-09 | Menu do topo com os atalhos das telas do MVP 1.0. | Sininho, ícone do carrinho com contador e menu do avatar completo.   |
| RF-ANU-03 | Formulário sem campo de frete.                    | Aviso de que o frete é calculado pela distância.                     |
| RF-DES-06 | Detalhe do produto sem os trechos de negociação.  | Frete, carrinho, pedido de doação, perguntas e aviso sobre o chat.   |
| RF-DES-12 | Busca e filtros em "Meus favoritos".              | Ordenação em "Meus favoritos".                                       |
| RF-COM-03 | O WhatsApp não aparece nos anúncios.              | O WhatsApp é liberado para as partes de um pedido.                   |
| RF-PED-11 | "Meus pedidos" com pedidos de exemplo.            | "Meus pedidos" com os pedidos reais.                                 |

---

## 8. Requisitos não funcionais

Os requisitos RNF01, RNF04 e RNF08 do PRD_v1.0 continuam valendo sem mudança. Para o MVP 2.0:

| **ID**  | **O que o MVP 2.0 acrescenta**                                                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| RNF02   | **Simulação de pagamento:** nenhuma tela ou integração pode gerar cobrança real. Nenhum dado de cartão, Pix ou boleto é pedido ou enviado a instituições financeiras. |
| RNF03   | **Acessibilidade** nas telas novas: carrinho, sininho, Mensagens, perguntas, pagamento e perfil, inclusive os contadores anunciados no rótulo (por exemplo, "Notificações, 3 novas"). |
| RNF05   | **Estados de tela:** estado vazio com orientação e atalho no carrinho, nas perguntas, em Mensagens e nas notificações.                        |
| RNF06   | **Privacidade:** o WhatsApp só é visto pelas partes de um pedido, e as conversas são visíveis só para os participantes.                       |
| RNF07   | **Segurança de acesso:** carrinho, Mensagens, notificações e perfil exigem autenticação.                                                    |
| RNF09   | **Atualização das notificações e mensagens:** novas mensagens e notificações aparecem em até alguns segundos com a página aberta, sem recarregar. Não é necessário tempo real. |

---

## 9. Fluxos principais

### 9.1 Fluxos novos

**F3 — Compra (venda)**

Página do produto → "Adicionar ao carrinho" → carrinho → CEP em "Entregar em" → entrega ou retirada por item → conferir total → "Enviar pedido" → WhatsApp, CEP e recado → "Continuar para o pagamento" → forma de pagamento simulado → "Simular pagamento de R$ X" → "Pagamento aprovado!" → "Meus pedidos".

**F4 — Doação**

Página do produto de doação → "Quero a doação" → retirada (grátis) ou entrega (só o frete) → WhatsApp e recado → retirada: "Confirmar pedido de doação" → "Pedido de doação enviado!" | entrega: "Continuar para o pagamento do frete" → pagamento simulado → "Pagamento aprovado!".

**F8 — Notificações**

Sininho → lista de notificações → mensagem (conversa) | resposta (produto) | pergunta (perguntas pendentes).

**F9 — Perfil**

Avatar → "Meu perfil" → "Editar perfil" → salvar → "Perfil atualizado!" | "Excluir minha conta" → confirmação → "Conta excluída".

### 9.2 Fluxos que se completam

Os fluxos abaixo já existem no MVP 1.0. No MVP 2.0, eles passam a ter todas as etapas:

**F2 — Descoberta:** acrescenta "Ordenar", "Calcular frete", "Fazer uma pergunta" e o aviso de resposta no sininho.

"Achados" → busca, "Filtros" e/ou "Ordenar" → card do produto → página do produto → "Calcular frete" (opcional) → favoritar (opcional) → "Fazer uma pergunta" (opcional) → resposta no anúncio e aviso no sininho.

**F5 — Depois do pedido:** acrescenta o detalhe, a linha do tempo e a conversa.

"Meus pedidos" → "Ver detalhes" → linha do tempo por item → "Falar com {anunciante}" → conversa em "Mensagens".

**F7 — Gerenciar anúncios e perguntas:** acrescenta as perguntas sobre os anúncios.

"Meus anúncios" → lápis | lixeira (com confirmação) | "Marcar como indisponível/disponível" → "Perguntas sobre seus anúncios" → "Responder".

---

## 10. Questões em aberto do MVP 2.0

As decisões já tomadas estão no PRD_v1.0, seção 11.1, e continuam valendo. As questões gerais que ainda não têm fase (Q08, Q10, Q11, Q12, Q13, Q16 e Q18) estão no PRD_v1.0, seção 11.3.

### 10.1 Precisam de decisão antes da construção do MVP 2.0

| **ID** | **Pergunta**                                                                 | **O que já está definido**                                                                                                     | **O que falta decidir**                                                                                                  |
| ------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Q04    | De onde vem a localização usada no cálculo de distância e frete?            | No MVP 1.0, o anúncio tem o campo de texto "Bairro e cidade" (RN43). O protótipo estima o frete pelo estado (UF) do local do anúncio e pela região do CEP do comprador. | Basta o texto "Bairro e cidade", com a UF, ou é preciso pedir o CEP de quem anuncia? A localização vem do anúncio ou do perfil? |
| Q31    | Como funciona a recuperação de senha?                                       | Ela entra no MVP 2.0, a partir do link "Esqueci minha senha".                                                                   | Fluxo, mensagens e canal de envio. FS14 proíbe alertas por e-mail, mas não trata e-mail de recuperação de senha.          |
| Q14    | É possível reservar um produto durante a negociação?                        | O protótipo informa: "Os anúncios ficam reservados enquanto vocês conversam."                                                  | Por quanto tempo dura a reserva? Como é liberada? Após "Entregue" ou "Retirado", o anúncio fica indisponível automaticamente? |
| Q17    | A plataforma atenderá uma região específica ou todo o território nacional?  | Todo o território, com distância nos cards e ordenação "Mais perto de você" (variante B adaptada).                              | Haverá filtro por raio (por exemplo, até 5 km), como na variante B original?                                             |
| Q27    | Qual é o critério de "Sugeridos pra você" e da ordenação "Relevância"?      | "Relevância" é a ordem padrão no MVP 2.0 (RN41).                                                                                | O critério das duas. Sem ele, "Relevância" não tem como ser construída.                                                  |
| Q28    | Quais campos cada forma de pagamento simulado exibe?                        | Nenhum dado de pagamento é pedido; cada forma mostra uma dica. Não há simulação de recusa.                                     | Será preciso simular um pagamento recusado em algum momento?                                                             |
| Q29    | Quais status um pedido pode ter e quem os altera?                           | Etapas por item (RN26), status geral (RN27) e "Concluído".                                                                      | Quem avança cada etapa (anunciante, comprador ou os dois)? Haverá cancelamento?                                          |
| Q30    | O anunciante terá uma visão dos pedidos recebidos?                          | Recebe aviso no sininho e conversa marcada "Você vendeu"; responde perguntas em "Meus anúncios".                               | Haverá uma tela "Pedidos recebidos" para avançar as etapas e informar o rastreio? O protótipo não tem essa tela.          |
| Q32    | Quando o WhatsApp é pedido?                                                  | É obrigatório no perfil (RN37) e na finalização do pedido (RN23), mas não é pedido no cadastro.                                | Ele é pedido no cadastro ou só no primeiro pedido? Com o chat, o WhatsApp ainda é necessário no pedido?                  |
| Q35    | Perguntas e respostas públicas precisam de moderação?                       | —                                                                                                                              | O anunciante pode apagar uma pergunta?                                                                                    |
| Q36    | Por quanto tempo as conversas ficam guardadas?                              | —                                                                                                                              | O prazo depois que o pedido é concluído.                                                                                  |
| Q37    | Quanto tempo as notificações ficam na lista do sininho?                     | —                                                                                                                              | O prazo e se haverá opção de marcar como lida uma a uma.                                                                  |
| Q40    | *(nova)* O MVP 2.0 será aberto a usuários reais?                            | O MVP 1.0 é só uma demonstração com contas de teste, por isso dispensa termos de uso e política de privacidade. O protótipo já mostra os links "Termos · Privacidade · Ajuda" no rodapé. | Se houver usuários reais, termos de uso, política de privacidade e página de ajuda entram no escopo, porque o MVP 2.0 passa a coletar WhatsApp, CEP e foto. |
| Q41    | *(nova)* O que acontece com um pedido em andamento quando o anúncio ou a conta é excluída? | A exclusão do anúncio é definitiva (RN09). A exclusão da conta tira os anúncios do ar (RN40).                                    | A exclusão é bloqueada enquanto houver pedido em andamento? O pedido continua mostrando os dados do produto?             |

---

## 11. Protótipo

### 11.1 Telas do MVP 2.0

| **Prancheta**                    | **Arquivo**                 | **Telas do MVP 2.0**                                                                                                     |
| -------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Fluxo 2 — Login, achados, carrinho e compra | `artefatos/Fluxo2.dc.html` | Ordenação, Imperdíveis, sugestões, frete e perguntas no detalhe, carrinho, finalização, pagamento simulado, doação, detalhe do pedido, Mensagens e sininho. |
| Fluxo 3 — Meus anúncios e novo anúncio | `artefatos/Fluxo3.dc.html` | Perguntas pendentes e textos de frete.                                                                            |
| Fluxo 4 — Meu perfil e edição    | `artefatos/Fluxo4.dc.html`  | Todas: perfil, edição, troca de senha e exclusão de conta.                                                               |
| Achados                          | `artefatos/Achados.dc.html` | As mesmas do Fluxo 2.                                                                                                    |
| Teste de variantes               | `artefatos/comparacoes/`    | Região (`RegiaoA/B/C`), com a variante B adaptada (RN42).                                                                |

### 11.2 Diferenças entre o protótipo e este documento

O protótipo mostra o produto completo, mas ainda tem pontos que não batem com este PRD. Eles precisam ser ajustados antes de servirem de referência para a construção:

1. **Conclusão do pedido:** a tela diz que o anunciante "vai chamar você no WhatsApp" para combinar a entrega ou a retirada. Pelas regras RN24 e RN32, a combinação é feita pelo chat do pedido.
2. **Rodapé da página inicial:** os links "Termos · Privacidade · Ajuda" não levam a nenhuma página e não têm requisito (Q40).
3. **"Esqueci minha senha":** o link existe, mas o fluxo não (Q31).
4. **Avanço das etapas do pedido:** no protótipo, o comprador avança as etapas pelo botão "Simular próxima etapa (protótipo)". No produto, quem avança é o anunciante, e o protótipo não tem tela para isso (Q29 e Q30).
5. **Frete:** o protótipo estima o frete pelo estado de quem anuncia e pela região do CEP. A regra do produto é a distância (RN12), e a origem ainda depende da Q04.

**Limitações conhecidas** (não são regras do produto): os dados são de exemplo; distâncias, fretes, respostas do chat e respostas às perguntas são simulados; cada prancheta guarda o próprio estado, então notificações e mensagens não são compartilhadas entre os fluxos.

---

## 12. Rastreabilidade: protótipo × histórias × requisitos

Funcionalidades que entram inteiras no MVP 2.0. Os complementos às funcionalidades do MVP 1.0 estão nas seções 6.6 e 7.2.

| **Funcionalidade** | **Tela no protótipo** | **História** | **Requisitos** | **Situação no protótipo** |
| --- | --- | --- | --- | --- |
| Recuperação de senha | Fluxo 2 — link "Esqueci minha senha" | US02 | RF-CON-10 | Ausente |
| Sair | Menu do avatar | US29 | RF-CON-04 | Presente |
| Ordenação e distância | Fluxo 2 — Ordenar | US31 | RF-DES-10, RF-DES-11 | Presente |
| Imperdíveis (baixa de preço) | Fluxo 2 — Achados | US17 | RF-DES-08 | Presente |
| Sugeridos pra você | Fluxo 2 — Achados | US18 | RF-DES-09 | Presente |
| Perguntas e respostas no anúncio | Fluxo 2 — Produto | US13 | RF-COM-01, RF-COM-02, RF-COM-03 | Presente |
| Perguntas pendentes do anunciante | Fluxo 3 — Meus anúncios | US30 | RF-ANU-11 | Presente |
| Conversa do pedido e Mensagens | Fluxo 2 — Mensagens | US32 | RF-COM-05, RF-COM-06 | Presente (simulado) |
| Sininho de notificações | Todos os fluxos logados | US34 | RF-COM-07, RF-COM-08 | Presente |
| Aviso de pedido ao anunciante | Sininho e Mensagens ("Você vendeu") | US25 | RF-COM-04 | Presente |
| Carrinho | Fluxo 2 — Carrinho | US19 | RF-PED-01, RF-PED-02 | Presente |
| Entrega ou retirada por item | Fluxo 2 — Carrinho | US20 | RF-PED-03 | Presente |
| Frete pela distância | Fluxo 2 — Calcular frete / Carrinho; Fluxo 3 — aviso | US15 | RF-ANU-03, RF-PED-12 | Presente (simulado) |
| Finalização do pedido | Fluxo 2 — Enviar pedido | US21 | RF-PED-04, RF-PED-10 | Presente |
| Pagamento simulado e "Pagamento aprovado" | Fluxo 2 — Pagamento | US22 | RF-PED-05, RF-PED-06, RF-PED-07 | Presente |
| Pedido de doação | Fluxo 2 — Quero a doação | US23 | RF-PED-08, RF-PED-09 | Presente |
| Perfil | Fluxo 4 — Meu perfil | US26 | RF-CON-05 | Presente |
| Editar perfil e senha | Fluxo 4 — Editar perfil | US27 | RF-CON-06, RF-CON-07 | Presente |
| Excluir conta | Fluxo 4 — Excluir minha conta | US28 | RF-CON-08 | Presente |

---

## 13. Histórico de versões

- **v1.0, v2.0 e v2.1:** versões do PRD único, antes da divisão em MVPs. O registro está no PRD_v1.0, seção 14.
- **PRD_v1.0 (15/12/2026):** escopo do MVP 1.0, com dez funcionalidades. O que ficou de fora foi marcado como "Fase 2".
- **PRD 2.0 (15/12/2026):** este documento. Ele substitui, na pasta `MVP 2.0`, a cópia completa do PRD v2.1 e passa a descrever só o incremento.
  - **Escopo:** funcionalidades 11 a 25 (seção 3.1), com o mesmo texto da Fase 2 do PRD_v1.0.
  - **Mudanças no MVP 1.0:** ordem da listagem, pedidos de exemplo, contato, localização, recuperação de senha, saída da conta, dados coletados e exclusão de anúncio (seção 4).
  - **Questões:** Q04 e Q31 detalhadas para o MVP 2.0. Novas questões Q40 (usuários reais, termos e privacidade) e Q41 (exclusão com pedido em andamento).
  - **Protótipo:** diferenças registradas na seção 11.2.
