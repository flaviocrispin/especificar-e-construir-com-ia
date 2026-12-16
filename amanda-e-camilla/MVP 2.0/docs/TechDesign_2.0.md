# Design Doc — Desapega Aí

| Campo      | Descrição                                   |
| ---------- | ------------------------------------------- |
| Situação   | Rascunho para revisão — versão 2.1          |
| Atualizado | 15/12/2026                                  |
| Referência | PRD v2.1 (no histórico do git, em `docs/PRD.md`) · [PRD_v1.0](../../MVP%201.0/docs/PRD_v1.0.md) (MVP 1.0) · [PRD 2.0](PRD_2.0.md) (incremento) · [Relatório de revisão](PRD-relatorio-revisao.md) |

---

## 1. Contexto e escopo

O PRD define *o que* o Desapega Aí entrega: uma aplicação web de venda e doação de itens usados. Ela tem carrinho, escolha entre entrega e retirada, frete calculado pela distância, **pagamento simulado**, acompanhamento do pedido, perguntas públicas, conversa depois do pedido e notificações dentro da plataforma.

Este documento define *como* construir essa versão: arquitetura, modelo de dados, fluxos técnicos e decisões que ficam fora do produto, como hospedagem de imagens, busca, cálculo de distância, autenticação e atualização de mensagens e notificações.

O escopo são as histórias US01 a US34 do PRD v2.1. Itens fora do escopo no PRD não são retomados aqui: pagamento real, transportadoras, chat antes do pedido, push, IA e GPS.

Quando uma decisão técnica depende de uma questão em aberto do PRD, o texto indica a questão (por exemplo, "pendente Q14"). Nesses casos, o desenho proposto não exige retrabalho estrutural quando a questão for respondida.

## 2. Objetivos

- Arquitetura simples, que um time pequeno e em formação consiga manter e implantar.
- Regras de negócio garantidas no servidor e no banco, não só na interface:
  - propriedade do anúncio;
  - modalidade × preço;
  - cálculo do frete e do total do pedido;
  - disponibilidade;
  - acesso às conversas.
- **Pagamento 100% simulado:** nenhuma chamada a banco, gateway ou adquirente, e nenhum dado financeiro real coletado ou armazenado (PRD RN22 e RNF02).
- Listagem, busca e ordenação (inclusive por distância) com resposta abaixo de 500 ms (p95) para até cerca de 10 mil anúncios ativos.
- Mensagens e notificações novas visíveis em até cerca de 10 segundos com a página aberta (PRD RNF09), sem infraestrutura de tempo real.
- Custo de infraestrutura próximo de zero na fase inicial (camadas gratuitas).
- Manter abertas, sem retrabalho estrutural, as questões Q04 (localização do anunciante), Q14 (reserva), Q17 (filtro por raio), Q27 (relevância e sugestões), Q29 e Q30 (quem avança as etapas) e Q35 a Q37 (moderação e retenção).

## 3. Não objetivos

- Integração com meios de pagamento reais, inclusive em modo *sandbox* (ver alternativa E).
- Integração com transportadoras, cotação real de frete e rastreamento automático de entregas.
- Chat em tempo real com WebSocket, indicador real de "digitando", envio de arquivos e notificações push (ver alternativa F).
- Localização pelo GPS do aparelho, mapas e rotas.
- Escalar para milhões de anúncios ou para tráfego nacional de pico.
- Arquitetura de microsserviços ou filas dedicadas.
- Painel administrativo e moderação (dependem de Q10 a Q12 e Q35).
- Internacionalização e múltiplas moedas.
- Alta disponibilidade multirregião.

## 4. Design

### 4.1 Visão geral

```
[Navegador] ──HTTPS──> [Front-end SPA (React + Vite)]
                              │ fetch JSON (+ consulta periódica de contadores)
                              ▼
                       [API REST (Node.js + Express)] ──> [PostgreSQL + earthdistance]
                              │
                              ├──> [Armazenamento de objetos (fotos)]
                              └──> [Provedor de e-mail transacional]
```

- **Front-end:** SPA estática servida por CDN.
  - **Rotas públicas:** página inicial com a vitrine "Achados da semana", login e cadastro. A abertura de detalhes e a busca para visitantes estão pendentes (Q33).
  - **Rotas protegidas:**
    - Achados, detalhe, Favoritos;
    - Carrinho, finalização e pagamento;
    - Meus pedidos e detalhe do pedido;
    - Mensagens;
    - Meus anúncios (com perguntas pendentes), formulário de anúncio e Perfil.
  - **Menu do topo:** o sininho, o contador de mensagens e o contador do carrinho consultam a API a cada 10 segundos enquanto a aba está visível. Com a aba em segundo plano, a consulta para.
