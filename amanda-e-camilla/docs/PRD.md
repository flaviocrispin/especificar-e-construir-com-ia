# PRD — Desapega Aí

> **PRD_v1.0: PRD do MVP, a primeira versão do produto (15/12/2026).** Este documento define o escopo do **MVP** e é a base dos próximos incrementos. Ele partiu do PRD v2.1, que continua no histórico do git. Antes, este arquivo se chamava "PRD_v2.0". O nome mudou para indicar a versão do produto, e não a revisão do documento.
>
> **O que fica para depois:** os itens marcados como **Fase 2** neste documento ficam para depois do MVP. O protótipo completo, com as telas da Fase 2, está só no histórico do git. Em caso de dúvida sobre o MVP, vale este documento.
>
> **Sobre o nome:** "PRD_v1.0" indica a primeira versão do **produto**, o MVP. Não é a revisão v1.0 do documento, de 14 histórias, citada no histórico (seção 14). Para a avaliação do módulo, vale este documento.
>
> O que muda aqui é principalmente a **prioridade**. As histórias, as numerações e os critérios de aceitação da v2.1 foram mantidos, e cada item indica a que fase pertence. Os poucos acréscimos para o MVP funcionar estão na seção 2.3. A divisão está na seção 2.1.

**Texto de abertura da versão 2.1, mantido como registro:**

> **Versão 2.1 — revisada em 15/12/2026.** Esta versão alinha o PRD ao protótipo atualizado (`prototipo/`). Todos os itens marcados como "⚠ Ajustar protótipo" na v2.0 já estão no protótipo. A v2.1 também registra as decisões tomadas durante a prototipação:
>
> - frete calculado automaticamente pela distância;
> - conversa (chat) liberada depois do pedido, no lugar do WhatsApp público;
> - perguntas e respostas públicas no anúncio;
> - central de notificações (sininho);
> - acompanhamento do pedido por etapas;
> - ordenação, inclusive por distância;
> - busca e filtros nos favoritos;
> - escolha das variantes testadas (seção 12.2).
>
> As mudanças estão listadas na seção 14.

---

## 1. Informações do projeto

| **Campo**  | **Descrição**                                                  |
| ---------- | -------------------------------------------------------------- |
| Projeto    | Desapega Aí                                                    |
| Tipo       | Aplicação web (projeto acadêmico)                              |
| Equipe     | Amanda e Camilla                                               |
| Situação   | Em especificação, com protótipo navegável atualizado           |
| Protótipo  | `prototipo/` (ver seção 12)                            |
| Versão     | MVP                                                            |
| Escopo     | MVP com dez funcionalidades; demais itens na Fase 2 (seção 2.1) |

---

## 2. Objetivo do produto

- Permitir a publicação de produtos usados para venda ou doação. **[MVP]**
- Facilitar a busca por produtos disponíveis, inclusive os mais próximos. **[MVP; a proximidade é Fase 2]**
- Conectar anunciantes e interessados: perguntas públicas antes do pedido e conversa privada depois dele. **[Fase 2]**
- Permitir que o comprador monte um pedido, escolha entre entrega e retirada, veja o frete calculado e conclua o pedido com um **pagamento simulado**. **[Fase 2]**
- Permitir que comprador e anunciante acompanhem o andamento de cada pedido. **[Fase 2; a lista de pedidos do comprador é MVP]**
- Incentivar o consumo consciente e o reaproveitamento de produtos. **[MVP e Fase 2]**

### 2.1 Escopo por fase

Cada item deste documento está em uma destas situações:

| **Situação**     | **Significado**                                                                                      | **Onde está**         |
| ---------------- | ---------------------------------------------------------------------------------------------------- | --------------------- |
| MVP              | Será construído e testado primeiro.                                                                  | Seção 2.2             |
| MVP (parcial)    | A funcionalidade é do MVP, mas os trechos marcados com **[Fase 2]** ficam para depois.               | Seções 5.3, 6 e 7     |
| Fase 2           | Está especificado e previsto para depois do MVP. Não entra na meta de construção e testes do MVP.    | Seção 10.1            |
| Fora do escopo   | Não está previsto em nenhuma das duas fases.                                                         | Seção 10.2            |

### 2.2 Funcionalidades do MVP

| **Nº** | **Funcionalidade**                             | **Histórias**                | **Requisitos**                              | **O que fica para a Fase 2**                                          |
| ------ | ---------------------------------------------- | ---------------------------- | ------------------------------------------- | --------------------------------------------------------------------- |
| 1      | Cadastro e login                               | US01, US02                   | RF-CON-01 a 03                              | Recuperação de senha (US02), sair da conta (US29) e perfil (US26 a US28)                           |
| 2      | Publicação de anúncios                         | US03                         | RF-ANU-01, 04, 05, 10 e 12                  | Textos sobre frete (US15)                                             |
| 3      | Publicação para venda ou doação                | US04, US05                   | RF-ANU-01, 02 e 03 (parcial)                | Textos sobre frete (US15)                                             |
| 4      | Meus anúncios                                  | US14, US06, US07, US08       | RF-ANU-06 a 09                              | Perguntas sobre os anúncios (US30)                                    |
| 5      | Listagem de produtos                           | US09                         | RF-DES-02 e 13                              | Vitrine pública para visitantes (RF-DES-01, RN45), ordenação (US31) e sugestões (US18) |
| 6      | Busca                                          | US10                         | RF-DES-03 e 05                              | —                                                                     |
| 7      | Filtros                                        | US11                         | RF-DES-04 e 05                              | Combinação com a ordenação (US31)                                     |
| 8      | Detalhes dos produtos                          | US12                         | RF-DES-06 (parcial), RF-COM-03 (parcial)    | Frete, carrinho, pedido de doação e perguntas                         |
| 9      | Favoritos                                      | US16, US17                   | RF-DES-07, 08 e 12 (parcial)                | Ordenação dos favoritos (US31)                                        |
| 10     | Lista de pedidos                               | US24 (parcial)               | RF-PED-11                                   | Detalhe, linha do tempo e rastreio (US24); criação do pedido (US19 a US23) |

**Apoio à navegação:** o menu do topo (US33, RF-CON-09) entra no MVP somente com os atalhos para as telas acima. Ele não é uma funcionalidade adicional.

**Edição, exclusão e disponibilidade** (US06, US07 e US08) fazem parte de "Meus anúncios", porque são as ações oferecidas nessa tela (US14).

### 2.3 Decisões para o MVP funcionar sem a Fase 2

- **Lista de pedidos (Q38):** os fluxos que criam um pedido (US19 a US23) estão na Fase 2. No MVP, a lista mostra **pedidos de exemplo já cadastrados**. Os pedidos reais chegam na Fase 2.
- **Localização do anúncio (Q04):** a edição do perfil está na Fase 2 e o cadastro não pede esse dado. No MVP, o anunciante preenche o campo de texto **"Bairro e cidade"** no formulário de anúncio (RN43).
- **Contato (Q39):** o MVP não tem contato entre interessado e anunciante. As perguntas públicas (US13, US30), o chat (US32) e os avisos (US25, US34) continuam especificados para a Fase 2.

**Limite do MVP:** a pessoa encontra, avalia e salva produtos, mas ainda não consegue comprar, pedir uma doação nem combinar a entrega pela plataforma. A negociação é da Fase 2.

---

## 3. Contexto e problema

Muitas pessoas têm produtos em bom estado que não usam mais, mas têm dificuldade para encontrar interessados. Ao mesmo tempo, outras pessoas procuram produtos usados por preços acessíveis ou disponíveis para doação.

O Desapega Aí conecta essas pessoas em uma plataforma simples para anunciar, encontrar e reaproveitar produtos. O lema apresentado no protótipo resume a proposta: *"Vende, doa, acha. Desapega aí!"*.

---

## 4. Público-alvo e usuários

| **Perfil**                   | **Descrição**                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Visitante                    | Pessoa sem conta ou sem sessão ativa. Vê a página inicial pública e pode criar conta ou entrar.                        |
| Usuário cadastrado           | Pessoa autenticada. Uma mesma conta pode atuar como interessado (comprador) e como anunciante.                         |
| Interessado / comprador      | Usuário que busca produtos, salva favoritos, faz perguntas, monta o carrinho, faz pedidos, pede doações e conversa com quem vendeu. |
| Anunciante (vendedor/doador) | Usuário que publica, edita, exclui e gerencia a disponibilidade dos próprios anúncios, responde perguntas e conversa com quem comprou. |

No MVP, o interessado busca, filtra, vê detalhes, salva favoritos e consulta a lista de pedidos, e o anunciante publica e gerencia os próprios anúncios. Perguntas, carrinho, criação de pedidos, pedidos de doação e conversas são da Fase 2.

---

## 5. Premissas e regras de negócio

### 5.1 Premissas

- P01 — O usuário precisa criar uma conta para publicar anúncios, favoritar, perguntar, comprar, pedir doações e conversar.
- P02 — Os usuários são responsáveis pelas informações dos anúncios. Ao publicar, o anunciante confirma que as informações são verdadeiras.
- P03 — A plataforma não cobra taxas dos usuários.
- P04 — **O pagamento é apenas simulado.** Não há cobrança financeira real nem integração com bancos, cartões ou gateways de pagamento.
- P05 — A entrega é feita pelo anunciante, e a retirada é combinada entre as partes pelo chat do pedido. Não há integração com transportadoras: o frete e o prazo são **estimados** pela plataforma, e o código de rastreio é informado pelo anunciante.

### 5.2 Regras de negócio

**Anúncios**

- RN01 — Todo anúncio deve ter: pelo menos 1 foto (máximo 5), nome, descrição, categoria, condição e modalidade (venda ou doação).
- RN02 — Cada anúncio tem uma única modalidade: venda ou doação.
- RN03 — Anúncios de venda devem ter preço maior que zero.
- RN04 — Anúncios de doação não têm preço e são exibidos com a etiqueta "Grátis" (no detalhe) ou "Doação" (nos cards).
- RN05 — Categorias disponíveis: Moda, Casa, Infantil, Livros, Eletrônicos e Esporte e lazer. A categoria é escolhida em chips (variante A, seção 12.2).
- RN06 — Condições disponíveis: Novo com etiqueta, Seminovo, Usado e Com marcas de uso. Nos cards, a condição aparece como etiqueta no canto inferior direito da foto.
- RN07 — Apenas o proprietário pode editar, excluir ou alterar a disponibilidade de um anúncio e responder às perguntas dele.
- RN08 — Anúncios marcados como indisponíveis deixam de aparecer na listagem pública e continuam visíveis, sinalizados, em "Meus anúncios".
- RN09 — A exclusão de um anúncio é definitiva e exige confirmação. As perguntas do anúncio excluído também deixam de aparecer.
- RN10 — **O anunciante não informa o frete.** O formulário mostra o aviso "O frete é calculado sozinho, pela distância entre você e quem comprar. Na retirada não tem frete.", e o anúncio de venda é identificado com "frete pela distância".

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
- RN26 — Cada item do pedido tem seu próprio andamento:
  - entrega: Pagamento aprovado → Preparando envio → Enviado → Entregue;
  - retirada: Pagamento aprovado (ou Pedido de doação enviado) → Retirada combinada → Retirado.
