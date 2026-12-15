# Especificação — Desapega Aí

Documentos relacionados:

- [`PRD.md`](PRD.md) (v2.1): requisitos completos, com cada critério em Dado/Quando/Então;
- [`TechDesign.md`](TechDesign.md) (v2.1): como construir;
- protótipo navegável em [`../prototipo/`](../prototipo/).

Esta especificação junta o essencial dos três. Ela mostra as telas e as rotas, as jornadas com seus estados de erro e **qual teste vai garantir cada critério**.

> **Situação:** ainda não há código. A coluna "Teste" da seção 6 é o plano de testes. Os nomes dos arquivos seguem a pilha do TechDesign: API em Node.js + Express testada com Vitest + Supertest (`api/tests/`) e telas testadas com Playwright (`web/e2e/`).

## 1. O quê

Uma aplicação web para **vender e doar itens usados**:

- **Anunciante:** publica o produto com fotos, categoria, condição e modalidade (venda ou doação) e responde às perguntas públicas.
- **Interessado:** busca, filtra, ordena (inclusive por distância), favorita e pergunta. Depois, monta o carrinho, escolhe entrega ou retirada por item e vê o frete calculado pela distância até o CEP.
- **Pedido:** é concluído com um **pagamento simulado**, sem cobrança real. Depois do pedido:
  - as partes conversam pelo chat do pedido;
  - o comprador acompanha cada item por etapas;
  - tudo o que acontece aparece no sininho de notificações.

## 2. Por quê

Muita gente tem coisas paradas em bom estado e não sabe para quem passar. Do outro lado, há quem procure usados baratos ou doações perto de casa. Os grupos de bairro e os classificados genéricos misturam tudo, não dizem quanto custa entregar e expõem o telefone de quem anuncia.

O Desapega Aí resolve isso assim:

- mostra o que está perto;
- calcula o frete antes do pedido;
- só libera o contato privado depois de um pedido;
- mantém as dúvidas públicas no próprio anúncio, para o anunciante não responder a mesma pergunta várias vezes.

## 3. Para quem

| Perfil | O que faz |
|---|---|
| Visitante | Vê a vitrine pública "Achados da semana", cria conta e entra. |
| Interessado (comprador) | Busca, favorita, pergunta, compra, pede doação, acompanha pedidos e conversa com quem vendeu. |
| Anunciante (vendedor ou doador) | Publica e gerencia anúncios, responde perguntas e conversa com quem comprou. |

Uma mesma conta pode ser interessado e anunciante.

## 4. Glossário

| Termo | Significado |
|---|---|
| Anúncio | Produto publicado, com 1 a 5 fotos, nome, descrição, categoria, condição e modalidade. Tem status: disponível, reservado ou indisponível. |
| Modalidade | Venda (preço maior que zero) ou doação (sem preço, aparece como "Grátis" ou "Doação"). |
| Forma de recebimento | Entrega (com frete) ou retirada (sem frete), escolhida por item. |
| Frete | Valor estimado pela distância entre o CEP de entrega e a localização do anunciante. Nunca é digitado pelo anunciante. |
| Pedido | Compra (vários itens do carrinho) ou doação (um item). Guarda uma cópia de nome, preço, frete, distância e prazo. |
| Etapa | Andamento de um item do pedido. Entrega: Pagamento aprovado → Preparando envio → Enviado → Entregue. Retirada: Pagamento aprovado (ou Pedido de doação enviado) → Retirada combinada → Retirado. |
| Status geral | A etapa menos avançada entre os itens do pedido, ou "Concluído" quando todos chegam ao fim. |
| Pergunta | Dúvida pública sobre um anúncio. Só o anunciante responde. É "pendente" enquanto não tem resposta. |
| Conversa | Chat privado de um pedido, com uma conversa por anunciante. Para quem consulta, ela aparece como "Você comprou" ou "Você vendeu". |
| Notificação | Item do sininho: mensagem, resposta, pergunta ou pedido. É "nova" até o sininho ser aberto. |
| Erro | Mensagem que impede a ação. Nada é gravado e o formulário mantém o que foi digitado. |
| Aviso | Mensagem que só informa. A ação acontece do mesmo jeito. |

## 5. Telas e rotas

### 5.1 Telas (front-end)