- **API:** monólito Express organizado em módulos. Cada módulo tem rotas, validação (Zod) e acesso a dados:
  - `auth`: cadastro, login e saída da conta;
  - `perfil`: dados, senha e exclusão de conta;
  - `anuncios`;
  - `fotos`;
  - `descoberta`: listagem, busca, ordenação, Imperdíveis e sugestões;
  - `localizacao`: conversão de CEP em coordenadas aproximadas e cálculo de distância;
  - `frete`: cálculo de frete e prazo;
  - `favoritos`;
  - `carrinho`;
  - `pedidos`: pedidos, pagamento simulado e etapas dos itens;
  - `perguntas`;
  - `conversas`;
  - `notificacoes`.
- **Banco:** PostgreSQL, que concentra as regras de integridade. A extensão `earthdistance` (com `cube`) calcula distâncias e permite índice para ordenar por proximidade.
- **Fotos:** bucket compatível com S3 (por exemplo, Cloudflare R2 ou Supabase Storage). O banco guarda só a chave do objeto. Vale para as fotos de anúncio e de perfil.
- **E-mail:** provedor transacional na camada gratuita (por exemplo, Resend ou Brevo), usado **só** na confirmação de cadastro e, se Q31 for aprovada, na recuperação de senha. Os avisos de pedido, pergunta, resposta e mensagem ficam dentro da plataforma (Q03 resolvida no PRD v2.1).

### 4.2 Modelo de dados

```
usuarios(id, nome, email UNIQUE, senha_hash, whatsapp NULL,
         bairro_cidade NULL, cep NULL, lat NULL, lng NULL,
         sobre VARCHAR(160) NULL, foto_chave NULL,
         criado_em, excluido_em NULL)

anuncios(id, usuario_id FK, nome, descricao, categoria_id FK, condicao_id FK,
         modalidade ENUM('venda','doacao'), preco_centavos NULL,
         status ENUM('disponivel','reservado','indisponivel'),
         local_texto, lat, lng,                       -- cópia da localização do anunciante
         excluido_em NULL, busca TSVECTOR, criado_em, atualizado_em)
fotos(id, anuncio_id FK, chave_storage, ordem)              -- 1 a 5 por anúncio
historico_precos(id, anuncio_id FK, preco_centavos, alterado_em)

cep_centroides(prefixo CHAR(5) PK, lat, lng, uf)            -- carregada por seed
regras_frete(id, base_centavos, por_km_centavos, minimo_centavos,
             maximo_centavos, prazo_base_dias, dias_por_faixa,
             km_por_faixa, vigente_desde)                  -- uma regra vigente

favoritos(usuario_id FK, anuncio_id FK, criado_em)          -- PK (usuario_id, anuncio_id)
carrinho(usuario_id PK FK, cep_entrega NULL)
carrinho_itens(usuario_id FK, anuncio_id FK,
               forma_recebimento ENUM('entrega','retirada'),
               criado_em)                                   -- PK (usuario_id, anuncio_id)

pedidos(id, comprador_id FK, tipo ENUM('compra','doacao'),
        whatsapp_contato, cep NULL, recado NULL,
        total_centavos, criado_em)
pedido_itens(id, pedido_id FK, anuncio_id FK, anunciante_id FK,
             nome_snapshot, preco_centavos, frete_centavos,
             distancia_km NULL, prazo_min_dias NULL, prazo_max_dias NULL,
             forma_recebimento ENUM('entrega','retirada'),
             etapa_id FK, codigo_rastreio NULL)
pedido_item_eventos(id, pedido_item_id FK, etapa_id FK, autor_id NULL, ocorrido_em)
pagamentos_simulados(id, pedido_id FK UNIQUE,
                     forma ENUM('pix','cartao_credito','cartao_debito','boleto'),
                     valor_centavos, resultado ENUM('aprovado'), criado_em)

perguntas(id, anuncio_id FK, autor_id FK, texto, criado_em,
          resposta NULL, respondida_em NULL, excluida_em NULL)

conversas(id, pedido_id FK, comprador_id FK, anunciante_id FK, criada_em)
                                                            -- UNIQUE (pedido_id, anunciante_id)
mensagens(id, conversa_id FK, autor_id NULL, texto, criada_em)  -- autor NULL = mensagem do sistema
conversa_leituras(conversa_id FK, usuario_id FK, lida_ate)  -- PK (conversa_id, usuario_id)

notificacoes(id, usuario_id FK,
             tipo ENUM('mensagem','resposta','pergunta','pedido'),
             titulo, trecho, destino_tipo, destino_id,
             criada_em, vista_em NULL)

-- tabelas de domínio (carregadas por seed)
categorias(id, nome) · condicoes(id, nome)
etapas(id, codigo, rotulo, forma ENUM('entrega','retirada','ambas'), ordem)
```