- RN27 — O status geral do pedido é o da etapa menos avançada entre os itens. Quando todos os itens chegam à última etapa, o pedido fica "Concluído".
- RN28 — Quando o item é enviado, o pedido mostra o **código de rastreio** informado pelo anunciante.

**Conversa, perguntas e notificações**

- RN29 — **Perguntas são públicas:** qualquer usuário autenticado pode perguntar na página do produto. Perguntas e respostas ficam visíveis no anúncio, com o nome de quem perguntou e de quem anuncia.
- RN30 — Somente o anunciante responde às perguntas do próprio anúncio. A resposta não pode ser vazia.
- RN31 — O WhatsApp **não aparece nos anúncios**. Antes do pedido, o contato é feito só pelas perguntas públicas.
- RN32 — **Chat do pedido:** a conversa privada entre comprador e anunciante só existe depois de um pedido. Há uma conversa por anunciante em cada pedido, e ela fica disponível para os dois lados.
- RN33 — Na lista de mensagens, cada conversa é identificada como "Você comprou" (conversa com quem vendeu) ou "Você vendeu" (conversa com quem comprou).
- RN34 — **Notificações dentro da plataforma (sininho):** o usuário recebe notificação de mensagem nova, de resposta a uma pergunta que fez e de pergunta nova em um anúncio seu. O contador de novas zera quando o usuário abre o sininho.

**Conta e perfil**

- RN35 — Cadastro: nome, e-mail e senha são obrigatórios. A senha deve ter no mínimo 8 caracteres.
- RN36 — Não é permitido cadastrar um e-mail que já tenha conta.
- RN37 — No perfil, nome, e-mail e WhatsApp são obrigatórios. Bairro/cidade e "Sobre você" são opcionais. "Sobre você" aceita até 160 caracteres.
- RN38 — Informações públicas do anunciante: nome, bairro/cidade, data de entrada na plataforma e quantidade de anúncios. O WhatsApp **só aparece para quem fizer um pedido** com o usuário.
- RN39 — Para trocar a senha, o usuário informa a senha atual e uma nova senha de no mínimo 8 caracteres.
- RN40 — Ao excluir a conta, todos os anúncios do usuário saem do ar e os favoritos são apagados. A ação não pode ser desfeita.

**Descoberta**

- RN41 — A listagem pode ser ordenada por: Relevância (padrão), Mais perto de você, Mais recentes, Menor preço e Maior preço.
- RN42 — Em "Mais perto de você", os cards mostram a distância aproximada até o produto (por exemplo, "Pinheiros, SP · 1,2 km"). A distância parte da localização do usuário (bairro/cidade do perfil ou CEP informado) e é aproximada (FS08).

**Localização do anúncio**

- RN43 — *(nova no PRD_v1.0)* Todo anúncio deve informar bairro e cidade, em um campo de texto simples. Não há CEP, mapa nem cálculo de distância no MVP. Essa é a localização exibida nos cards e no detalhe do produto.

**Listagem e acesso no MVP**

- RN44 — *(nova no PRD_v1.0)* No MVP, a listagem aparece sempre da publicação mais recente para a mais antiga, sem opção de mudar a ordem.
- RN45 — *(nova no PRD_v1.0; Fase 2 desde a revisão de 17/12/2026)* Visitantes veem somente a vitrine "Achados da semana", com filtro por categoria. A busca, os demais filtros e o detalhe do produto exigem login. No MVP, sem login não há listagem: a pessoa é levada para o login.

### 5.3 Fase de cada premissa e regra

O texto das premissas e regras vindas da v2.1 não mudou. As regras RN43 a RN45 são novas. A tabela indica quando cada uma passa a valer.

| **Premissas e regras**       | **Fase**       | **Observação**                                                                                                   |
| ---------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------- |
| P01                          | MVP (parcial)  | No MVP, vale para publicar e favoritar. Perguntar, comprar, pedir doações e conversar são da Fase 2.             |
| P02, P03                     | MVP            | Valem também na Fase 2.                                                                                          |
| P04, P05                     | Fase 2         | Pagamento simulado, entrega, retirada e frete.                                                                   |
| RN01 a RN06                  | MVP            | —                                                                                                                |
| RN07                         | MVP (parcial)  | Responder perguntas é da Fase 2.                                                                                 |
| RN08                         | MVP            | —                                                                                                                |
| RN09                         | MVP (parcial)  | A remoção das perguntas do anúncio é da Fase 2.                                                                  |
| RN10                         | MVP (parcial)  | No MVP, o formulário não tem campo de frete. O aviso e a indicação "frete pela distância" são da Fase 2.         |
| RN11 a RN18                  | Fase 2         | Entrega, retirada e frete.                                                                                       |
| RN19 a RN25                  | Fase 2         | Carrinho, finalização, pagamento simulado e reserva.                                                             |
| RN26, RN27                   | MVP (parcial)  | No MVP, servem só para exibir o status geral na lista de pedidos. O avanço das etapas e a linha do tempo são da Fase 2. |
| RN28                         | Fase 2         | Código de rastreio.                                                                                              |
| RN29, RN30                   | Fase 2         | Perguntas públicas.                                                                                              |
| RN31                         | MVP (parcial)  | O WhatsApp não aparece nos anúncios já no MVP. O MVP não tem contato entre as partes; as perguntas públicas são da Fase 2 (Q39).               |
| RN32 a RN34                  | Fase 2         | Chat do pedido e notificações.                                                                                   |
| RN35, RN36                   | MVP            | —                                                                                                                |
| RN37                         | Fase 2         | Perfil.                                                                                                          |
| RN38                         | MVP (parcial)  | Os dados públicos aparecem no detalhe do produto já no MVP, com o bairro e a cidade do anúncio (RN43). Liberar o WhatsApp após o pedido é da Fase 2. |
| RN39, RN40                   | Fase 2         | Troca de senha e exclusão de conta.                                                                              |
| RN41, RN42                   | Fase 2         | Ordenação e distância. No MVP, a listagem usa a ordem fixa da RN44.                                         |
| RN43                         | MVP            | Localização informada no formulário de anúncio.                                                                  |
| RN44                         | MVP            | Ordem fixa. Na Fase 2, passa a valer a RN41, com "Relevância" como padrão.                                       |
| RN45                         | Fase 2         | Vitrine pública para visitantes (revisão de 17/12/2026). No MVP, sem login não há listagem.                       |

---

## 6. Histórias de usuário e critérios de aceitação

> As histórias US01 a US14 vêm da versão 1.0. As histórias US15 a US29 entraram na v2.0. As histórias US30 a US34 são novas na v2.1. Todas foram revisadas para refletir o protótipo atualizado.
>
> **Como ler as fases:** cada história traz a linha "Fase". Nas histórias do MVP, os critérios marcados com **[Fase 2]** não fazem parte da entrega do MVP. Quando só um trecho do critério fica para depois, a marca diz qual. Nas histórias da Fase 2, todos os critérios são da Fase 2. Os textos dos critérios vindos da v2.1 não foram alterados; os critérios acrescentados trazem a indicação *(novo no PRD_v1.0)*.

### 6.1 Cadastro e autenticação

#### US01 — Cadastro de usuário

**Fase:** MVP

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

**Fase:** MVP (parcial)

Como usuário cadastrado, quero entrar na minha conta, para usar minhas funcionalidades pessoais.

**Critérios de aceitação:**

- **Dado que** tenho uma conta, **quando** informo e-mail e senha corretos e clico em "Entrar", **então** acesso a página principal logada ("Achados").
- Com e-mail ou senha vazios, o sistema exibe "Preencha e-mail e senha para entrar.".
- Com credenciais inválidas, o sistema exibe "E-mail ou senha incorretos. Ainda não tem conta? Crie uma abaixo.".
- A tela tem os links "Criar conta" e "Esqueci minha senha". O fluxo de recuperação de senha está pendente (Q31). **[Fase 2: link "Esqueci minha senha" e recuperação de senha]**

#### US29 — Sair da conta

**Fase:** Fase 2

Como usuário autenticado, quero sair da minha conta, para encerrar minha sessão com segurança.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** clico em "Sair" no menu do avatar, **então** minha sessão é encerrada e volto para a página inicial pública.

#### US33 — Menu do topo *(nova)*

**Fase:** MVP (parcial): somente os atalhos para as telas do MVP.

Como usuário autenticado, quero acessar minhas áreas pessoais pelo menu do topo, para navegar rápido entre carrinho, avisos e conta.

**Critérios de aceitação:**

- O menu do topo mostra "Achados", "Favoritos" (com contador), o sininho de notificações (US34), o ícone do carrinho e a foto de perfil. **[Fase 2: sininho e carrinho]**
- O carrinho aparece só como ícone, com um contador da quantidade de produtos. Sem produtos, o contador não aparece e o rótulo acessível é "Carrinho vazio". **[Fase 2]**
- Clicar na foto de perfil abre um menu com nome e e-mail e os itens "Meu perfil", "Meus pedidos", "Mensagens" (com contador de não lidas), "Meus anúncios" e "Sair". **[Fase 2: "Meu perfil", "Mensagens" e "Sair"]**
- Clicar fora do menu ou abrir o sininho fecha o menu. **[Fase 2: sininho]**

### 6.2 Publicação e gerenciamento de anúncios

#### US03 — Publicação de produto

**Fase:** MVP (parcial)

Como anunciante, quero cadastrar um produto, para disponibilizá-lo a outras pessoas.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** clico em "Anunciar produto", preencho os campos obrigatórios e clico em "Publicar anúncio", **então** o sistema abre a confirmação "Confirmar anúncio de venda" ou "Confirmar anúncio de doação".
- A confirmação mostra o resumo (nome, categoria, condição, quantidade de fotos, preço e "frete calculado pela distância", se for venda) e as opções "Revisar" e "Publicar agora". **[Fase 2: texto "frete calculado pela distância"]**
- Ao clicar em "Publicar agora", vejo "Produto publicado!" e o anúncio aparece na página inicial e em "Meus anúncios".
- Os campos obrigatórios são marcados com * e são: fotos (1 a 5), nome, descrição, categoria (chips), condição e modalidade.
- *(novo no PRD_v1.0)* O formulário também tem o campo de texto obrigatório "Bairro e cidade", que aparece no card e no detalhe do produto (RN43).
- Se faltar algum campo, o sistema mostra o resumo "Faltam N coisas para publicar." e destaca cada campo em vermelho com sua mensagem.
- Durante o preenchimento, a "Prévia do anúncio" mostra como o card vai aparecer.
- **Se a publicação falhar** (erro do servidor), o sistema mostra um aviso de erro, **mantém os dados preenchidos** e oferece "Tentar novamente".