| Tela (prancheta do protótipo) | Rota | Acesso | O que faz |
|---|---|---|---|
| Início público (Fluxo 1) | `/` | Público | Vitrine "Achados da semana" com filtro por categoria; botões "Entrar" e "Criar conta". |
| Entrar (Fluxo 1/2) | `/entrar` | Público | E-mail e senha; com sucesso, vai para `/achados`. |
| Criar conta (Fluxo 1) | `/criar-conta` | Público | Nome, e-mail e senha; com sucesso, mostra "Conta criada, {nome}!". |
| Achados (Fluxo 2) | `/achados` | Logado | Imperdíveis, Sugeridos, busca, "Filtros", "Ordenar" e lista. |
| Produto (Fluxo 2) | `/anuncios/:id` | Logado | Detalhes, "Calcular frete", carrinho ou "Quero a doação" e perguntas. |
| Meus favoritos (Fluxo 2) | `/favoritos` | Logado | Favoritos com busca, filtros e ordenação próprios. |
| Carrinho (Fluxo 2) | `/carrinho` | Logado | "Entregar em", itens com entrega ou retirada, lixeira e totais. |
| Finalização (Fluxo 2) | `/pedido/finalizar` | Logado | WhatsApp, CEP e recado; ou "Pedir esta doação". |
| Pagamento (Fluxo 2) | `/pedido/pagamento` | Logado | Formas simuladas e "Simular pagamento de R$ X". |
| Conclusão (Fluxo 2) | `/pedido/concluido` | Logado | "Pagamento aprovado!" ou "Pedido de doação enviado!". |
| Meus pedidos (Fluxo 2) | `/pedidos` | Logado | Lista com status geral e "Ver detalhes". |
| Detalhe do pedido (Fluxo 2) | `/pedidos/:id` | Logado (comprador) | Linha do tempo por item, CEP, rastreio e "Falar com {anunciante}". |
| Mensagens (Fluxo 2) | `/mensagens` e `/mensagens/:conversaId` | Logado (participante) | Lista de conversas com etiqueta e a conversa aberta. |
| Meus anúncios (Fluxo 3) | `/meus-anuncios` | Logado | Anúncios com lápis, lixeira e disponibilidade; "Perguntas sobre seus anúncios" (`#perguntas`). |
| Novo anúncio / edição (Fluxo 3) | `/meus-anuncios/novo` e `/meus-anuncios/:id/editar` | Logado (dono) | Formulário, prévia, confirmação e erro com "Tentar novamente". |
| Meu perfil (Fluxo 4) | `/perfil` | Logado | Dados da conta, o que aparece nos anúncios e resumo. |
| Editar perfil (Fluxo 4) | `/perfil/editar` | Logado | Dados, senha e "Excluir minha conta". |

**Componentes presentes em todas as telas logadas:**

- menu do topo com "Achados", "Favoritos", sininho, ícone do carrinho e foto de perfil;
- menu do avatar com "Meu perfil", "Meus pedidos", "Mensagens", "Meus anúncios" e "Sair".

### 5.2 API (resumo do TechDesign, seção 4.3)

| Recurso | Rotas |
|---|---|
| Conta | `POST /auth/cadastro`, `POST /auth/login`, `POST /auth/sair`, `GET/PATCH /perfil`, `PUT /perfil/senha`, `DELETE /perfil` |
| Anúncios | `POST /anuncios` (com `Idempotency-Key`), `PATCH/DELETE /anuncios/:id`, `PATCH /anuncios/:id/status`, `POST /anuncios/:id/fotos/upload-url` |
| Descoberta | `GET /anuncios?q=&categoria=&condicao=&modalidade=&ordem=&cursor=`, `GET /anuncios/:id`, `GET /sugestoes`, `GET /favoritos/imperdiveis` |
| Favoritos | `GET /favoritos?…` (mesmos parâmetros), `PUT/DELETE /favoritos/:anuncioId` |
| Frete | `GET /frete?anuncio=&cep=` |
| Carrinho | `GET /carrinho`, `PUT /carrinho/cep`, `POST /carrinho/itens`, `PATCH/DELETE /carrinho/itens/:anuncioId` |
| Pedidos | `POST /pedidos`, `GET /pedidos`, `GET /pedidos/:id`, `POST /pedidos/:id/itens/:itemId/etapa` |
| Perguntas | `POST/GET /anuncios/:id/perguntas`, `GET /meus-anuncios/perguntas?pendentes=true`, `POST /perguntas/:id/resposta` |
| Conversas | `GET /conversas`, `GET/POST /conversas/:id/mensagens`, `POST /conversas/:id/lida` |
| Notificações | `GET /notificacoes/contagem`, `GET /notificacoes`, `POST /notificacoes/vistas` |