Decisões relevantes:

- **Modalidade × preço no banco:** `CHECK ((modalidade='venda' AND preco_centavos > 0) OR (modalidade='doacao' AND preco_centavos IS NULL))`. Preço e frete em centavos (inteiros) evitam erros de ponto flutuante.
- **Frete fora do anúncio:** a coluna `frete_centavos` saiu de `anuncios` (PRD RN10, Q25). O frete é calculado no momento da consulta e **gravado só no pedido** (`pedido_itens.frete_centavos`), junto com distância e prazo, para que mudanças na regra não alterem pedidos já feitos.
- **Localização aproximada:**
  - O CEP é convertido em coordenadas pelo centroide do **prefixo de 5 dígitos** (`cep_centroides`, carregada de uma base pública). Não há chamada externa por consulta.
  - O anúncio copia `lat`, `lng` e `local_texto` do anunciante ao ser publicado, para a ordenação por distância usar um índice da própria tabela. A origem dessa localização (perfil ou CEP do anunciante) depende de Q04. Até lá, ela vem do CEP do perfil.
  - Índice: `CREATE INDEX ON anuncios USING gist (ll_to_earth(lat, lng)) WHERE status='disponivel' AND excluido_em IS NULL`.
- **Regra de frete configurável:** `regras_frete` guarda base, valor por km, mínimo, máximo e prazo. O cálculo fica isolado no módulo `frete` e pode ser trocado sem migração (ver alternativa G).
- **Categoria, condição e etapas como tabelas de domínio,** não ENUM. Novas etapas ou um "cancelado" (Q29) entram por seed, sem migração de schema.
- **Etapas por item:**
  - `pedido_itens.etapa_id` guarda a etapa atual e `pedido_item_eventos` guarda o histórico com data, que alimenta a linha do tempo (US24).
  - O status geral do pedido **não é gravado**: é calculado como a etapa menos avançada entre os itens, ou "Concluído" (PRD RN27). Isso evita inconsistência entre pedido e itens.
- **Status do anúncio `reservado`:** representa a reserva informada no protótipo. A duração, a liberação e a passagem para `indisponivel` dependem de Q14. Enquanto Q14 não for respondida, a reserva só pode ser desfeita manualmente pelo anunciante ("Marcar como disponível").
- **Histórico de preços:** cada alteração de `preco_centavos` gera uma linha em `historico_precos`. É a fonte do preço anterior riscado e da seção Imperdíveis (US17).
- **Fotografia do pedido (*snapshot*):** `pedido_itens` copia nome, preço, frete, distância e prazo no momento do pedido. Edições ou exclusões posteriores do anúncio não alteram pedidos já feitos.
- **Pagamento simulado:** a tabela guarda **somente** a forma escolhida, o valor e o resultado. Ela vale também para a doação com entrega, em que o valor é só o frete (PRD RN14). Nenhum outro dado de pagamento existe no sistema (ver 4.3 e 6).
- **Perguntas com resposta na mesma linha:** cada pergunta tem no máximo uma resposta, do anunciante (PRD RN30). "Pendente" é `resposta IS NULL`. `excluida_em` prepara a moderação de Q35.
- **Uma conversa por anunciante em cada pedido** (`UNIQUE (pedido_id, anunciante_id)`, PRD RN32). O papel de quem consulta ("Você comprou" ou "Você vendeu") **não é gravado**: é calculado comparando o usuário com `comprador_id` e `anunciante_id`.
- **Não lidas por ponteiro:** `conversa_leituras.lida_ate` evita gravar uma linha por mensagem lida.
- **Notificações:** "novas" são as que têm `vista_em IS NULL`. Abrir o sininho marca todas como vistas (PRD US34). O destaque das que acabaram de ser vistas é responsabilidade do front, que recebe os ids marcados.
- **WhatsApp:** a coluna `mostrar_whatsapp` saiu de `usuarios` (PRD RN31 e RN38). O WhatsApp só é devolvido nas rotas de pedido, para as partes do pedido.
- **Exclusão lógica** (`excluido_em`) para anúncios, usuários e perguntas. O registro some das consultas públicas, mas continua disponível para histórico de pedidos e eventual denúncia (Q12).