#### US04 — Definição da modalidade do anúncio

**Fase:** MVP

Como anunciante, quero escolher entre venda e doação, para definir como meu produto será disponibilizado.

**Critérios de aceitação:**

- **Dado que** estou cadastrando um produto, **quando** seleciono "Quero vender" ou "Quero doar", **então** o anúncio é identificado com essa modalidade.
- Apenas uma modalidade pode ser selecionada.
- Sem modalidade, o sistema exibe "Escolha se é venda ou doação.".

#### US05 — Definição do preço

**Fase:** MVP

Como anunciante, quero informar o preço de um produto à venda, para comunicar seu valor aos interessados.

**Critérios de aceitação:**

- **Dado que** selecionei "Quero vender", **então** o campo "Preço (R$)" é exibido e é obrigatório.
- Preço vazio exibe "Informe o preço."; preço igual ou menor que zero exibe "O preço precisa ser maior que zero.".
- **Dado que** selecionei "Quero doar", **então** o campo de preço não é exibido e aparece o aviso "Doações não têm preço. O anúncio aparece com a etiqueta 'Grátis'.".

#### US15 — Frete calculado pela distância *(revisada)*

**Fase:** Fase 2

Como comprador, quero ver o frete calculado para o meu CEP, para saber o custo e o prazo antes de fechar o pedido. Como anunciante, não quero precisar definir o frete.

**Critérios de aceitação:**

- O formulário de anúncio **não tem campo de frete**. Para venda, aparece o aviso de que o frete é calculado pela distância (RN10).
- Na página do produto de venda, o bloco "Calcular frete" pede o CEP: "Informe o seu CEP para ver o valor do frete e o prazo até você. Na retirada não tem frete.".
- Antes do CEP, o frete aparece como "a calcular".
- CEP sem 8 números exibe "Digite um CEP com 8 números.".
- Com o CEP válido, vejo o valor do frete e o prazo estimado (por exemplo, "2 a 5 dias úteis").
- O mesmo CEP é usado no carrinho e na finalização (RN18).
- O frete não é somado quando o comprador escolhe retirada.

#### US06 — Edição de anúncio

**Fase:** MVP

Como anunciante, quero editar meus anúncios, para corrigir ou atualizar suas informações.

**Critérios de aceitação:**

- **Dado que** tenho um anúncio, **quando** clico no ícone de lápis ("Editar") em "Meus anúncios", **então** o formulário abre preenchido com os dados atuais.
- Ao clicar em "Salvar alterações", volto a "Meus anúncios" e vejo "Anúncio atualizado!".
- "Cancelar" descarta as alterações.
- As mesmas validações da publicação continuam valendo.
- Apenas o proprietário pode editar.

#### US07 — Exclusão de anúncio

**Fase:** MVP (parcial)

Como anunciante, quero excluir meus anúncios, para remover produtos que não quero mais disponibilizar.

**Critérios de aceitação:**

- **Dado que** tenho um anúncio, **quando** clico no ícone de lixeira ("Excluir"), **então** o sistema pergunta "Excluir este anúncio?" e avisa que ele sai da página inicial e de "Meus anúncios" e que a ação não pode ser desfeita.
- "Manter anúncio" cancela; "Excluir" remove o anúncio e as perguntas dele. **[Fase 2: remoção das perguntas]**
- Apenas o proprietário pode excluir.

#### US08 — Gerenciamento de disponibilidade

**Fase:** MVP

Como anunciante, quero marcar um produto como indisponível, para evitar novos contatos após a venda ou a doação.

**Critérios de aceitação:**

- **Dado que** tenho um anúncio disponível, **quando** clico em "Marcar como indisponível", **então** o status muda para "Indisponível", o item fica esmaecido em "Meus anúncios" e sai da listagem pública.
- **Quando** clico em "Marcar como disponível", **então** o anúncio volta a "Disponível" e reaparece na listagem pública.
- Apenas o proprietário pode alterar a disponibilidade.

#### US14 — Visualização dos meus anúncios

**Fase:** MVP (parcial)

Como anunciante, quero ver todos os meus anúncios, para acompanhar e gerenciar minhas publicações.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** acesso "Meus anúncios", **então** vejo somente os anúncios publicados por mim.
- O topo mostra um resumo (por exemplo, "2 anúncios · 1 disponível") e o botão "Anunciar produto".
- Cada anúncio mostra foto, nome, categoria, condição, modalidade, "frete pela distância" (venda), preço e status ("Disponível" ou "Indisponível"). **[Fase 2: "frete pela distância"]**
- As ações aparecem como ícones de **lápis** (editar) e **lixeira** (excluir), na mesma linha do status. "Marcar como indisponível/disponível" fica na linha de baixo.
- Abaixo da lista fica a área "Perguntas sobre seus anúncios" (US30). **[Fase 2]**
- Sem anúncios, vejo "Você ainda não anunciou nada" e o botão "Anunciar meu primeiro produto".

#### US30 — Perguntas sobre meus anúncios *(nova)*

**Fase:** Fase 2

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

### 6.3 Descoberta de produtos

#### US09 — Visualização de produtos

**Fase:** MVP (parcial)

Como visitante ou usuário, quero ver os produtos disponíveis, para encontrar itens do meu interesse.

**Critérios de aceitação:**

- **Dado que** acesso a página inicial sem login, **então** vejo a seção "Achados da semana" com cards de produtos e posso filtrar por categoria. **[Fase 2: vitrine pública, desde a revisão de 17/12/2026]**
- **Dado que** estou autenticado, **então** a página "Achados" mostra a listagem completa com busca, filtros e ordenação. **[Fase 2: ordenação]**
- Enquanto a listagem carrega, vejo "Carregando produtos..." com cards de esqueleto no lugar dos produtos.
- Cada card mostra foto, nome, preço (ou "Doação"), preço anterior riscado quando houver redução, condição (etiqueta no canto inferior direito da foto) e localização.
- Apenas anúncios disponíveis aparecem.
- *(novo no PRD_v1.0)* No MVP, os produtos de "Achados" aparecem do mais recente para o mais antigo (RN44).
- *(novo no PRD_v1.0)* Sem login, não é possível usar a busca nem abrir o detalhe de um produto (RN45).
- *(revisão de 17/12/2026)* No MVP, sem login não há listagem: a página inicial e "Achados" levam para o login. "Achados" é a página principal de quem entrou.
- *(novo no PRD_v1.0)* A vitrine "Achados da semana" mostra os 8 produtos disponíveis mais recentes, de qualquer data. A categoria filtra todos os produtos disponíveis antes desse limite. **[Fase 2]**
- *(novo no PRD_v1.0)* Sem produtos disponíveis, vejo "Ainda não há produtos por aqui.". *(Na revisão de 17/12/2026, saiu "ou sem produtos na categoria escolhida na vitrine": a vitrine foi para a Fase 2, e uma categoria sem produtos em "Achados" mostra o estado vazio dos filtros, RF-DES-05.)*
- *(novo no PRD_v1.0)* Se a lista não carregar, vejo "Não foi possível carregar os produtos." e o botão "Tentar novamente", que carrega a lista sem recarregar a página.

#### US10 — Busca de produtos

**Fase:** MVP

Como interessado, quero buscar produtos por palavras-chave, para encontrar itens específicos.

**Critérios de aceitação:**

- **Dado que** estou em "Achados", **quando** digito um termo no campo de busca e clico em "Buscar", **então** vejo os produtos cujo nome ou descrição contém o termo.
- O sistema mostra a quantidade de resultados.
- Sem resultados, vejo "Nada por aqui com esses filtros" e o botão "Limpar busca e filtros".

#### US11 — Filtragem de produtos

**Fase:** MVP (parcial)

Como interessado, quero filtrar produtos por categoria, condição e modalidade, para encontrar itens adequados às minhas necessidades.

**Critérios de aceitação** (variante A, seção 12.2):

- **Dado que** estou em "Achados", **quando** clico em "Filtros", **então** abre um menu lateral com os grupos "Tipo", "Condição" e "Venda ou doação".
- O rodapé do menu mostra a quantidade de resultados da seleção e o botão "Aplicar filtros". Os filtros só valem ao clicar nele. "Limpar tudo" desmarca a seleção.
- Os filtros aplicados aparecem como etiquetas removíveis acima da lista, e o botão "Filtros" mostra quantos estão ativos.
- Os filtros podem ser combinados entre si, com a busca e com a ordenação. **[Fase 2: ordenação]**
- Com algum filtro ativo, aparece "Limpar filtros", que remove busca e filtros.

#### US31 — Ordenação dos produtos *(nova)*

**Fase:** Fase 2

Como interessado, quero ordenar os produtos, para ver primeiro o que é mais perto, mais novo ou mais barato.

**Critérios de aceitação:**

- Ao lado da busca, o botão "Ordenar: {opção}" abre a lista: Relevância, Mais perto de você, Mais recentes, Menor preço e Maior preço (RN41).
- A opção escolhida fica marcada com um ✓; as outras não têm marca.
- "Mais perto de você" ordena do mais próximo para o mais distante e mostra a distância em cada card (RN42).
- "Mais recentes" usa a data de publicação, que aparece na página do produto ("Publicado há N dias").
- A ordenação existe em "Achados" e em "Meus favoritos", de forma independente.

#### US12 — Visualização dos detalhes de um produto

**Fase:** MVP (parcial)

Como interessado, quero ver os detalhes de um produto, para avaliar se tenho interesse.

**Critérios de aceitação:**

- **Dado que** estou em "Achados", **quando** clico em um card, **então** vejo a página do produto.
- A página mostra:
  - fotos, modalidade, condição, categoria e nome;
  - preço (ou "Grátis") e preço anterior, quando houver;
  - o bloco "Calcular frete" (US15), para venda; **[Fase 2]**
  - descrição, localização e tempo de publicação;
  - dados públicos do anunciante (nome, bairro/cidade, data de entrada e quantidade de anúncios), com o aviso "Depois do pedido, vocês conversam pelo chat". **[Fase 2: aviso sobre o chat]**
- Para venda, há o botão "Adicionar ao carrinho"; para doação, o botão "Quero a doação". **[Fase 2]**
- A página mostra o botão "Fazer uma pergunta" e a seção "Perguntas sobre este produto" (US13). **[Fase 2]**
- Há o atalho de navegação "Achados / categoria / produto".
- *(novo no PRD_v1.0)* No MVP, o bairro e a cidade exibidos junto aos dados do anunciante são os do anúncio (RN43), porque o cadastro não pede esse dado.

#### US16 — Favoritos

**Fase:** MVP (parcial)