## 6. Jornadas

### J1 — Criar conta e entrar

1. Na página inicial, clica em "Criar conta", preenche nome, e-mail e senha e vê "Conta criada, {nome}!" (US01).
2. Clica em "Entrar na minha conta", informa e-mail e senha e chega em "Achados" (US02).

**Estados de erro:**

- campo vazio ("Conta pra gente seu nome.", "Informe seu e-mail.", "Crie uma senha.");
- e-mail incompleto;
- senha com menos de 8 caracteres;
- e-mail já cadastrado ("Esse e-mail já tem conta. Quer entrar?");
- login vazio ("Preencha e-mail e senha para entrar.");
- credenciais inválidas, sem dizer qual campo está errado.

### J2 — Encontrar um produto

1. Em "Achados", vê "Carregando produtos..." e depois a lista, com Imperdíveis e Sugeridos (US09, US17, US18).
2. Busca um termo, abre "Filtros", marca tipo, condição e modalidade e clica em "Aplicar filtros" (US10, US11).
3. Em "Ordenar", escolhe "Mais perto de você" e vê a distância em cada card (US31).
4. Abre o produto, calcula o frete com o CEP e favorita (US12, US15, US16).

**Estados de erro e casos de borda:**

- busca sem resultado ("Nada por aqui com esses filtros");
- CEP com menos de 8 números ("Digite um CEP com 8 números.");
- CEP com prefixo desconhecido ("Não encontramos esse CEP.");
- "Mais perto de você" sem CEP no perfil nem na sessão (a tela pede o CEP);
- anúncio que ficou indisponível enquanto a pessoa navegava (some da lista; o detalhe mostra que não está mais disponível).

### J3 — Perguntar antes de comprar

1. No produto, clica em "Fazer uma pergunta", escolhe uma pergunta rápida ou escreve a sua e envia (US13).
2. Vê "Aguardando resposta de {anunciante}…".
3. O anunciante responde (J7), e o interessado recebe uma notificação de resposta no sininho, que leva de volta ao produto (US34).

**Estados de erro:** pergunta vazia ("Escreva sua pergunta antes de enviar.").

### J4 — Comprar (a jornada principal)

1. Adiciona produtos ao carrinho, informa o CEP em "Entregar em" e escolhe entrega ou retirada em cada item (US19, US20).
2. Clica em "Enviar pedido", informa o WhatsApp e confere o CEP preenchido e o total (US21).
3. No pagamento, escolhe Pix, crédito, débito ou boleto e clica em "Simular pagamento de R$ X" (US22).
4. Vê "Pagamento aprovado!" e vai para "Meus pedidos" (US24).

**Estados de erro e casos de borda:**

- item com entrega e sem CEP: "Enviar pedido" não avança;
- WhatsApp com menos de 10 dígitos;
- nenhuma forma de pagamento escolhida;
- item que deixou de estar disponível no momento do pedido (o pedido não é criado e o item é sinalizado no carrinho);
- dois compradores pedindo o mesmo item ao mesmo tempo (só um pedido é criado);
- todos os itens com retirada (frete total R$ 0);
- produto de doação não entra no carrinho.

### J5 — Pedir uma doação

1. No produto de doação, clica em "Quero a doação" (US23).
2. **Retirada:** total "Grátis", "Confirmar pedido de doação" e "Pedido de doação enviado!".
3. **Entrega:** informa o CEP e clica em "Continuar para o pagamento do frete". O pagamento simulado cobra só o frete.

**Estados de erro:** WhatsApp inválido; CEP inválido na entrega.

### J6 — Acompanhar o pedido e conversar

1. Em "Meus pedidos", abre "Ver detalhes" e vê a linha do tempo de cada item (US24).
2. Clica em "Falar com {anunciante}" e conversa em "Mensagens", na conversa marcada "Você comprou" (US32).
3. Quando o anunciante avança uma etapa, o comprador vê a nova data na linha do tempo e uma mensagem do sistema na conversa. Em "Enviado", também aparece o código de rastreio.