### 4.3 Fluxos principais

- **Autenticação:**
  - Sessão no servidor com cookie `HttpOnly`, `Secure` e `SameSite=Lax`. A opção "Sair" invalida a sessão no servidor.
  - O middleware `exigirDono` carrega o anúncio e compara `usuario_id` com o usuário da sessão antes de editar, excluir, mudar o status ou responder uma pergunta. Se o anúncio não pertencer ao usuário, a API responde `404`, para não revelar que ele existe.
  - O middleware `exigirParticipante` faz o mesmo para conversas (comprador ou anunciante) e para itens de pedido.
  - A recuperação de senha não está desenhada, porque depende de Q31.
- **Upload de fotos:**
  - O cliente pede uma URL pré-assinada (`POST /anuncios/:id/fotos/upload-url`), envia a foto direto ao bucket e confirma.
  - Na confirmação, a API valida tipo, tamanho e o limite de 5 fotos, remove metadados EXIF e gera miniatura. O arquivo nunca passa pelo processo Express.
  - A foto de perfil segue o mesmo fluxo (JPG ou PNG, até 5 MB).
- **Publicação com erro:** o formulário guarda o rascunho no estado do front. Se `POST /anuncios` falhar (5xx ou rede), a tela mostra o erro com "Tentar novamente" e reenvia o mesmo corpo. A rota aceita o cabeçalho `Idempotency-Key`, para que a nova tentativa não crie um anúncio duplicado (PRD US03).
- **Busca, filtros e ordenação:**
  - Rota: `GET /anuncios?q=&categoria=&condicao=&modalidade=&ordem=&cursor=`. O valor de `ordem` pode ser `relevancia`, `perto`, `recentes`, `menor_preco` ou `maior_preco` (PRD RN41).
  - Considera apenas anúncios com `status='disponivel'` e `excluido_em IS NULL`.
  - A busca textual usa o *full-text search* do Postgres (`to_tsvector('portuguese', nome || ' ' || descricao)`) com índice GIN. Os filtros viram cláusulas `WHERE` combináveis.
  - **Relevância:** com termo de busca, usa `ts_rank`. Sem termo, usa a ordem de "Mais recentes" até Q27 definir o critério.
  - **Mais perto de você:** a origem é o CEP informado na sessão ou o CEP do perfil. A API ordena por `earth_distance(ll_to_earth(origem), ll_to_earth(lat, lng))` e devolve `distancia_km` arredondada (uma casa abaixo de 10 km). Sem origem conhecida, a API responde `422` e o front pede o CEP. Um filtro por raio (Q17) seria só mais uma cláusula `earth_box`.
  - **Paginação:** por cursor, com a chave da ordenação escolhida + `id`.
  - **Favoritos:** `GET /favoritos` aceita os mesmos parâmetros, aplicados só aos favoritos do usuário (PRD US16).
- **Frete e prazo:**
  - `GET /frete?anuncio=:id&cep=:cep` valida o CEP (8 números), converte o CEP em coordenadas e calcula a distância até o anúncio.
  - Com `regras_frete`, o cálculo é: `frete = limitar(base + por_km × km, mínimo, máximo)` e `prazo = prazo_base + ceil(km / km_por_faixa) × dias_por_faixa` (intervalo mínimo–máximo).
  - CEP com prefixo desconhecido devolve `422` com a mensagem "Não encontramos esse CEP.".
  - O CEP informado é guardado em `carrinho.cep_entrega` e reaproveitado no carrinho e na finalização (PRD RN18).