Como interessado, quero salvar produtos nos favoritos, para encontrá-los depois e acompanhar mudanças de preço.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** clico no coração de um card ou da página do produto, **então** o produto é salvo nos favoritos e o coração fica preenchido.
- Clicar novamente remove o produto dos favoritos.
- O menu "Favoritos" mostra a quantidade de favoritos.
- A página "Meus favoritos" lista os produtos salvos, com **busca, filtros e ordenação próprios** (os mesmos de "Achados"), a contagem "N favoritos" e etiquetas removíveis. **[Fase 2: ordenação]**
- Se a busca ou os filtros não encontrarem nada, vejo "Nenhum favorito com essa busca" e o botão "Limpar filtros".
- Sem favoritos, vejo "Nenhum favorito ainda" e o botão "Ver achados".

#### US17 — Imperdíveis: aviso de baixa de preço nos favoritos

**Fase:** MVP (desde a revisão de 17/12/2026)

Como interessado, quero ser avisado quando um produto favorito baixar de preço, para aproveitar a oportunidade.

**Critérios de aceitação:**

- **Dado que** tenho favoritos que ficaram mais baratos, **quando** acesso "Achados", **então** vejo a seção "Imperdíveis pra você" com esses produtos.
- Cada item mostra o preço atual, o preço anterior riscado e o percentual de desconto.
- A seção pode ser percorrida lateralmente e tem o link "Ver todos os favoritos".
- O aviso é exibido dentro da plataforma. Não há alerta fora dela.

#### US18 — Sugestões de produtos

**Fase:** Fase 2

Como interessado, quero ver sugestões de produtos, para descobrir itens relacionados ao meu interesse.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** acesso "Achados", **então** vejo a seção "Sugeridos pra você — Com base no que você viu e comprou".
- Busca, filtros e ordenação se aplicam às sugestões.
- O critério de sugestão está pendente (Q27).

### 6.4 Perguntas, conversa e notificações

#### US13 — Perguntas públicas no anúncio *(revisada)*

**Fase:** Fase 2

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

#### US32 — Conversa do pedido e Mensagens *(nova)*

**Fase:** Fase 2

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

#### US34 — Notificações (sininho) *(nova)*

**Fase:** Fase 2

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

#### US25 — Aviso de pedido ao anunciante *(revisada)*

**Fase:** Fase 2

Como anunciante, quero ser avisado quando alguém fizer um pedido de um anúncio meu, para combinar a negociação.

**Critérios de aceitação:**

- **Dado que** um interessado conclui um pedido ou um pedido de doação, **então** cada anunciante envolvido é avisado na plataforma (sininho e nova conversa em "Mensagens", com a etiqueta "Você vendeu").
- O aviso inclui o pedido, o WhatsApp do interessado e o recado, se houver.

### 6.5 Carrinho, pedido e pagamento

#### US19 — Carrinho

**Fase:** Fase 2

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

**Fase:** Fase 2

Como comprador, quero escolher entre entrega e retirada para cada produto, para decidir como vou receber o item.

**Critérios de aceitação:**

- **Dado que** tenho produtos no carrinho, **então** cada item oferece as opções "Entrega" e "Retirada".
- Com "Entrega", o frete calculado pela distância (RN12) é somado ao subtotal do item.
- Com "Retirada", o frete do item é R$ 0 e não é somado.
- O resumo e o total são atualizados a cada mudança.
- Se algum item tiver "Entrega" e não houver CEP, "Enviar pedido" não avança e o sistema pede o CEP de entrega.
- Dia, horário e local são combinados entre comprador e anunciante pelo chat do pedido (US32).

#### US21 — Finalização do pedido

**Fase:** Fase 2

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

**Fase:** Fase 2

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

**Fase:** Fase 2

Como interessado, quero pedir um produto em doação, para recebê-lo sem pagar pelo item.

**Critérios de aceitação:**

- **Dado que** estou em um produto de doação, **quando** clico em "Quero a doação", **então** vejo a tela "Pedir esta doação" com o resumo do produto e o texto "O item é grátis. Na retirada você não paga nada; na entrega, paga só o frete, calculado pela distância.".
- Escolho entre "Retirada (grátis)" e "Entrega (só o frete)".
- Com "Retirada", o total é "Grátis", aparece "Doação com retirada: nenhum valor a pagar." e o botão "Confirmar pedido de doação" conclui o pedido com "Pedido de doação enviado!".
- Com "Entrega", informo o CEP e o botão "Continuar para o pagamento do frete" leva ao pagamento simulado (US22) só do frete.
- Informo meu WhatsApp (obrigatório, com DDD) e, se quiser, um recado.

#### US24 — Meus pedidos e acompanhamento *(revisada)*

**Fase:** MVP (parcial): somente a lista de pedidos, com pedidos de exemplo (Q38).

Como comprador, quero ver meus pedidos e acompanhar cada etapa, para saber quando vou receber o que comprei ou pedi em doação.

**Critérios de aceitação:**

- **Dado que** estou autenticado, **quando** acesso "Meus pedidos", **então** vejo a lista dos meus pedidos de compra e de doação.
- *(novo no PRD_v1.0)* No MVP, a lista mostra pedidos de exemplo já cadastrados, porque a criação de pedidos (US19 a US23) é da Fase 2.
- Cada pedido mostra número, tipo (Compra ou Doação), data, produtos, anunciantes, total e status geral (RN27), com o botão "Ver detalhes". **[Fase 2: botão "Ver detalhes"]**
- O detalhe do pedido mostra, para cada item, uma linha do tempo com as etapas da RN26 e as datas das etapas já concluídas. **[Fase 2]**
- Para entrega, o detalhe mostra o CEP de entrega e, depois de "Enviado", o código de rastreio. Para retirada, mostra quando o item foi retirado. **[Fase 2]**
- Cada item tem o botão "Falar com {anunciante}" (US32). **[Fase 2]**
- Sem pedidos, o sistema mostra um estado vazio com atalho para "Achados".
- No protótipo, o botão "Simular próxima etapa (protótipo)" avança o item. No produto, quem avança as etapas é o anunciante (Q29). **[Fase 2]**

### 6.6 Perfil e conta

#### US26 — Visualização do perfil

**Fase:** Fase 2

Como usuário, quero ver meu perfil, para conferir meus dados e o que aparece nos anúncios.

**Critérios de aceitação:**

- **Dado que** escolho "Meu perfil" no menu do avatar, **então** vejo foto, nome, cidade, data de entrada e "Sobre você".
- O bloco "Dados da conta" mostra e-mail, WhatsApp e senha mascarada.
- O bloco "O que aparece nos anúncios" mostra nome e cidade. O WhatsApp aparece com a indicação "só aparece para quem fizer um pedido com você".
- O bloco "Resumo" mostra a quantidade de produtos anunciados, favoritos salvos e compras combinadas, com o link "Ir para meus anúncios".

#### US27 — Edição do perfil e da senha

**Fase:** Fase 2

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

**Fase:** Fase 2

Como usuário, quero excluir minha conta, para deixar de usar a plataforma.

**Critérios de aceitação:**

- **Dado que** estou em "Editar perfil", **quando** clico em "Excluir minha conta", **então** o sistema pergunta "Excluir sua conta?" e avisa que meus anúncios saem do ar, meus favoritos são apagados e a ação não pode ser desfeita.
- "Manter conta" cancela; "Excluir conta" exclui a conta e mostra "Conta excluída" com o botão "Voltar ao início".

---

## 7. Requisitos funcionais

> Identificação por módulo. A coluna "Protótipo" indica se o comportamento está no protótipo (Sim), parcialmente (Parcial) ou ainda não (Não). A coluna "Fase" indica quando o requisito será construído. "Sim" na coluna "Protótipo" não significa que o requisito está no MVP.

### 7.1 Conta e acesso (RF-CON)

| **ID**    | **Requisito**                                                                                                                  | **US** | **Protótipo** | **Fase** |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ | ------ | ------------- | --- |
| RF-CON-01 | Permitir cadastro com nome, e-mail e senha, validando campos obrigatórios, formato de e-mail, senha mínima e e-mail duplicado. | US01   | Sim           | MVP |
| RF-CON-02 | Enviar confirmação de cadastro para o e-mail informado.                                                                        | US01   | Sim (mensagem) | MVP |
| RF-CON-03 | Permitir login com e-mail e senha e exibir mensagens para campos vazios e credenciais inválidas.                               | US02   | Parcial (protótipo aceita qualquer credencial) | MVP |
| RF-CON-04 | Permitir encerrar a sessão pela opção "Sair".                                                                                  | US29   | Sim           | Fase 2 |
| RF-CON-05 | Exibir o perfil do usuário com dados da conta, dados públicos e resumo de atividade.                                           | US26   | Sim           | Fase 2 |
| RF-CON-06 | Permitir editar foto, nome, e-mail, WhatsApp, bairro/cidade e "Sobre você", com validação.                                     | US27   | Sim           | Fase 2 |
| RF-CON-07 | Permitir trocar a senha mediante a senha atual.                                                                                | US27   | Sim           | Fase 2 |
| RF-CON-08 | Permitir excluir a conta com confirmação, retirando do ar os anúncios e apagando os favoritos.                                  | US28   | Sim           | Fase 2 |
| RF-CON-09 | Exibir o menu do topo com favoritos, sininho, ícone do carrinho com contador e menu do avatar.                                 | US33   | Sim           | MVP (parcial): atalhos das telas do MVP |
| RF-CON-10 | Recuperar a senha a partir de "Esqueci minha senha".                                                                           | US02   | Não | Fase 2 |

### 7.2 Anúncios (RF-ANU)

| **ID**    | **Requisito**                                                                                                         | **US**       | **Protótipo** | **Fase** |
| --------- | --------------------------------------------------------------------------------------------------------------------- | ------------ | ------------- | --- |
| RF-ANU-01 | Permitir publicar anúncio com fotos (1 a 5), nome, descrição, categoria (chips), condição e modalidade.               | US03, US04   | Sim           | MVP |
| RF-ANU-02 | Exibir o campo de preço obrigatório (maior que zero) apenas para venda e ocultá-lo para doação.                       | US05         | Sim           | MVP |
| RF-ANU-03 | Não pedir frete no anúncio e informar que ele é calculado pela distância.                                             | US15         | Sim           | MVP (parcial): sem campo de frete; o aviso é Fase 2 |
| RF-ANU-04 | Exibir a prévia do card durante o preenchimento.                                                                      | US03         | Sim           | MVP |
| RF-ANU-05 | Pedir confirmação antes da publicação, com resumo do anúncio e as opções "Revisar" e "Publicar agora".                | US03         | Sim           | MVP |
| RF-ANU-06 | Listar em "Meus anúncios" apenas os anúncios do usuário, com status e ações (lápis, lixeira e disponibilidade).       | US14         | Sim           | MVP |
| RF-ANU-07 | Permitir editar o anúncio com o formulário preenchido.                                                                | US06         | Sim           | MVP |
| RF-ANU-08 | Permitir excluir o anúncio com confirmação.                                                                           | US07         | Sim           | MVP |
| RF-ANU-09 | Permitir alternar entre "Disponível" e "Indisponível", retirando o anúncio indisponível da listagem pública.          | US08         | Sim           | MVP |
| RF-ANU-10 | Em caso de erro ao publicar, manter os dados e oferecer "Tentar novamente".                                            | US03         | Sim (simulado) | MVP |
| RF-ANU-11 | Listar as perguntas pendentes dos anúncios do usuário, com resumo do anúncio, e permitir respondê-las.                 | US30         | Sim           | Fase 2 |
| RF-ANU-12 | Exigir bairro e cidade no formulário de anúncio e exibi-los no card e no detalhe do produto.                          | US03         | Sim, no protótipo do MVP | MVP |