**Estados de erro e casos de borda:**

- mensagem vazia ("Escreva uma mensagem antes de enviar.");
- conversa de outra pessoa pelo endereço (responde "não encontrada");
- sem pedidos, não há conversas (mensagem de orientação);
- anúncio excluído depois do pedido (o pedido continua com os dados copiados).

### J7 — Anunciar e responder perguntas

1. Em "Meus anúncios", clica em "Anunciar produto", preenche o formulário (sem frete) e confirma em "Publicar agora" (US03 a US05, US15).
2. Recebe uma notificação "Nova pergunta em {anúncio}" e abre "Perguntas sobre seus anúncios" (US30, US34).
3. Responde. A pergunta sai da lista de pendentes e a resposta aparece no anúncio.
4. Gerencia o anúncio: lápis para editar, lixeira para excluir e "Marcar como indisponível" (US06 a US08, US14).

**Estados de erro e casos de borda:**

- "Faltam N coisas para publicar." com cada campo destacado;
- preço vazio ou zero na venda;
- erro do servidor ao publicar: dados mantidos e "Tentar novamente" sem duplicar o anúncio;
- resposta vazia ("Escreva a resposta antes de enviar.");
- excluir um anúncio com perguntas (as perguntas somem junto);
- outro usuário tentando editar ou responder pelo endereço (responde "não encontrado").

### J8 — Ver notificações

1. O sininho mostra o número de novas. Ao abrir, o número some, as novas ficam destacadas e o topo mostra o resumo por tipo (US34).
2. Clica em uma notificação e vai para a conversa, o produto ou as perguntas pendentes.

**Casos de borda:** sem notificações ("Nada por aqui ainda."); várias mensagens da mesma conversa antes de abrir o sininho (viram uma notificação só).

### J9 — Cuidar da conta

1. Em "Meu perfil", confere o que aparece nos anúncios. O WhatsApp aparece com a indicação "só aparece para quem fizer um pedido com você" (US26).
2. Edita os dados ou a senha e vê "Perfil atualizado!" (US27).
3. Se quiser, exclui a conta com confirmação (US28) ou sai pelo menu do avatar (US29).

**Estados de erro:** os erros da US27 ("Falta corrigir N campos."); senha atual incorreta; nova senha curta.

## 7. Critérios de aceite e testes

Cada critério está escrito por inteiro no [`PRD.md`](PRD.md), na história indicada. A numeração `CAxx.y` é desta especificação: `xx` é a história e `y` é a ordem do critério. Todos os testes estão **planejados**.

### Conta e acesso

| Critério | O que garante | Teste | Parte |
|---|---|---|---|
| CA01.1 | Cadastro válido cria a conta e guarda só o hash da senha | `api/tests/auth.test.ts › cria conta e guarda senha com argon2id` | back |
| CA01.2 | Campos vazios e e-mail incompleto citam o campo | `api/tests/auth.test.ts › cadastro inválido cita o campo` | back |
| CA01.3 | Senha com 7 caracteres é erro; com 8 é aceita | `api/tests/auth.test.ts › senha mínima de 8` | back |
| CA01.4 | E-mail repetido não cria outra conta | `api/tests/auth.test.ts › e-mail duplicado é recusado` | back |
| CA02.1 | Login correto cria sessão com cookie HttpOnly | `api/tests/auth.test.ts › login cria sessão segura` | back |
| CA02.2 | Login errado não diz qual campo está errado | `api/tests/auth.test.ts › credencial inválida tem mensagem única` | back |
| CA29.1 | "Sair" invalida a sessão no servidor | `api/tests/auth.test.ts › sair invalida a sessão` | back |
| CA33.1 | Menu do topo com contadores e menu do avatar | `web/e2e/menu.spec.ts › mostra contadores e itens do avatar` | front |
| CA26.1 | Perfil não mostra o WhatsApp como público | `web/e2e/perfil.spec.ts › whatsapp só para quem fizer pedido` | front |
| CA27.1 | Erros de edição citam os campos; "Perfil atualizado!" ao salvar | `api/tests/perfil.test.ts › validação do perfil` | back |
| CA27.2 | Troca de senha exige a senha atual e encerra as outras sessões | `api/tests/perfil.test.ts › troca de senha` | back |
| CA28.1 | Excluir conta tira os anúncios do ar e apaga favoritos, carrinho e notificações | `api/tests/perfil.test.ts › exclusão de conta` | back |