- **Imperdíveis:** `GET /favoritos/imperdiveis` cruza os favoritos do usuário com o último registro de `historico_precos` e retorna os anúncios cujo preço atual é menor que o anterior, com o percentual de desconto calculado no servidor.
- **Sugestões:** `GET /sugestoes` passa pela mesma busca, filtros e ordenação. O critério ("com base no que você viu e comprou") depende de Q27. Até lá, a rota pode usar as categorias dos pedidos e dos favoritos do usuário.
- **Perguntas públicas:**
  - `POST /anuncios/:id/perguntas` grava a pergunta e cria uma notificação `pergunta` para o anunciante na mesma transação. Exige login e tem limite de requisições por usuário.
  - `GET /anuncios/:id/perguntas` lista perguntas e respostas do anúncio, com o nome de quem perguntou e do anunciante. Nunca devolve e-mail nem WhatsApp.
  - `GET /meus-anuncios/perguntas?pendentes=true` lista as perguntas sem resposta dos anúncios do usuário, com o resumo do anúncio (PRD US30).
  - `POST /perguntas/:id/resposta` (com `exigirDono` no anúncio) grava a resposta, recusa texto vazio e cria uma notificação `resposta` para quem perguntou.
  - Excluir um anúncio esconde as perguntas dele, pela própria exclusão lógica do anúncio.
- **Carrinho:**
  - `POST /carrinho/itens` aceita apenas anúncios de venda e disponíveis, sem duplicar (US19).
  - `PATCH /carrinho/itens/:anuncioId` altera a `forma_recebimento`, e `DELETE` remove o item (ícone de lixeira).
  - `PUT /carrinho/cep` grava o CEP de entrega.
  - `GET /carrinho` devolve itens, fretes, prazos, subtotais e total **calculados no servidor**. Com retirada, o frete é zero. Sem CEP, o frete dos itens com entrega volta como `null` ("a calcular").
- **Finalização e pagamento simulado:**
  - `POST /pedidos` recebe `{ whatsapp, cep?, recado?, forma_pagamento }`. Em uma única transação, a API:
    1. bloqueia os anúncios do carrinho (`SELECT … FOR UPDATE`) e confirma que continuam disponíveis;
    2. recalcula fretes, prazos e total no servidor, sem confiar em valores enviados pelo cliente;
    3. valida o WhatsApp (pelo menos 10 dígitos) e exige CEP válido se houver algum item com entrega;
    4. cria `pedidos`, `pedido_itens` (etapa inicial "Pagamento aprovado"), o primeiro `pedido_item_eventos` e `pagamentos_simulados` com `resultado='aprovado'`;
    5. cria uma conversa por anunciante, com a mensagem do sistema que abre a conversa (PRD US32), e uma notificação `pedido` para cada anunciante;
    6. muda os anúncios para `reservado` e esvazia o carrinho.
  - Criar pedido e pagamento juntos evita um status intermediário ("aguardando pagamento") que o PRD não definiu. A simulação de pagamento recusado depende de Q28.
- **Pedido de doação:** `POST /pedidos` com `tipo='doacao'` e um único anúncio, sem passar pelo carrinho (RN19):
  - com retirada, o total é zero, não há pagamento simulado e a etapa inicial é "Pedido de doação enviado";
  - com entrega, o total é só o frete calculado, que passa pelo pagamento simulado, e a etapa inicial é "Pagamento aprovado" (PRD RN14);
  - a conversa e a notificação são criadas como na compra.
- **Meus pedidos e etapas:**
  - `GET /pedidos` lista os pedidos do comprador com status geral calculado.
  - `GET /pedidos/:id` devolve os itens (*snapshot*), a linha do tempo de cada item (`pedido_item_eventos`), o CEP, o código de rastreio e o id da conversa de cada anunciante.
  - `POST /pedidos/:id/itens/:itemId/etapa` avança o item para a próxima etapa da sua forma de recebimento. A rota é proposta para o anunciante (Q29 e Q30). Para ir a "Enviado", exige `codigo_rastreio`. Cada avanço grava um evento, adiciona uma mensagem do sistema na conversa e notifica o comprador.
  - O botão "Simular próxima etapa" do protótipo não existe no produto.
- **Conversas:**
  - `GET /conversas` lista as conversas do usuário com outra parte, pedido, última mensagem, não lidas e o papel calculado (`compra` ou `venda`), na ordem da mensagem mais recente.
  - `GET /conversas/:id/mensagens?depois=:id` devolve as mensagens novas, para a consulta periódica.
  - `POST /conversas/:id/mensagens` recusa texto vazio, grava a mensagem e cria uma notificação `mensagem` para a outra parte. Se a outra parte já tiver uma notificação de mensagem não vista daquela conversa, a API atualiza essa notificação em vez de criar outra.
  - `POST /conversas/:id/lida` avança `lida_ate`.
  - O "está digitando…" do protótipo é só ilustrativo e não entra no produto (ver alternativa F).