### 7.3 Descoberta (RF-DES)

| **ID**    | **Requisito**                                                                                         | **US** | **Protótipo** | **Fase** |
| --------- | ----------------------------------------------------------------------------------------------------- | ------ | ------------- | --- |
| RF-DES-01 | Exibir a vitrine "Achados da semana" na página inicial pública, com filtro por categoria.             | US09   | Sim           | Fase 2 |
| RF-DES-02 | Exibir a listagem "Achados" para usuários autenticados, somente com anúncios disponíveis.             | US09   | Sim           | MVP |
| RF-DES-03 | Buscar por termo no nome e na descrição e exibir a quantidade de resultados.                          | US10   | Sim           | MVP |
| RF-DES-04 | Filtrar por categoria, condição e modalidade em um menu lateral, aplicado pelo botão "Aplicar filtros". | US11   | Sim           | MVP |
| RF-DES-05 | Exibir estado vazio quando a busca ou os filtros não tiverem resultados.                              | US10   | Sim           | MVP |
| RF-DES-06 | Exibir a página de detalhes do produto com todas as informações previstas na US12.                    | US12   | Sim           | MVP (parcial): ver marcações da US12 |
| RF-DES-07 | Permitir adicionar e remover favoritos e listar os favoritos, com contador no menu.                   | US16   | Sim           | MVP |
| RF-DES-08 | Exibir a seção "Imperdíveis" com favoritos que baixaram de preço, mostrando preço anterior e desconto. | US17   | Sim           | MVP    |
| RF-DES-09 | Exibir a seção "Sugeridos pra você" com produtos sugeridos.                                           | US18   | Sim           | Fase 2 |
| RF-DES-10 | Ordenar por relevância, distância, data de publicação e preço (menor e maior).                        | US31   | Sim           | Fase 2 |
| RF-DES-11 | Exibir a distância aproximada nos cards ao ordenar por "Mais perto de você".                          | US31   | Sim (distâncias simuladas) | Fase 2 |
| RF-DES-12 | Oferecer busca, filtros e ordenação em "Meus favoritos".                                              | US16   | Sim           | MVP (parcial): busca e filtros; a ordenação é Fase 2 |
| RF-DES-13 | Exibir estado de carregamento ("Carregando produtos...") na listagem.                                 | US09   | Sim           | MVP |

### 7.4 Perguntas, conversa e notificações (RF-COM)

| **ID**    | **Requisito**                                                                                                   | **US**     | **Protótipo** | **Fase** |
| --------- | --------------------------------------------------------------------------------------------------------------- | ---------- | ------------- | --- |
| RF-COM-01 | Permitir enviar uma pergunta ao anunciante a partir do produto, com perguntas rápidas e validação de texto.     | US13       | Sim           | Fase 2 |
| RF-COM-02 | Exibir perguntas e respostas na página do produto, com quem perguntou e quem respondeu.                         | US13       | Sim           | Fase 2 |
| RF-COM-03 | Não exibir o WhatsApp do anunciante nos anúncios; liberá-lo só para as partes de um pedido.                      | US13, US26 | Sim           | MVP (parcial): não exibir o WhatsApp; a liberação é Fase 2 |
| RF-COM-04 | Avisar o anunciante a cada pedido ou pedido de doação, com o WhatsApp e o recado do interessado.                | US25       | Sim (sininho e conversa) | Fase 2 |
| RF-COM-05 | Criar uma conversa por anunciante a cada pedido e permitir trocar mensagens, com validação de mensagem vazia.   | US32       | Sim (respostas automáticas) | Fase 2 |
| RF-COM-06 | Exibir "Mensagens" com lista de conversas, não lidas e etiqueta "Você comprou" ou "Você vendeu".                | US32       | Sim           | Fase 2 |
| RF-COM-07 | Exibir o sininho com contador de novas, resumo por tipo e lista de notificações com link para o destino.        | US34       | Sim           | Fase 2 |
| RF-COM-08 | Zerar o contador ao abrir o sininho, mantendo destacadas as notificações que eram novas.                         | US34       | Sim           | Fase 2 |

### 7.5 Carrinho, pedido e pagamento (RF-PED)

| **ID**    | **Requisito**                                                                                                     | **US**     | **Protótipo** | **Fase** |
| --------- | ----------------------------------------------------------------------------------------------------------------- | ---------- | ------------- | --- |
| RF-PED-01 | Permitir adicionar produtos de venda ao carrinho, sem duplicar, com aviso de confirmação.                         | US19       | Sim           | Fase 2 |
| RF-PED-02 | Exibir o carrinho com CEP de entrega, itens, frete por item, subtotais, totais e remoção pelo ícone de lixeira.   | US19       | Sim           | Fase 2 |
| RF-PED-03 | Permitir escolher "Entrega" ou "Retirada" para cada item e recalcular frete e total.                              | US20       | Sim           | Fase 2 |
| RF-PED-04 | Exibir a tela de finalização com resumo, total, WhatsApp obrigatório, CEP (apenas com entrega) e recado opcional. | US21       | Sim           | Fase 2 |
| RF-PED-05 | Exibir a etapa de pagamento simulado com escolha entre Pix, cartão de crédito, cartão de débito e boleto.         | US22       | Sim           | Fase 2 |
| RF-PED-06 | Exibir "Pagamento aprovado" após a simulação bem-sucedida e registrar esse status no pedido.                      | US22, US24 | Sim           | Fase 2 |
| RF-PED-07 | Esvaziar o carrinho e exibir a tela de conclusão do pedido.                                                       | US22       | Sim           | Fase 2 |
| RF-PED-08 | Permitir pedir doação direto da página do produto, com escolha de entrega ou retirada.                            | US23       | Sim           | Fase 2 |
| RF-PED-09 | Cobrar apenas o frete em doação com entrega e nenhum valor em doação com retirada.                                | US23       | Sim           | Fase 2 |
| RF-PED-10 | Reservar os anúncios envolvidos após o pedido.                                                                    | US21       | Sim (mensagem) | Fase 2 |
| RF-PED-11 | Exibir "Meus pedidos" com a lista de pedidos e o status geral de cada um.                                         | US24       | Sim           | MVP (com pedidos de exemplo) |
| RF-PED-12 | Calcular frete e prazo pela distância entre o CEP de entrega e a localização do anunciante.                       | US15, US20 | Sim (estimativa simulada por região) | Fase 2 |
| RF-PED-13 | Exibir o detalhe do pedido com linha do tempo por item, CEP de entrega e código de rastreio.                      | US24       | Sim           | Fase 2 |
| RF-PED-14 | Permitir ao anunciante avançar as etapas do item e informar o código de rastreio.                                 | US24       | Não (no protótipo, botão de simulação) | Fase 2 |

---

## 8. Requisitos não funcionais

| **ID**  | **Requisito**                                                                                                                                     | **Fase** |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| RNF01 | **Plataforma:** aplicação web acessada pelo navegador, com layout para desktop (formato do protótipo).                                               | MVP e Fase 2 |
| RNF02 | **Simulação de pagamento:** nenhuma tela ou integração pode gerar cobrança real. Nenhum dado de cartão, Pix ou boleto é pedido ou enviado a instituições financeiras. | Fase 2 |
| RNF03 | **Acessibilidade:** campos com rótulo, foco visível, mensagens de erro anunciadas a leitores de tela, janelas de confirmação identificadas como diálogos, botões só com ícone (carrinho, sininho, lápis, lixeira) com rótulo acessível e contadores anunciados no rótulo (por exemplo, "Notificações, 3 novas"). | MVP e Fase 2, conforme as telas de cada fase |
| RNF04 | **Usabilidade:** campos obrigatórios marcados com *, mensagens de erro junto ao campo, resumo da quantidade de erros no topo do formulário e confirmação antes de ações irreversíveis. | MVP e Fase 2 |
| RNF05 | **Estados de tela:** listagens e áreas pessoais têm estado vazio com orientação e atalho (carrinho, favoritos, meus anúncios, perguntas, mensagens, notificações, meus pedidos e busca sem resultado). A listagem tem estado de carregamento e a publicação tem estado de erro com "Tentar novamente". | MVP: favoritos, meus anúncios, meus pedidos, busca sem resultado, carregamento e erro ao publicar. Fase 2: carrinho, perguntas, mensagens e notificações |
| RNF06 | **Privacidade:** e-mail, WhatsApp e CEP nunca aparecem publicamente. O WhatsApp só é visto pelas partes de um pedido. As conversas são visíveis só para os participantes. | MVP: e-mail, WhatsApp e CEP não aparecem publicamente. Fase 2: WhatsApp entre as partes e conversas |
| RNF07 | **Segurança de acesso:** áreas pessoais (favoritos, carrinho, pedidos, mensagens, notificações, meus anúncios e perfil) exigem autenticação. A senha é sempre exibida mascarada. | MVP: favoritos, pedidos, meus anúncios e senha mascarada. Fase 2: carrinho, mensagens, notificações e perfil |
| RNF08 | **Identidade visual:** a interface segue o design system "Desapega Aí" (`prototipo/artefatos/ds/desapegaai/tokens.css`).                           | MVP e Fase 2 |
| RNF09 | **Atualização das notificações e mensagens:** novas mensagens e notificações aparecem em até alguns segundos com a página aberta, sem recarregar. Não é necessário tempo real. | Fase 2 |

---

## 9. Fluxos principais

**F1 — Cadastro e acesso**
*Fase: MVP*

Página inicial → "Criar conta" → preencher nome, e-mail e senha → "Conta criada" → "Entrar na minha conta" → login → "Achados".

**F2 — Descoberta**
*Fase: MVP (parcial). Ficam para a Fase 2: "Ordenar", "Calcular frete", "Fazer uma pergunta" e o aviso no sininho.*

"Achados" → busca, "Filtros" e/ou "Ordenar" → card do produto → página do produto → "Calcular frete" (opcional) → favoritar (opcional) → "Fazer uma pergunta" (opcional) → resposta no anúncio e aviso no sininho.

**F3 — Compra (venda)**
*Fase: Fase 2*