### Anúncios e perguntas do anunciante

| Critério | O que garante | Teste | Parte |
|---|---|---|---|
| CA03.1 | Anúncio válido é publicado e aparece na listagem e em "Meus anúncios" | `api/tests/anuncios.test.ts › publica anúncio válido` | back |
| CA03.2 | Campos obrigatórios ausentes geram a lista de erros | `api/tests/anuncios.test.ts › anúncio incompleto lista os erros` | back |
| CA03.3 | Mesma `Idempotency-Key` não cria anúncio duplicado | `api/tests/anuncios.test.ts › tentar novamente não duplica` | back |
| CA03.4 | Erro ao publicar mantém os dados e oferece "Tentar novamente" | `web/e2e/anunciar.spec.ts › erro ao publicar mantém o formulário` | front |
| CA04.1 | Só uma modalidade; sem modalidade é erro | `api/tests/anuncios.test.ts › modalidade obrigatória e única` | back |
| CA05.1 | Venda exige preço > 0; doação não aceita preço | `api/tests/anuncios.test.ts › check modalidade × preço` | back |
| CA15.1 | Formulário não tem campo de frete e mostra o aviso | `web/e2e/anunciar.spec.ts › sem campo de frete` | front |
| CA06.1 | Edição abre preenchida e salva com "Anúncio atualizado!" | `web/e2e/anunciar.spec.ts › edita anúncio` | front |
| CA06.2 | Só o dono edita (outro usuário recebe 404) | `api/tests/anuncios.test.ts › exigirDono na edição` | back |
| CA07.1 | Excluir pede confirmação e esconde o anúncio e as perguntas | `api/tests/anuncios.test.ts › exclusão lógica com perguntas` | back |
| CA08.1 | Indisponível sai da listagem pública e continua em "Meus anúncios" | `api/tests/anuncios.test.ts › indisponível fora da listagem` | back |
| CA14.1 | "Meus anúncios" mostra só os do usuário, com resumo | `api/tests/anuncios.test.ts › lista só os meus` | back |
| CA30.1 | Lista só perguntas pendentes, com resumo do anúncio | `api/tests/perguntas.test.ts › pendentes dos meus anúncios` | back |
| CA30.2 | Resposta vazia é erro | `api/tests/perguntas.test.ts › resposta vazia é recusada` | back |
| CA30.3 | Só o dono do anúncio responde | `api/tests/perguntas.test.ts › exigirDono na resposta` | back |
| CA30.4 | Responder notifica quem perguntou e tira a pergunta dos pendentes | `api/tests/perguntas.test.ts › resposta gera notificação` | back |

### Descoberta

| Critério | O que garante | Teste | Parte |
|---|---|---|---|
| CA09.1 | Listagem só com anúncios disponíveis e não excluídos | `api/tests/descoberta.test.ts › só disponíveis` | back |
| CA09.2 | Estado "Carregando produtos..." enquanto a lista carrega | `web/e2e/achados.spec.ts › carregamento` | front |
| CA10.1 | Busca por termo no nome e na descrição, com acentos e plural | `api/tests/descoberta.test.ts › full-text em português` | back |
| CA10.2 | Busca sem resultado mostra o estado vazio | `web/e2e/achados.spec.ts › sem resultado` | front |
| CA11.1 | Filtros combinados com a busca | `api/tests/descoberta.test.ts › filtros combinados` | back |
| CA11.2 | Filtros só valem em "Aplicar filtros" e viram etiquetas removíveis | `web/e2e/achados.spec.ts › menu lateral de filtros` | front |
| CA31.1 | Cada opção de ordem devolve a sequência correta | `api/tests/descoberta.test.ts › ordenação por relevância, data e preço` | back |
| CA31.2 | "Mais perto de você" ordena pela distância e devolve `distancia_km` | `api/tests/descoberta.test.ts › ordenação por distância` | back |
| CA31.3 | Sem origem conhecida, "perto" responde 422 | `api/tests/descoberta.test.ts › perto sem CEP` | back |
| CA31.4 | Só a opção escolhida tem ✓ | `web/e2e/achados.spec.ts › marca da ordenação` | front |
| CA12.1 | Detalhe mostra as informações previstas, sem e-mail nem WhatsApp | `api/tests/descoberta.test.ts › detalhe sem dados privados` | back |
| CA16.1 | Favoritar e desfavoritar, com contador | `api/tests/favoritos.test.ts › adiciona e remove` | back |
| CA16.2 | Busca, filtros e ordenação nos favoritos | `api/tests/favoritos.test.ts › parâmetros aplicados aos favoritos` | back |
| CA17.1 | Imperdíveis: só favoritos com preço menor, com % de desconto | `api/tests/favoritos.test.ts › imperdíveis` | back |
| CA18.1 | Sugestões respeitam busca, filtros e ordenação | `api/tests/descoberta.test.ts › sugestões filtradas` | back |