- **Notificações:**
  - `GET /notificacoes/contagem` devolve as novas e as não lidas de Mensagens, para a consulta periódica do menu.
  - `GET /notificacoes?cursor=` lista as notificações, da mais recente para a mais antiga, com `destino_tipo` e `destino_id`. O front monta o link:
    - conversa → Mensagens;
    - anúncio → página do produto;
    - perguntas → "Meus anúncios", na área de perguntas.
  - `POST /notificacoes/vistas` marca como vistas todas as novas e devolve os ids marcados, que o front destaca enquanto o sininho está aberto.
  - O tempo de retenção depende de Q37. A proposta é apagar notificações vistas com mais de 90 dias, por uma tarefa diária.
- **Exclusão de conta:** em uma transação, a API marca `usuarios.excluido_em`, exclui logicamente os anúncios do usuário, **apaga** os favoritos, o carrinho e as notificações (RN40) e encerra as sessões. Pedidos e conversas já existentes continuam disponíveis para a outra parte, com o nome do usuário substituído por "Conta excluída".

## 5. Alternativas consideradas

### A. Backend-as-a-Service (Supabase ou Firebase) no lugar da API própria

- **Prós:** autenticação, banco, storage e até *realtime* prontos; muito menos código; entrega mais rápida.
- **Contras:** as regras de propriedade, o cálculo do frete e do total e o acesso às conversas ficariam em *Row Level Security* ou *Security Rules*, que são mais difíceis de testar e depurar para o time. Há dependência de fornecedor e menos oportunidade de exercitar a construção de uma API, um objetivo didático do projeto.
- **Decisão:** rejeitada para a API. O storage do Supabase continua válido como bucket de fotos.

### B. Monólito com renderização no servidor (Express + EJS, ou Next.js)

- **Prós:** melhor SEO para páginas de anúncio, um único deploy, sem CORS.
- **Contras:** mistura apresentação e regra de negócio no mesmo código. Uma interface rica (formulário com várias fotos, filtros sem recarregar a página, carrinho, mensagens) fica mais trabalhosa e é mais difícil dividir o trabalho entre front e back.
- **Decisão:** rejeitada no MVP. Se SEO virar prioridade, migrar o front para Next.js reaproveitando a mesma API.

### C. Busca com `ILIKE '%termo%'` ou com motor dedicado (Meilisearch/Elasticsearch)

- **`ILIKE` — prós:** trivial de implementar. **Contras:** não usa índice, ignora acentos e plurais e degrada com o volume.
- **Motor dedicado — prós:** relevância, tolerância a erros de digitação e busca geográfica pronta. **Contras:** mais um serviço para operar e sincronizar.
- **Decisão:** *full-text search* do Postgres com `earthdistance`, o meio-termo. Revisitar se a qualidade da busca virar reclamação recorrente.

### D. JWT em `localStorage` no lugar de sessão com cookie

- **Prós:** API sem estado, simples de consumir de outros clientes.
- **Contras:** token exposto a XSS e revogação difícil (saída da conta ou troca de senha).
- **Decisão:** rejeitada. Um único cliente web não precisa do benefício da API sem estado.

### E. Pagamento: simulação interna × *sandbox* de gateway (por exemplo, Mercado Pago ou Stripe em modo de teste)

- **Sandbox — prós:** experiência mais próxima da real; aprendizado de integração.
- **Sandbox — contras:** contradiz o PRD, que proíbe integração com gateways mesmo para simulação (FS01, RNF02). Exige conta no fornecedor, chaves e *webhooks*, e cria o risco de um dia apontar para o ambiente de produção.
- **Decisão:** simulação interna. A API registra a forma escolhida e devolve "Pagamento aprovado", sem nenhuma chamada externa.

### F. Mensagens e notificações: consulta periódica × WebSocket ou Server-Sent Events *(nova)*

- **WebSocket ou SSE — prós:** entrega imediata e indicador real de "digitando".
- **WebSocket ou SSE — contras:** conexões abertas por usuário, mais um ponto de falha no deploy e reconexão a tratar. Hospedagens gratuitas costumam encerrar conexões longas. O PRD não exige tempo real (RNF09).
- **Consulta periódica — prós:** usa as mesmas rotas REST, é fácil de testar e funciona em qualquer hospedagem.
- **Consulta periódica — contras:** atraso de até cerca de 10 segundos e requisições mesmo sem novidade, mitigadas por uma rota de contagem leve e pela pausa com a aba em segundo plano.
- **Decisão:** consulta periódica a cada 10 segundos. Revisitar se o volume de mensagens crescer ou se o produto passar a exigir "digitando".