Página do produto → "Adicionar ao carrinho" → carrinho → CEP em "Entregar em" → entrega ou retirada por item → conferir total → "Enviar pedido" → WhatsApp, CEP e recado → "Continuar para o pagamento" → forma de pagamento simulado → "Simular pagamento de R$ X" → "Pagamento aprovado!" → "Meus pedidos".

**F4 — Doação**
*Fase: Fase 2*

Página do produto de doação → "Quero a doação" → retirada (grátis) ou entrega (só o frete) → WhatsApp e recado → retirada: "Confirmar pedido de doação" → "Pedido de doação enviado!" | entrega: "Continuar para o pagamento do frete" → pagamento simulado → "Pagamento aprovado!".

**F5 — Depois do pedido**
*Fase: MVP (parcial): somente a lista "Meus pedidos". O detalhe, a linha do tempo e a conversa são da Fase 2.*

"Meus pedidos" → "Ver detalhes" → linha do tempo por item → "Falar com {anunciante}" → conversa em "Mensagens".

**F6 — Anunciar**
*Fase: MVP*

"Meus anúncios" → "Anunciar produto" → preencher o formulário (sem frete) → "Publicar anúncio" → confirmação → "Publicar agora" → "Produto publicado!" (ou erro → "Tentar novamente").

**F7 — Gerenciar anúncios e perguntas**
*Fase: MVP (parcial). As perguntas sobre os anúncios são da Fase 2.*

"Meus anúncios" → lápis | lixeira (com confirmação) | "Marcar como indisponível/disponível" → "Perguntas sobre seus anúncios" → "Responder".

**F8 — Notificações**
*Fase: Fase 2*

Sininho → lista de notificações → mensagem (conversa) | resposta (produto) | pergunta (perguntas pendentes).

**F9 — Perfil**
*Fase: Fase 2*

Avatar → "Meu perfil" → "Editar perfil" → salvar → "Perfil atualizado!" | "Excluir minha conta" → confirmação → "Conta excluída".

---

## 10. Fase 2 e funcionalidades fora do escopo

Estar fora do MVP não é o mesmo que estar fora do escopo. A seção 10.1 lista o que está **previsto para a Fase 2**. A seção 10.2 lista o que **não está previsto em nenhuma fase**.

### 10.1 Previstas para a Fase 2

| **Funcionalidade**                                        | **Histórias**          | **Requisitos**                                 |
| --------------------------------------------------------- | ---------------------- | ---------------------------------------------- |
| Recuperação de senha                                      | US02 (parcial)         | RF-CON-10                                      |
| Sair da conta                                             | US29                   | RF-CON-04                                      |
| Perfil, troca de senha e exclusão de conta                | US26, US27, US28       | RF-CON-05 a 08                                 |
| Frete calculado pela distância                            | US15                   | RF-ANU-03 (aviso), RF-PED-12                   |
| Ordenação e distância nos cards                           | US31                   | RF-DES-10, RF-DES-11, RF-DES-12 (ordenação)    |
| Sugeridos pra você                                        | US18                   | RF-DES-09                                      |
| Vitrine pública para visitantes (desde 17/12/2026)        | US09 (parcial)         | RF-DES-01, RN45                                |
| Perguntas públicas e perguntas pendentes do anunciante    | US13, US30             | RF-COM-01, RF-COM-02, RF-ANU-11                |
| Carrinho e escolha entre entrega e retirada               | US19, US20             | RF-PED-01 a 03                                 |
| Finalização do pedido e pagamento simulado                | US21, US22             | RF-PED-04 a 07, RF-PED-10                      |
| Pedido de doação                                          | US23                   | RF-PED-08, RF-PED-09                           |
| Detalhe e acompanhamento do pedido                        | US24 (parcial)         | RF-PED-13, RF-PED-14                           |
| Aviso de pedido ao anunciante                             | US25                   | RF-COM-04, RF-COM-03 (liberação do WhatsApp)   |
| Conversa do pedido e Mensagens                            | US32                   | RF-COM-05, RF-COM-06                           |
| Notificações (sininho)                                    | US34                   | RF-COM-07, RF-COM-08                           |
| Atalhos do menu para as telas acima                       | US33 (parcial)         | RF-CON-09                                      |

O fluxo e as mensagens da recuperação de senha ainda precisam ser detalhados antes da Fase 2.

### 10.2 Fora do escopo (não previstas em nenhuma fase)

| **ID** | **Item**                                    | **Situação nesta versão**                                                                                                                       |
| ------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| FS01   | Pagamentos reais                            | Fora do escopo: cobrança real e integração com bancos, cartões ou gateways. O pagamento simulado está previsto para a **Fase 2** (US22).                    |
| FS02   | Logística de entrega                        | **Revisado na v2.1.** Fora do escopo: integração com transportadoras, cotação real de frete e rastreamento automático. Estão previstos para a **Fase 2**: estimativa de frete e prazo pela distância (US15) e código de rastreio informado pelo anunciante (US24). |
| FS03   | Chat interno                                | **Revisado na v2.1.** A conversa privada **depois do pedido** está prevista para a **Fase 2** (US32). Continuam fora do escopo: chat antes do pedido (na Fase 2, o contato prévio é pelas perguntas públicas), envio de arquivos e chamadas de voz ou vídeo. |
| FS04   | Avaliações e reputação                      | Mantido.                                                                                                                                        |
| FS05   | Aplicativo mobile nativo                    | Mantido.                                                                                                                                        |
| FS06   | Recomendações personalizadas                | A seção "Sugeridos pra você" está prevista para a **Fase 2** (US18). Continua fora do escopo o uso de inteligência artificial para recomendar (ver FS07).     |
| FS07   | Inteligência artificial                     | Mantido: não haverá geração automática de descrições, classificação de produtos, sugestão de preços ou recomendações por IA.                    |
| FS08   | Geolocalização avançada                     | **Revisado na v2.1.** A distância aproximada a partir do CEP ou do bairro/cidade está prevista para a **Fase 2** (RN12, RN42). Continuam fora do escopo: localização pelo GPS do aparelho, rastreamento em tempo real, rotas e mapa. |
| FS09   | Integração com redes sociais                | Mantido.                                                                                                                                        |
| FS10   | Anúncios patrocinados                       | Mantido.                                                                                                                                        |
| FS11   | Leilões                                     | Mantido.                                                                                                                                        |
| FS12   | Troca de produtos                           | Mantido: apenas venda e doação.                                                                                                                 |
| FS13   | Mediação de conflitos                       | Mantido.                                                                                                                                        |
| FS14   | Notificações avançadas                      | **Revisado na v2.1.** A central de notificações dentro da plataforma (sininho) está prevista para a **Fase 2** (US34). Continuam fora do escopo: notificações push, alertas por e-mail ou WhatsApp e alertas sobre produtos novos. |
| FS15   | Relatórios e indicadores avançados          | Mantido. O resumo simples do perfil (US26, Fase 2) não é considerado relatório.                                                                         |

---

## 11. Questões em aberto

As decisões já tomadas continuam válidas. Quando tratam de itens da Fase 2, serão aplicadas naquela fase. A seção 11.4 indica a fase de cada questão ainda aberta.

### 11.1 Resolvidas

| **ID** | **Pergunta**                                                         | **Decisão**                                                                                                  | **Fonte**            |
| ------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------- |
| Q01    | O interessado precisa estar autenticado para contatar o anunciante?  | Sim. Perguntas, pedidos e conversas só existem na área logada.                                               | Protótipo            |
| Q02    | Quais dados são obrigatórios para criar conta?                       | Nome, e-mail e senha (mínimo de 8 caracteres).                                                              | Protótipo            |
| Q03    | Como será o contato entre anunciante e interessado?                  | **v2.1:** antes do pedido, perguntas públicas no anúncio; depois, chat do pedido. Os avisos são dados no sininho da plataforma. O e-mail fica só para a confirmação de cadastro. | Protótipo |
| Q05    | Quais categorias estarão disponíveis?                                | Moda, Casa, Infantil, Livros, Eletrônicos e Esporte e lazer, escolhidas em chips.                            | Protótipo e teste de variantes |
| Q06    | Quais condições do produto?                                          | Novo com etiqueta, Seminovo, Usado e Com marcas de uso.                                                     | Protótipo            |
| Q07    | Quantidade máxima de fotos por anúncio?                              | De 1 a 5 fotos.                                                                                             | Protótipo            |
| Q09    | Produtos vendidos ou doados devem ser ocultados ou sinalizados?      | Saem da listagem pública e aparecem como "Indisponível" em "Meus anúncios".                                 | Protótipo            |
| Q15    | Quais informações do anunciante são públicas?                        | **v2.1:** nome, bairro/cidade, data de entrada e quantidade de anúncios. O WhatsApp só é visto pelas partes de um pedido. | Protótipo |
| Q19    | O usuário pode excluir a conta? O que acontece com os anúncios?      | Sim. Os anúncios saem do ar e os favoritos são apagados, sem possibilidade de desfazer.                     | Protótipo            |
| Q20    | Como os anúncios serão ordenados na listagem?                        | **v2.1:** "Relevância" por padrão, com as opções Mais perto de você, Mais recentes, Menor preço e Maior preço (RN41). | Protótipo |
| Q21    | Haverá pagamento dentro da plataforma?                               | Sim, apenas simulado, com Pix, cartão de crédito, cartão de débito ou boleto e status "Pagamento aprovado". | Decisão da equipe    |
| Q22    | Como o frete é definido na venda?                                    | **v2.1:** calculado pela plataforma pela distância entre o CEP de entrega e o anunciante. Na retirada, não há frete. | Decisão da equipe |
| Q23    | A escolha entre entrega e retirada é por produto ou por pedido?      | Por produto.                                                                                                | Decisão da equipe    |
| Q24    | Haverá tela de acompanhamento de pedidos?                            | Sim, "Meus pedidos", com status geral e linha do tempo por item.                                             | Decisão da equipe    |
| Q25    | Validação do campo de frete no anúncio.                              | **v2.1:** não há campo de frete no anúncio (RN10).                                                          | Decisão da equipe    |
| Q26    | Frete de doação com entrega: quem define e como é pago?              | **v2.1:** a plataforma calcula pela mesma regra da venda, e o interessado paga pela simulação de pagamento.  | Protótipo            |
| Q34    | Quais estados de carregamento e de erro serão exibidos?              | **v2.1:** carregamento da listagem ("Carregando produtos..." com esqueletos) e erro ao publicar, com "Tentar novamente" e dados mantidos. | Protótipo |
| Q38    | De onde vêm os pedidos da lista no MVP?                              | **PRD_v1.0:** de pedidos de exemplo já cadastrados. A criação de pedidos (US19 a US23) fica para a Fase 2.   | Decisão da equipe    |
| Q39    | Haverá contato entre interessado e anunciante no MVP?                | **PRD_v1.0:** não. Perguntas públicas, chat e avisos ficam para a Fase 2.                                    | Decisão da equipe    |
| Q31    | Haverá recuperação de senha?                                         | **PRD_v1.0:** sim, na Fase 2. No MVP, o link "Esqueci minha senha" não aparece.                              | Decisão da equipe    |
| Q33    | Visitantes podem abrir o detalhe e usar a busca sem login?           | **PRD_v1.0:** não. Sem login, só a vitrine pública com filtro por categoria (RN45). **Revisão de 17/12/2026:** a vitrine foi para a Fase 2; no MVP, sem login não há listagem.                          | Decisão da equipe    |