### Frete, carrinho, pedido e pagamento

| Critério | O que garante | Teste | Parte |
|---|---|---|---|
| CA15.2 | Frete e prazo pela fórmula de `regras_frete` (mínimo, máximo e faixas) | `api/tests/frete.test.ts › cálculo pela distância` | back |
| CA15.3 | CEP com menos de 8 números é erro; prefixo desconhecido é 422 | `api/tests/frete.test.ts › CEP inválido` | back |
| CA15.4 | O CEP informado é reaproveitado no carrinho e na finalização | `web/e2e/compra.spec.ts › CEP compartilhado` | front |
| CA19.1 | Carrinho aceita só venda disponível, sem duplicar | `api/tests/carrinho.test.ts › regras de inclusão` | back |
| CA19.2 | Lixeira remove o item e atualiza os totais | `web/e2e/compra.spec.ts › remove pela lixeira` | front |
| CA20.1 | Retirada zera o frete; entrega soma o frete calculado | `api/tests/carrinho.test.ts › totais por forma de recebimento` | back |
| CA20.2 | Sem CEP, o frete dos itens com entrega volta como "a calcular" | `api/tests/carrinho.test.ts › frete nulo sem CEP` | back |
| CA21.1 | WhatsApp com menos de 10 dígitos é erro | `api/tests/pedidos.test.ts › whatsapp inválido` | back |
| CA21.2 | Item com entrega sem CEP impede o pedido | `api/tests/pedidos.test.ts › CEP obrigatório com entrega` | back |
| CA21.3 | Total recalculado no servidor, ignorando o valor do cliente | `api/tests/pedidos.test.ts › total do servidor` | back |
| CA22.1 | Pedido cria o pagamento simulado "aprovado" só com a forma escolhida | `api/tests/pedidos.test.ts › pagamento simulado` | back |
| CA22.2 | Sem forma de pagamento é erro | `api/tests/pedidos.test.ts › forma de pagamento obrigatória` | back |
| CA22.3 | Conclusão esvazia o carrinho e reserva os anúncios | `api/tests/pedidos.test.ts › carrinho vazio e anúncios reservados` | back |
| CA22.4 | Dois pedidos simultâneos do mesmo item: só um é criado | `api/tests/pedidos.test.ts › concorrência com FOR UPDATE` | back |
| CA23.1 | Doação com retirada: total zero, sem pagamento | `api/tests/pedidos.test.ts › doação com retirada` | back |
| CA23.2 | Doação com entrega: paga só o frete na simulação | `api/tests/pedidos.test.ts › doação com entrega` | back |
| CA24.1 | Status geral é a etapa menos avançada, ou "Concluído" | `api/tests/pedidos.test.ts › status geral calculado` | back |
| CA24.2 | Avançar etapa segue a ordem da forma de recebimento e grava a data | `api/tests/etapas.test.ts › sequência de etapas` | back |
| CA24.3 | "Enviado" exige código de rastreio | `api/tests/etapas.test.ts › rastreio obrigatório` | back |
| CA24.4 | Só o comprador vê o pedido (outro usuário recebe 404) | `api/tests/pedidos.test.ts › dono do pedido` | back |

### Conversa e notificações