### G. Cálculo de frete: tabela por região × distância por coordenadas × API dos Correios *(nova)*

- **Tabela por região** (como no protótipo, pelo primeiro dígito do CEP) — **prós:** trivial. **Contras:** grosseira; dois bairros vizinhos em estados diferentes pagariam muito diferente, e não serve para ordenar por distância.
- **API dos Correios ou de cotação de frete** — **prós:** valores reais. **Contras:** contrato e credenciais, latência e indisponibilidade de terceiros, e contradiz FS02.
- **Coordenadas aproximadas pelo prefixo do CEP + fórmula configurável** — **prós:** sem dependência externa em tempo de consulta. A mesma base atende frete, prazo e "Mais perto de você", e a fórmula muda por configuração. **Contras:** precisão de bairro, não de endereço, e a base de prefixos precisa ser atualizada de tempos em tempos.
- **Decisão:** coordenadas aproximadas pelo prefixo do CEP + fórmula configurável. O valor é sempre apresentado como estimativa.

## 6. Preocupações transversais

### Segurança

- Senhas com `argon2id` (ou `bcrypt` com custo ≥ 12). Limite de tentativas no login e no cadastro por IP e por e-mail. A troca de senha exige a senha atual e encerra as outras sessões.
- Autorização sempre no servidor (`exigirDono`, `exigirParticipante` e o dono do pedido para `GET /pedidos`), com teste automatizado para cada rota de escrita e para cada rota de conversa.
- **Valores calculados no servidor:** frete, prazo, total e descontos nunca são aceitos do cliente.
- **Concorrência:** a criação de pedidos bloqueia os anúncios (`FOR UPDATE`), para que o mesmo item não seja reservado por dois compradores ao mesmo tempo.
- **Pagamento simulado:**
  - nenhum campo de cartão, Pix ou boleto existe nas telas, só as dicas de simulação;
  - o *payload* enviado à API contém só `forma_pagamento`;
  - nenhuma biblioteca ou SDK de pagamento entra no projeto.
- Upload: lista de tipos permitidos (JPEG/PNG/WebP para anúncios, JPG/PNG para perfil) verificados pelo conteúdo do arquivo, tamanho máximo, URL pré-assinada com expiração curta e bucket sem listagem pública.
- **Limite de requisições:** perguntas, respostas, mensagens e cálculo de frete têm limite por usuário, para evitar spam e varredura de CEPs. As rotas de contagem têm um limite próprio, compatível com a consulta periódica.
- **Conteúdo gerado por usuários:** perguntas, respostas e mensagens são texto puro, com tamanho máximo (por exemplo, 500 caracteres) e exibidas sempre escapadas.
- Saída escapada por padrão (React) e cabeçalhos via `helmet` (CSP, HSTS). Consultas parametrizadas, sem SQL montado por concatenação.
- Segredos (banco, bucket, provedor de e-mail) em variáveis de ambiente, nunca versionados.

### Privacidade (LGPD)

- **Coleta mínima, por finalidade:**
  - cadastro: nome, e-mail e senha;
  - perfil: WhatsApp, bairro e cidade, CEP (para distância e frete), "Sobre você" e foto;
  - pedido: WhatsApp de contato, CEP (só quando há entrega) e recado opcional.
- **Localização:** a API nunca devolve o CEP nem as coordenadas de outro usuário. Só devolve o `local_texto` (bairro/cidade) e a distância arredondada.
- O WhatsApp só sai nas rotas de pedido, para as partes do pedido (RN38).
- Perguntas são públicas por definição (RN29), e o formulário avisa isso. Mensagens são visíveis só para os participantes da conversa.
- Remoção de EXIF das fotos, que pode conter a localização GPS da casa do anunciante.
- **Exclusão de conta (Q19, resolvida):**
  - exclusão lógica do usuário e dos anúncios;
  - exclusão definitiva dos favoritos, do carrinho e das notificações;
  - remoção definitiva das fotos depois de N dias (N a definir pela equipe).
- A retenção das conversas depende de Q36.
- Termos de uso e política de privacidade com aceite registrado no cadastro.

### Observabilidade