### 11.2 Parcialmente resolvidas

| **ID** | **Pergunta**                                       | **O que já está definido**                                              | **O que falta decidir**                                                        |
| ------ | -------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Q04    | Os anúncios devem apresentar a localização?        | Sim, bairro e cidade aparecem nos cards e no detalhe, e são a base do cálculo de distância e frete. | O formulário de anúncio não pede localização: ela vem do perfil do anunciante? É preciso pedir o CEP do anunciante? **Decidido para o MVP:** campo de texto "Bairro e cidade" no anúncio (RN43). Para a Fase 2, falta definir a origem usada no cálculo de distância e frete. |
| Q14    | É possível reservar um produto durante a negociação? | O protótipo informa: "Os anúncios ficam reservados enquanto vocês conversam." | Por quanto tempo dura a reserva? Como é liberada? Após "Entregue" ou "Retirado", o anúncio fica indisponível automaticamente? |
| Q17    | A plataforma atenderá uma região específica ou todo o território nacional? | Todo o território, com distância nos cards e ordenação "Mais perto de você" (variante B adaptada, seção 12.2). | Haverá filtro por raio (por exemplo, até 5 km), como na variante B original? |
| Q28    | Quais campos cada forma de pagamento simulado exibe? | Nenhum dado de pagamento é pedido; cada forma mostra uma dica. Não há simulação de recusa. | Será preciso simular um pagamento recusado em algum momento? |
| Q29    | Quais status um pedido pode ter e quem os altera?  | Etapas por item (RN26), status geral (RN27) e "Concluído".              | Quem avança cada etapa no produto real (anunciante, comprador ou os dois)? Haverá cancelamento? |
| Q30    | O anunciante terá uma visão dos pedidos recebidos? | Recebe aviso no sininho e conversa marcada "Você vendeu"; responde perguntas em "Meus anúncios". | Haverá uma tela "Pedidos recebidos" para avançar as etapas e informar o rastreio? |

### 11.3 Pendentes

- Q08 — Haverá limite de anúncios por usuário?
- Q10 — Os anúncios precisarão de aprovação antes de serem publicados?
- Q11 — Quais tipos de produto serão proibidos na plataforma?
- Q12 — Os usuários poderão denunciar anúncios, perguntas, mensagens ou outros usuários?
- Q13 — Os anúncios terão prazo de validade?
- Q16 — A plataforma será apenas para pessoas físicas ou também para empresas e instituições?
- Q18 — A plataforma terá alguma forma de monetização no futuro?
- Q27 — Qual é o critério da seção "Sugeridos pra você" e da ordenação "Relevância"? *(Só afeta a Fase 2: no MVP, a ordem é a da RN44.)*
- Q32 — O WhatsApp é obrigatório no perfil, mas não é pedido no cadastro. Ele deve ser solicitado no cadastro ou apenas no primeiro pedido? Com o chat, o WhatsApp ainda é necessário no pedido?
- Q35 — *(nova)* Perguntas e respostas públicas precisam de moderação? O anunciante pode apagar uma pergunta?
- Q36 — *(nova)* Por quanto tempo as conversas ficam guardadas depois que o pedido é concluído?
- Q37 — *(nova)* Quanto tempo as notificações ficam na lista do sininho? Haverá opção de marcar como lida uma a uma?


### 11.4 Questões por fase

| **Fase**                                         | **Questões em aberto ou parcialmente resolvidas**                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Afetam o MVP e precisam de decisão para fechá-lo | Nenhuma                                                                                                           |
| Regras gerais, ainda sem fase                    | Q08, Q10, Q11, Q12, Q13, Q16 e Q18                                                                                |
| Só afetam a Fase 2                               | Q04 (origem da localização para distância e frete), Q14, Q17, Q27, Q28, Q29, Q30, Q32, Q35, Q36 e Q37                                                                      |

---

## 12. Referência ao protótipo

### 12.1 Pranchetas e arquivos

Há dois protótipos, os dois produzidos no Claude Design. Os caminhos partem da pasta `amanda-e-camilla/`.

| **Protótipo**          | **Pasta**              | **Para quê**                                                                                                                                  |
| ---------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **MVP** (este PRD) | `prototipo/`   | Só as telas do MVP: é o que será construído e avaliado. `html/desapega-ai-prototipo-mvp1.html` abre como um app, da página inicial até Meus pedidos, sem passar por nenhuma tela da Fase 2. Desde 17/12/2026, a página "Achados" é igual à tela construída na listagem, com a faixa "Imperdíveis" (US17), e a vitrine "Achados da semana" (Fase 2) saiu do Fluxo 1. |
| Completo (visão)       | Só no histórico do git | Todas as telas, do MVP e da Fase 2: é a visão do produto. Abre em `html/desapega-ai-prototipo.html`. |

Pranchetas do protótipo do MVP:

| **Prancheta**                                    | **Arquivo**                 | **Conteúdo**                                                                                                              |
| ------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Fluxo 1 — Início, entrar e criar conta           | `artefatos/Main.dc.html`    | Página inicial pública, sem lista de produtos ("Achados" leva ao login), login e cadastro. A vitrine "Achados da semana" é da **Fase 2** e saiu do protótipo em 17/12/2026. |
| Fluxo 2 — Login, achados, favoritos e pedidos    | `artefatos/Fluxo2.dc.html`  | Achados (carregamento, faixa "Imperdíveis", busca só visual e "Filtros" só com o grupo "Tipo"), detalhe do produto sem negociação, favoritos e Meus pedidos com 3 pedidos de exemplo. |
| Fluxo 3 — Meus anúncios e novo anúncio           | `artefatos/Fluxo3.dc.html`  | Meus anúncios, novo anúncio com "Bairro e cidade" (RN43), edição, confirmação, erro ao publicar, disponibilidade e exclusão. |
| Achados — página principal logada                | `artefatos/Achados.dc.html` | Mesma lógica do Fluxo 2, aberta direto em "Achados".                                                                      |
| Teste de variantes                               | `artefatos/comparacoes/`    | Categoria no novo anúncio (`AnuncioA` a `C`) e busca (`BuscaA` a `C`). As variantes de região são da Fase 2 e ficam só no protótipo completo.                 |

O protótipo completo tem, além disso, o Fluxo 4 (perfil) e as variantes de região. O README da raiz do repositório explica como abrir o protótipo do MVP ("Como abrir o protótipo").

**Limitações conhecidas do protótipo do MVP** (não são regras do produto):

- Os dados são de exemplo, e Meus pedidos sempre mostra os mesmos 3 pedidos (Q38).
- Cada prancheta guarda o próprio estado: um anúncio publicado no Fluxo 3 não aparece em Achados.
- Lista vazia e falha ao carregar (US09) aparecem mudando a propriedade `listagem` da prancheta no Claude Design.
- Para facilitar a demonstração, o login aceita qualquer e-mail e senha. No produto, vale a RN35.
- Em "Achados" e em "Meus favoritos", a busca é só visual e o menu "Filtros" tem só o grupo "Tipo", como na tela construída (spec da listagem, seção 5.1). A busca (US10) e os grupos "Condição" e "Venda ou doação" (US11) são do MVP, mas ainda não têm spec.
- As variantes de busca (A a C) foram mantidas como registro do teste e ainda mostram o filtro de distância, que é da Fase 2. A variante escolhida aparece sem distância no Fluxo 2.

### 12.2 Teste de variantes (funcionalidades comparadas)

| **Funcionalidade**                     | **Opção A**                                | **Opção B**                                  | **Opção C**                              | **Escolhida**                               |
| -------------------------------------- | ------------------------------------------ | -------------------------------------------- | ---------------------------------------- | ------------------------------------------- |
| Categoria no novo anúncio              | Categorias em chips                        | Categorias com ícones                        | Sem categoria, só busca                  | **A** — usada no Fluxo 3 (RN05)             |
| Região (Q17)                           | Sem filtro de local                        | "Perto de mim" com raio                      | Cidade no primeiro acesso                | **B, adaptada** — distância nos cards e "Mais perto de você" no Ordenar, sem o raio (RN42) |
| Busca em "Com base no que você viu e comprou" | Botão "Filtros" com menu lateral    | Filtros junto com a busca                    | Controle (como estava)                   | **A** — usada em Achados e Favoritos (US11) |

As comparações completas (`AnuncioA/B/C`, `RegiaoA/B/C` e `BuscaA/B/C`) ficavam no protótipo completo, hoje só no histórico do git. O protótipo do MVP traz só as de categoria no novo anúncio (`AnuncioA/B/C`) e as de busca (`BuscaA/B/C`).

---

## 13. Rastreabilidade: protótipo × histórias × requisitos

A coluna "Onde ver" diz em qual protótipo está a tela: **MVP** é o protótipo do repositório (`prototipo/`, seção 12.1), e **Completo** é o protótipo com as telas da Fase 2, que está só no histórico do git. A coluna "MVP / Fase 2" mostra o que vai para a construção e os testes do MVP. Em "MVP (parcial)", os trechos da Fase 2 estão marcados nos critérios da história (seção 6). Alguns requisitos de linhas da Fase 2 também têm uma parte no MVP: RF-COM-03 (não exibir o WhatsApp) e RF-ANU-03 (formulário sem campo de frete).