| Critério | O que garante | Teste | Parte |
|---|---|---|---|
| CA32.1 | Pedido cria uma conversa por anunciante, com mensagem do sistema | `api/tests/conversas.test.ts › conversa criada no pedido` | back |
| CA32.2 | Só os participantes leem e escrevem | `api/tests/conversas.test.ts › exigirParticipante` | back |
| CA32.3 | Mensagem vazia é erro | `api/tests/conversas.test.ts › mensagem vazia` | back |
| CA32.4 | Papel "Você comprou" ou "Você vendeu" calculado por usuário | `api/tests/conversas.test.ts › papel da conversa` | back |
| CA32.5 | Não lidas calculadas pelo ponteiro `lida_ate` | `api/tests/conversas.test.ts › não lidas` | back |
| CA34.1 | Mensagem, resposta, pergunta e pedido geram a notificação certa | `api/tests/notificacoes.test.ts › tipos de notificação` | back |
| CA34.2 | Abrir o sininho marca todas como vistas e devolve os ids | `api/tests/notificacoes.test.ts › marcar vistas` | back |
| CA34.3 | Mensagens seguidas da mesma conversa viram uma notificação | `api/tests/notificacoes.test.ts › agrupa mensagens` | back |
| CA34.4 | Contador some ao abrir; clique leva ao destino | `web/e2e/sininho.spec.ts › abre e navega` | front |
| CA13.1 | Pergunta vazia é erro; pergunta válida gera notificação ao anunciante | `api/tests/perguntas.test.ts › enviar pergunta` | back |
| CA13.2 | Perguntas e respostas públicas, sem e-mail nem WhatsApp | `api/tests/perguntas.test.ts › listagem pública` | back |
| CA25.1 | Pedido notifica cada anunciante com WhatsApp e recado | `api/tests/notificacoes.test.ts › aviso de pedido` | back |

**Cobertura planejada:** 75 critérios, sendo 63 de back-end e 12 de tela.

## 8. Requisitos não funcionais com teste

- **Dinheiro em centavos:** preço, frete e total são inteiros; o arredondamento acontece só no cálculo do frete (`api/tests/frete.test.ts › arredonda para centavos`).
- **Pagamento sem dados financeiros:** o corpo de `POST /pedidos` com campos extras de cartão é recusado, e nada além de `forma` e `valor` é gravado (`api/tests/pedidos.test.ts › payload só com forma_pagamento`).
- **Privacidade:**
  - nenhuma rota pública devolve e-mail, WhatsApp, CEP ou coordenadas de outro usuário (`api/tests/privacidade.test.ts`);
  - o WhatsApp só sai nas rotas de pedido, para as partes.
- **Log sem dados sensíveis:** senha, e-mail, WhatsApp, CEP, recado e texto de mensagens nunca aparecem no log (`api/tests/log.test.ts`).
- **Desempenho:** listagem, busca e "Mais perto de você" com p95 < 500 ms para 10 mil anúncios (`api/bench/listagem.bench.ts`, rodado antes de cada entrega).
- **Atualização sem recarregar:** com a página aberta, uma mensagem nova aparece em até cerca de 10 segundos (`web/e2e/mensagens.spec.ts › consulta periódica`).
- **Acessibilidade:** botões só com ícone têm rótulo; erros são anunciados; os diálogos são identificados (`web/e2e/acessibilidade.spec.ts` com axe-core).

## 9. Fora do escopo

Resumo; a lista completa está no [`PRD.md`](PRD.md#10-funcionalidades-fora-do-escopo).

- Pagamento real, *sandbox* de gateway e simulação de pagamento recusado.
- Transportadoras, cotação real de frete e rastreamento automático.
- Chat antes do pedido, envio de arquivos, chamadas e notificações push ou por e-mail.
- GPS, mapas e rotas.
- Avaliações, denúncias e moderação (pendentes Q12 e Q35).
- Recuperação de senha (pendente Q31).
- Aplicativo nativo, IA, anúncios patrocinados, leilões e trocas.

## 10. Pendências que podem mudar esta especificação

| Questão | O que muda |
|---|---|
| Q04 | De onde vem a localização do anúncio (perfil ou CEP no formulário). |
| Q14 | Prazo da reserva e passagem automática para indisponível. |
| Q17 | Filtro por raio em "Achados". |
| Q27 | Critério de "Relevância" e de "Sugeridos pra você". |
| Q29 e Q30 | Quem avança as etapas e se haverá a tela "Pedidos recebidos". |
| Q31 | Fluxo de "Esqueci minha senha". |
| Q35 a Q37 | Moderação de perguntas e retenção de conversas e notificações. |