- Logs estruturados em JSON (`pino`) com `request_id`, rota, status e latência. **Nunca** registrar senha, token, e-mail, WhatsApp, CEP, coordenadas, recado, texto de perguntas e mensagens ou qualquer campo da simulação de pagamento.
- Endpoint `GET /health` que verifica a conexão com o banco, para o monitor de disponibilidade.
- Captura de erros no front e na API (por exemplo, Sentry na camada gratuita).
- Métricas mínimas:
  - latência p95 da listagem, da busca e da ordenação por distância;
  - taxa de erro 5xx e de falhas na publicação de anúncios;
  - falhas de login;
  - uploads rejeitados;
  - pedidos criados por tipo;
  - conflitos de reserva (anúncio deixou de estar disponível durante o pedido);
  - CEPs não encontrados no cálculo de frete;
  - perguntas sem resposta e tempo médio até a resposta;
  - volume da consulta periódica (requisições por minuto nas rotas de contagem).

  Essas métricas servem para validar o objetivo de desempenho, detectar abuso e acompanhar o fluxo de pedidos e de perguntas.

## 7. Dependências de questões em aberto do PRD

| **Questão** | **Impacto técnico**                                                                      |
| ----------- | ---------------------------------------------------------------------------------------- |
| Q04         | Origem de `anuncios.lat/lng` (perfil do anunciante ou CEP pedido no anúncio).            |
| Q14         | Transições de `reservado` (prazo, liberação automática, passagem para `indisponivel` após "Entregue" ou "Retirado"). |
| Q17         | Filtro por raio em `GET /anuncios` (`earth_box`).                                         |
| Q27         | Critério de "Relevância" sem termo de busca e de `GET /sugestoes`.                       |
| Q28         | Simulação de pagamento recusado (novo valor em `resultado`).                              |
| Q29         | Etapas adicionais (por exemplo, cancelado) em `etapas` e quem pode avançá-las.            |
| Q30         | Tela "Pedidos recebidos" do anunciante, que usaria a rota de etapas.                      |
| Q31         | Fluxo de recuperação de senha (token por e-mail).                                         |
| Q32         | Se o WhatsApp continua obrigatório no pedido, já que existe o chat.                       |
| Q33         | Quais rotas de leitura ficam públicas.                                                    |
| Q35         | Moderação de perguntas (`perguntas.excluida_em` e permissões).                            |
| Q36         | Retenção das conversas e mensagens.                                                       |
| Q37         | Retenção das notificações e "marcar como lida" individual.                                |

## 8. Histórico

- **v1.0:** escopo US01 a US14; contato apenas por canal externo; sem pedidos nem pagamento.
- **v2.0 (14/12/2026):** alinhado ao PRD v2.0.
  - Novos módulos: perfil, favoritos, carrinho, pedidos com pagamento simulado, perguntas, avisos e sugestões.
  - Novas tabelas: favoritos, carrinho, pedidos, pagamentos simulados, perguntas, histórico de preços e status do pedido.
  - Status `reservado` no anúncio e alternativa E (pagamento).
- **v2.1 (15/12/2026):** alinhado ao PRD v2.1 e ao protótipo atualizado.
  - **Frete:** cálculo pela distância. Saem `anuncios.frete_centavos` e `usuarios.mostrar_whatsapp`. Entram os módulos `localizacao` e `frete`, as tabelas `cep_centroides` e `regras_frete`, o CEP do carrinho e a alternativa G.
  - **Descoberta:** ordenação por relevância, distância, data e preço, com índice geográfico (`earthdistance`), também nos favoritos.
  - **Perguntas:** passam a ser públicas, com resposta do anunciante e lista de pendentes.
  - **Conversas:** uma por anunciante em cada pedido, com papel "Você comprou" ou "Você vendeu" calculado, leitura por ponteiro e consulta periódica (alternativa F).
  - **Notificações:** o módulo `notificacoes` substitui `avisos`. O sininho mostra mensagem, resposta, pergunta e pedido, e o e-mail fica só na confirmação de cadastro.
  - **Pedidos:** etapas por item (`etapas`, `pedido_item_eventos`) com código de rastreio, e status geral calculado, sem `status_pedido`.
  - **Doação com entrega:** passa pelo pagamento simulado do frete.
  - **Publicação:** idempotente, para o "Tentar novamente".
  - **Questões:** dependências atualizadas (Q03, Q20, Q25 e Q26 resolvidas no PRD; Q35 a Q37 novas).