| **Funcionalidade**                         | **Tela no protótipo**                       | **Onde ver** | **História** | **Requisitos**                   | **Situação no protótipo** | **MVP / Fase 2** |
| ------------------------------------------ | ------------------------------------------- | ------------ | ------------ | -------------------------------- | ------------------------- | --- |
| Cadastro com validações                    | Fluxo 1 — Criar conta                       | MVP | US01         | RF-CON-01, RF-CON-02             | Presente                  | MVP |
| Login                                      | Fluxo 1 / Fluxo 2 — Entrar                  | MVP | US02         | RF-CON-03                        | Parcial                   | MVP |
| Recuperação de senha                       | Fluxo 2 — link "Esqueci minha senha"        | Nenhum | US02         | RF-CON-10                        | Ausente                   | Fase 2 |
| Sair                                       | Menu do avatar                              | Completo | US29         | RF-CON-04                        | Presente                  | Fase 2 |
| Menu do topo                               | Todos os fluxos logados                     | MVP | US33         | RF-CON-09                        | Presente                  | MVP (parcial) |
| Vitrine pública com categorias             | Fluxo 1 — Achados da semana                 | Completo | US09         | RF-DES-01                        | Presente                  | Fase 2 |
| Listagem logada e carregamento             | Fluxo 2 — Achados                           | MVP | US09         | RF-DES-02, RF-DES-13             | Presente                  | MVP (parcial) |
| Busca                                      | Fluxo 2 — Achados                           | MVP (só visual) e Completo | US10         | RF-DES-03, RF-DES-05             | Presente                  | MVP |
| Filtros em menu lateral                    | Fluxo 2 — Filtros                           | MVP (só o grupo "Tipo") e Completo | US11         | RF-DES-04                        | Presente                  | MVP (parcial) |
| Ordenação e distância                      | Fluxo 2 — Ordenar                           | Completo | US31         | RF-DES-10, RF-DES-11             | Presente                  | Fase 2 |
| Detalhe do produto                         | Fluxo 2 — Produto                           | MVP | US12         | RF-DES-06                        | Presente                  | MVP (parcial) |
| Favoritos com busca, filtros e ordenação   | Fluxo 2 — Meus favoritos                    | MVP (sem a ordenação e só com o grupo "Tipo") e Completo | US16         | RF-DES-07, RF-DES-12             | Presente                  | MVP (parcial) |
| Imperdíveis (baixa de preço)               | Fluxo 2 — Achados                           | MVP | US17         | RF-DES-08                        | Presente                  | MVP    |
| Sugeridos pra você                         | Fluxo 2 — Achados                           | Completo | US18         | RF-DES-09                        | Presente                  | Fase 2 |
| Perguntas e respostas no anúncio           | Fluxo 2 — Produto                           | Completo | US13         | RF-COM-01, RF-COM-02, RF-COM-03  | Presente                  | Fase 2 |
| Perguntas pendentes do anunciante          | Fluxo 3 — Meus anúncios                     | Completo | US30         | RF-ANU-11                        | Presente                  | Fase 2 |
| Conversa do pedido e Mensagens             | Fluxo 2 — Mensagens                         | Completo | US32         | RF-COM-05, RF-COM-06             | Presente (simulado)       | Fase 2 |
| Sininho de notificações                    | Todos os fluxos logados                     | Completo | US34         | RF-COM-07, RF-COM-08             | Presente                  | Fase 2 |
| Aviso de pedido ao anunciante              | Sininho e Mensagens ("Você vendeu")         | Completo | US25         | RF-COM-04                        | Presente                  | Fase 2 |
| Carrinho                                   | Fluxo 2 — Carrinho                          | Completo | US19         | RF-PED-01, RF-PED-02             | Presente                  | Fase 2 |
| Entrega ou retirada por item               | Fluxo 2 — Carrinho                          | Completo | US20         | RF-PED-03                        | Presente                  | Fase 2 |
| Frete pela distância                       | Fluxo 2 — Calcular frete / Carrinho; Fluxo 3 — aviso | Completo | US15 | RF-ANU-03, RF-PED-12             | Presente (simulado)       | Fase 2 |
| Finalização do pedido                      | Fluxo 2 — Enviar pedido                     | Completo | US21         | RF-PED-04, RF-PED-10             | Presente                  | Fase 2 |
| Pagamento simulado e "Pagamento aprovado"  | Fluxo 2 — Pagamento                         | Completo | US22         | RF-PED-05, RF-PED-06, RF-PED-07  | Presente                  | Fase 2 |
| Pedido de doação                           | Fluxo 2 — Quero a doação                    | Completo | US23         | RF-PED-08, RF-PED-09             | Presente                  | Fase 2 |
| Meus pedidos e acompanhamento              | Fluxo 2 — Meus pedidos / Detalhe            | MVP (lista) e Completo | US24         | RF-PED-11, RF-PED-13, RF-PED-14  | Presente (etapas avançadas por simulação) | MVP: lista (RF-PED-11). Fase 2: detalhe e acompanhamento (RF-PED-13 e 14) |
| Publicar anúncio e erro ao publicar        | Fluxo 3 — Novo anúncio                      | MVP | US03, US04, US05 | RF-ANU-01, 02, 04, 05, 10, 12 | Presente (RF-ANU-12 só no protótipo do MVP) | MVP (parcial) |
| Meus anúncios                              | Fluxo 3 — Meus anúncios                     | MVP | US14         | RF-ANU-06                        | Presente                  | MVP (parcial) |
| Editar anúncio                             | Fluxo 3 — lápis                             | MVP | US06         | RF-ANU-07                        | Presente                  | MVP |
| Excluir anúncio                            | Fluxo 3 — lixeira                           | MVP | US07         | RF-ANU-08                        | Presente                  | MVP (parcial) |
| Disponibilidade                            | Fluxo 3 — Marcar como indisponível          | MVP | US08         | RF-ANU-09                        | Presente                  | MVP |
| Perfil                                     | Fluxo 4 — Meu perfil                        | Completo | US26         | RF-CON-05                        | Presente                  | Fase 2 |
| Editar perfil e senha                      | Fluxo 4 — Editar perfil                     | Completo | US27         | RF-CON-06, RF-CON-07             | Presente                  | Fase 2 |
| Excluir conta                              | Fluxo 4 — Excluir minha conta               | Completo | US28         | RF-CON-08                        | Presente                  | Fase 2 |

---

## 14. Histórico de versões

- **v1.0:** histórias US01 a US14; contato apenas por canal externo.
- **v2.0 (14/12/2026):** carrinho, entrega ou retirada, pagamento simulado, pedidos, favoritos, Imperdíveis, sugestões, perfil e conta (US15 a US29).
- **v2.1 (15/12/2026):** alinhamento ao protótipo atualizado.
  - **Frete:** calculado pela distância; o anunciante não informa mais o frete (RN10, RN12, RN14 e RN18; US15 reescrita; Q22, Q25 e Q26 resolvidas).
  - **Contato:** WhatsApp fora dos anúncios e da opção do perfil (RN31 e RN38; US13, US26 e US27 revisadas).
  - **Perguntas:** perguntas e respostas públicas no anúncio (RN29 e RN30; US13) e área de perguntas pendentes em "Meus anúncios" (US30).
  - **Conversa:** chat do pedido e tela "Mensagens" com etiquetas "Você comprou" e "Você vendeu" (RN32 e RN33; US32).
  - **Notificações:** sininho com mensagens, respostas e perguntas (RN34; US34; Q03 resolvida).
  - **Pedidos:** acompanhamento por item com linha do tempo e código de rastreio (RN26 a RN28; US24 revisada).
  - **Descoberta:** ordenação, inclusive por distância (RN41 e RN42; US31; Q20 resolvida). Busca, filtros e ordenação em "Meus favoritos" (US16). Filtros em menu lateral (US11).
  - **Navegação:** menu do topo com ícone do carrinho, sininho e menu do avatar (US33).
  - **Anúncios:** ações por ícone (lápis e lixeira), edição com formulário preenchido, erro ao publicar com "Tentar novamente" e estado de carregamento (Q34 resolvida).
  - **Variantes:** registro das opções escolhidas (seção 12.2).
  - **Escopo e questões:** FS02, FS03, FS08 e FS14 revisados. Novas questões Q35 a Q37.
  - **Renumeração:** as regras RN19 a RN40 foram renumeradas por causa das novas regras.
- **PRD_v1.0, MVP (15/12/2026):** cópia da v2.1 com o escopo dividido em MVP e Fase 2. Antes, este arquivo se chamava "PRD_v2.0".
  - **Escopo:** dez funcionalidades no MVP (seção 2.2) e as demais na Fase 2 (seção 10.1), separadas do que está fora do escopo (seção 10.2).
  - **Histórias e critérios:** textos e numerações da v2.1 mantidos, com indicação de fase. São 16 histórias no MVP, inteiras ou em parte (US01 a US12, US14, US16, US24 e US33), e 18 só na Fase 2.
  - **Regras, requisitos, fluxos e rastreabilidade:** indicação de fase nas seções 5.3, 7, 8, 9, 12.1 e 13.
  - **Fora do escopo:** FS01, FS02, FS03, FS06, FS08 e FS14 trocam "no escopo" por "previsto para a Fase 2".
  - **Localização:** campo "Bairro e cidade" no anúncio (RN43, RF-ANU-12 e novo critério na US03). Q04 decidida para o MVP.
  - **Pedidos no MVP:** lista com pedidos de exemplo (novo critério na US24). Q38 criada e resolvida.
  - **Contato no MVP:** não haverá. Q39 criada e resolvida.
  - **Ordem da listagem no MVP:** mais recentes primeiro (RN44). A Q27 passa a afetar só a Fase 2.
  - **Visitantes:** sem login, só a vitrine pública (RN45). Q33 resolvida.
  - **Recuperação de senha:** na Fase 2 (RF-CON-10). Q31 resolvida.
  - **Listagem:** mensagens de lista vazia e de falha ao carregar (US09), vindas da spec da listagem. Localização do anunciante no detalhe vem do anúncio (US12, RN38).
  - **Protótipo:** protótipo próprio do MVP, só com as telas do MVP. O protótipo completo, com as telas da Fase 2, saiu do repositório e hoje está só no histórico do git (seção 12.1).
- **PRD_v1.0, revisão de 17/12/2026:** a US17 ("Imperdíveis", RF-DES-08) passa da Fase 2 para o MVP, dentro da funcionalidade 9 (Favoritos), por decisão da dupla. O feedback da Aula 04 permite incluir no máximo uma história da Fase 2. A US18 ("Sugeridos pra você") continua na Fase 2. Passam a ser 17 histórias no MVP e 17 só na Fase 2.
- **PRD_v1.0, revisão de 17/12/2026 (listagem só com login):** a vitrine pública "Achados da semana" (primeiro critério e vitrine de 8 da US09, RF-DES-01 e RN45) passa para a Fase 2, por decisão da dupla. No MVP, sem login não há listagem: a página inicial e "Achados" levam para o login. O filtro por categoria passa a ficar em "Achados", no botão "Filtros" (grupo "Tipo" da US11). Seções 2.2, 5.2, 5.3, 6.3, 7.3, 10.1, 12.1, Q33 e 13 atualizadas. No protótipo do MVP, a vitrine do Fluxo 1 fica como visão da Fase 2, sem mudar o protótipo. O número de histórias não muda.
- **PRD_v1.0, revisão de 18/12/2026 (protótipo igual à tela):** seções 12.1 e 13 alinhadas ao protótipo do MVP, que em 17/12/2026 passou a ser igual à tela construída na listagem: a vitrine "Achados da semana" saiu do Fluxo 1, a faixa "Imperdíveis" (US17) entrou em "Achados", e a busca e o menu "Filtros" (só o grupo "Tipo") ficaram como na tela. Na seção 13, a linha de publicação de anúncio passa a indicar que o RF-ANU-12 está no protótipo do MVP. Nenhuma regra, história ou fase muda.
