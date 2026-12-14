# Design Doc — Desapega Aí

| Campo      | Descrição                                   |
| ---------- | ------------------------------------------- |
| Situação   | Rascunho para revisão — versão 2.0          |
| Atualizado | 14/12/2026                                  |
| Referência | [PRD v2.0](PRD.md) · [Relatório de revisão](PRD-relatorio-revisao.md) |

---

## 1. Contexto e escopo

O PRD define *o que* o Desapega Aí entrega: uma aplicação web de venda e doação de itens usados, com carrinho, escolha entre entrega e retirada e **pagamento simulado**. Este documento define *como* construir essa versão: arquitetura, modelo de dados, fluxos técnicos e decisões que ficam fora do produto, como hospedagem de imagens, busca, autenticação e envio de avisos.

O escopo são as histórias US01 a US29 do PRD v2.0, incluindo os itens marcados como "⚠ Ajustar protótipo", que já são escopo aprovado. Itens fora do escopo no PRD (pagamento real, transportadoras, chat em tempo real, push, IA) não são retomados aqui.

Quando uma decisão técnica depende de uma questão em aberto do PRD, o texto indica a questão (por exemplo, "pendente Q26") e propõe um desenho que não exija retrabalho estrutural quando ela for respondida.

## 2. Objetivos

- Arquitetura simples, que um time pequeno e em formação consiga manter e implantar.
- Regras de negócio garantidas no servidor e no banco, não só na interface: propriedade do anúncio, modalidade × preço, cálculo do total do pedido e disponibilidade.
- **Pagamento 100% simulado:** nenhuma chamada a banco, gateway ou adquirente, e nenhum dado financeiro real coletado ou armazenado (PRD RN21 e RNF02).
- Listagem e busca com resposta abaixo de 500 ms (p95) para até cerca de 10 mil anúncios ativos.
- Custo de infraestrutura próximo de zero na fase inicial (camadas gratuitas).
- Manter abertas, sem retrabalho estrutural, as questões Q03 (canal de aviso), Q14 (reserva), Q25 e Q26 (frete), Q27 (critério de sugestões) e Q29 (status do pedido).

## 3. Não objetivos

- Integração com meios de pagamento reais, inclusive em modo *sandbox* (ver alternativa E).
- Integração com transportadoras, cálculo automático de frete de venda e rastreamento de entregas.
- Chat em tempo real (WebSocket) e notificações push.
- Escalar para milhões de anúncios ou para tráfego nacional de pico.
- Arquitetura de microsserviços ou filas dedicadas.
- Painel administrativo e moderação (dependem de Q10 a Q12).
- Internacionalização e múltiplas moedas.
- Alta disponibilidade multirregião.

## 4. Design

### 4.1 Visão geral

```
[Navegador] ──HTTPS──> [Front-end SPA (React + Vite)]
                              │ fetch JSON
                              ▼
                       [API REST (Node.js + Express)] ──> [PostgreSQL]
                              │
                              ├──> [Armazenamento de objetos (fotos)]
                              └──> [Provedor de e-mail transacional]
```

- **Front-end:** SPA estática servida por CDN.
  - **Rotas públicas:** página inicial com a vitrine "Achados da semana", login e cadastro. A abertura de detalhes e a busca para visitantes estão pendentes (Q33).
  - **Rotas protegidas:** Achados, detalhe, Favoritos, Carrinho, finalização e pagamento, Meus pedidos, Meus anúncios, formulário de anúncio e Perfil.
- **API:** monólito Express organizado em módulos. Cada módulo tem rotas, validação (Zod) e acesso a dados:
  - `auth`: cadastro, login e saída da conta;
  - `perfil`: dados, senha e exclusão de conta;
  - `anuncios`;
  - `fotos`;
  - `descoberta`: listagem, busca, Imperdíveis e sugestões;
  - `favoritos`;
  - `carrinho`;
  - `pedidos`, que inclui o pagamento simulado;
  - `perguntas`;
  - `avisos`.
- **Banco:** PostgreSQL, que concentra as regras de integridade.
- **Fotos:** bucket compatível com S3 (por exemplo, Cloudflare R2 ou Supabase Storage). O banco guarda só a chave do objeto. Vale para as fotos de anúncio e de perfil.
- **E-mail:** provedor transacional na camada gratuita (por exemplo, Resend ou Brevo), usado na confirmação de cadastro, no encaminhamento de perguntas e, se Q03 confirmar e-mail, nos avisos de pedido.

### 4.2 Modelo de dados

```
usuarios(id, nome, email UNIQUE, senha_hash, whatsapp NULL,
         mostrar_whatsapp BOOL DEFAULT false, bairro_cidade NULL,
         sobre VARCHAR(160) NULL, foto_chave NULL,
         criado_em, excluido_em NULL)

anuncios(id, usuario_id FK, nome, descricao, categoria_id FK, condicao_id FK,
         modalidade ENUM('venda','doacao'), preco_centavos NULL,
         frete_centavos NULL,
         status ENUM('disponivel','reservado','indisponivel'),
         excluido_em NULL, busca TSVECTOR, criado_em, atualizado_em)
fotos(id, anuncio_id FK, chave_storage, ordem)              -- 1 a 5 por anúncio
historico_precos(id, anuncio_id FK, preco_centavos, alterado_em)

favoritos(usuario_id FK, anuncio_id FK, criado_em)          -- PK (usuario_id, anuncio_id)
carrinho_itens(usuario_id FK, anuncio_id FK,
               forma_recebimento ENUM('entrega','retirada'),
               criado_em)                                   -- PK (usuario_id, anuncio_id)

pedidos(id, comprador_id FK, tipo ENUM('compra','doacao'),
        whatsapp_contato, cep NULL, recado NULL,
        total_centavos, status_id FK, criado_em)
pedido_itens(id, pedido_id FK, anuncio_id FK, anunciante_id FK,
             nome_snapshot, preco_centavos, frete_centavos,
             forma_recebimento ENUM('entrega','retirada'))
pagamentos_simulados(id, pedido_id FK UNIQUE,
                     forma ENUM('pix','cartao_credito','cartao_debito','boleto'),
                     resultado ENUM('aprovado'), criado_em)

perguntas(id, anuncio_id FK, autor_id FK, texto, criado_em)

-- tabelas de domínio (carregadas por seed)
categorias(id, nome) · condicoes(id, nome) · status_pedido(id, codigo, rotulo)
```

Decisões relevantes:

- **Modalidade × preço no banco:** `CHECK ((modalidade='venda' AND preco_centavos > 0) OR (modalidade='doacao' AND preco_centavos IS NULL))`. Preço e frete em centavos (inteiros) evitam erros de ponto flutuante.
- **Frete:** `frete_centavos` é informado pelo vendedor em anúncios de venda (RN10). A restrição final (`NOT NULL`, `>= 0` ou `> 0`) depende de Q25. Em doações, a coluna fica sem uso até Q26 definir quem determina o frete "de acordo com a distância". Se a resposta for "o sistema calcula", será preciso um serviço de cálculo, que hoje está fora do escopo (FS02). Por isso, nada foi construído para isso ainda.
- **Categoria, condição e status do pedido como tabelas de domínio,** não ENUM. As categorias e condições do PRD (RN05 e RN06) entram por *seed*. O único status definido, "Pagamento aprovado", também entra por seed. Os demais status (Q29) poderão ser incluídos sem migração de schema.
- **Status do anúncio `reservado`:** representa a reserva informada no protótipo ("Os anúncios ficam reservados enquanto vocês conversam"). A duração, a liberação e a transição para `indisponivel` dependem de Q14. Enquanto Q14 não for respondida, a reserva só pode ser desfeita manualmente pelo anunciante ("Marcar como disponível").
- **Histórico de preços:** cada alteração de `preco_centavos` gera uma linha em `historico_precos`. É a fonte do "preço anterior riscado" e da seção Imperdíveis (US17).
- **Fotografia do pedido (*snapshot*):** `pedido_itens` copia nome, preço e frete no momento do pedido. Edições ou exclusões posteriores do anúncio não alteram pedidos já feitos (US24).
- **Pagamento simulado:** a tabela guarda **somente** a forma escolhida e o resultado. Número de cartão, validade, CVV, CPF e qualquer outro dado digitado na simulação **não são enviados à API nem armazenados** (ver 4.3 e 6).
- **Exclusão lógica** (`excluido_em`) para anúncios e usuários. O registro some das consultas públicas, mas continua disponível para histórico de pedidos e eventual denúncia (Q12).
- **Indisponível × excluído** são estados separados. A decisão de Q09 (ocultar da listagem pública e sinalizar em "Meus anúncios") é aplicada nas consultas.

### 4.3 Fluxos principais

- **Autenticação:**
  - Sessão no servidor com cookie `HttpOnly`, `Secure` e `SameSite=Lax`. A opção "Sair" invalida a sessão no servidor.
  - O middleware `exigirDono` carrega o anúncio e compara `usuario_id` com o usuário da sessão antes de editar, excluir ou mudar o status. Se o anúncio não pertencer ao usuário, a API responde `404`, para não revelar que ele existe.
  - A recuperação de senha não está desenhada, porque depende de Q31.
- **Upload de fotos:** o cliente pede uma URL pré-assinada (`POST /anuncios/:id/fotos/upload-url`), envia a foto direto ao bucket e confirma. Na confirmação, a API valida tipo, tamanho e o limite de 5 fotos, remove metadados EXIF e gera miniatura. O arquivo nunca passa pelo processo Express. A foto de perfil segue o mesmo fluxo (JPG ou PNG, até 5 MB).
- **Busca e filtros:**
  - Rota: `GET /anuncios?q=&categoria=&condicao=&modalidade=&cursor=`.
  - Considera apenas anúncios com `status='disponivel'` e `excluido_em IS NULL`.
  - A busca textual usa o *full-text search* do Postgres (`to_tsvector('portuguese', nome || ' ' || descricao)`) com índice GIN. Os filtros viram cláusulas `WHERE` combináveis.
  - A paginação é por cursor (`criado_em`, `id`). A ordenação padrão é "mais recentes" até Q20 ser respondida.
- **Imperdíveis:** `GET /favoritos/imperdiveis` cruza os favoritos do usuário com o último registro de `historico_precos` e retorna os anúncios cujo preço atual é menor que o anterior, com o percentual de desconto calculado no servidor.
- **Sugestões:** `GET /sugestoes` passa pela mesma busca e pelos mesmos filtros. O critério de ordenação ("com base no que você viu e comprou") depende de Q27. Até lá, a rota pode usar as categorias dos pedidos e dos favoritos do usuário, dados que já existem no modelo. Registrar visualizações exigiria uma tabela nova, que só será criada se Q27 pedir.
- **Contato e perguntas:**
  - `POST /anuncios/:id/perguntas` grava a pergunta e encaminha ao anunciante pelo módulo `avisos`. A resposta chega ao interessado por e-mail (US13). Exige login (Q01 resolvida) e tem limite de requisições por usuário.
  - O WhatsApp do anunciante sai por um endpoint separado, `GET /anuncios/:id/contato`. Ele só responde se `mostrar_whatsapp = true` ou se o solicitante tiver um pedido envolvendo aquele anúncio (RN28).
- **Carrinho:** `POST /carrinho/itens` aceita apenas anúncios de venda e disponíveis, sem duplicar (US19). `PATCH /carrinho/itens/:anuncioId` altera a `forma_recebimento`. `GET /carrinho` devolve itens, fretes, subtotais e total **calculados no servidor**: com retirada, o frete é zero (RN13 e RN17).
- **Finalização e pagamento simulado (compra):** `POST /pedidos` recebe `{ whatsapp, cep?, recado?, forma_pagamento }`. Em uma única transação, a API:
  1. bloqueia os anúncios do carrinho (`SELECT … FOR UPDATE`) e confirma que continuam disponíveis;
  2. recalcula o total no servidor, sem confiar no valor enviado pelo cliente;
  3. valida o WhatsApp (pelo menos 10 dígitos) e exige CEP se houver algum item com entrega;
  4. cria `pedidos`, `pedido_itens` e `pagamentos_simulados` com `resultado='aprovado'`, além do status "Pagamento aprovado";
  5. muda os anúncios para `reservado` e esvazia o carrinho.

  Depois do *commit*, o módulo `avisos` avisa cada anunciante. Criar pedido e pagamento juntos evita inventar um status intermediário ("aguardando pagamento") que o PRD não definiu. A simulação de pagamento recusado depende de Q28.
- **Pedido de doação:** `POST /pedidos` com `tipo='doacao'` e um único anúncio, sem passar pelo carrinho (RN18):
  - com retirada, o total é zero e não há pagamento simulado;
  - com entrega, o tratamento depende de Q26: quem define o frete e se ele passa pela simulação;
  - o status do pedido de doação depende de Q29.
- **Meus pedidos:** `GET /pedidos` lista os pedidos do comprador com itens (*snapshot*), forma de recebimento, total e status. A visão do anunciante sobre os pedidos recebidos depende de Q30.
- **Avisos:** o módulo `avisos` expõe uma interface única, `notificar(destinatario, tipo, dados)`. A primeira implementação usa e-mail. Se Q03 escolher outro canal, basta trocar o adaptador. O envio acontece depois do *commit* e não bloqueia a resposta. Se falhar, o erro é registrado no log sem desfazer o pedido.
- **Exclusão de conta:** em uma transação, a API marca `usuarios.excluido_em`, exclui logicamente os anúncios do usuário, **apaga** os favoritos e o carrinho (RN31) e encerra as sessões. Pedidos já feitos continuam disponíveis para a outra parte, com os dados de *snapshot*.

## 5. Alternativas consideradas

### A. Backend-as-a-Service (Supabase ou Firebase) no lugar da API própria

- **Prós:** autenticação, banco e storage prontos; muito menos código; entrega mais rápida.
- **Contras:** as regras de propriedade e o cálculo do total do pedido ficariam em *Row Level Security* ou *Security Rules*, que são mais difíceis de testar e depurar para o time. Há dependência de fornecedor e menos oportunidade de exercitar a construção de uma API, um objetivo didático do projeto.
- **Decisão:** rejeitada para a API, mas o storage do Supabase continua válido como bucket de fotos.

### B. Monólito com renderização no servidor (Express + EJS, ou Next.js)

- **Prós:** melhor SEO para páginas de anúncio, um único deploy, sem CORS.
- **Contras:** mistura apresentação e regra de negócio no mesmo código. Uma interface rica (formulário com várias fotos, filtros sem recarregar a página, carrinho) fica mais trabalhosa e é mais difícil dividir o trabalho entre front e back.
- **Decisão:** rejeitada no MVP. Se SEO virar prioridade, migrar o front para Next.js reaproveitando a mesma API.

### C. Busca com `ILIKE '%termo%'` ou com motor dedicado (Meilisearch/Elasticsearch)

- **`ILIKE` — prós:** trivial de implementar. **Contras:** não usa índice, ignora acentos e plurais e degrada com o volume.
- **Motor dedicado — prós:** relevância e tolerância a erros de digitação. **Contras:** mais um serviço para operar e sincronizar.
- **Decisão:** *full-text search* do Postgres, o meio-termo. Revisitar se a qualidade da busca virar reclamação recorrente.

### D. JWT em `localStorage` no lugar de sessão com cookie

- **Prós:** API sem estado, simples de consumir de outros clientes.
- **Contras:** token exposto a XSS e revogação difícil (saída da conta ou troca de senha).
- **Decisão:** rejeitada. Um único cliente web não precisa do benefício da API sem estado.

### E. Pagamento: simulação interna × *sandbox* de gateway (por exemplo, Mercado Pago ou Stripe em modo de teste)

- **Sandbox — prós:** experiência mais próxima da real; aprendizado de integração.
- **Sandbox — contras:** contradiz o PRD, que proíbe integração com gateways mesmo para simulação (FS01, RNF02). Exige conta no fornecedor, chaves e *webhooks*, e cria o risco de um dia apontar para o ambiente de produção.
- **Decisão:** simulação interna. A API registra a forma escolhida e devolve "Pagamento aprovado", sem nenhuma chamada externa.

## 6. Preocupações transversais

### Segurança

- Senhas com `argon2id` (ou `bcrypt` com custo ≥ 12). Limite de tentativas no login e no cadastro por IP e por e-mail. A troca de senha exige a senha atual e encerra as outras sessões.
- Autorização sempre no servidor (`exigirDono`, e o dono do pedido para `GET /pedidos`), com teste automatizado para cada rota de escrita.
- **Valores calculados no servidor:** total, fretes e descontos nunca são aceitos do cliente.
- **Concorrência:** a criação de pedidos bloqueia os anúncios (`FOR UPDATE`), para que o mesmo item não seja reservado por dois compradores ao mesmo tempo.
- **Pagamento simulado:**
  - os campos fictícios de cartão e boleto existem só no front, com o aviso "Simulação: não há cobrança real";
  - o *payload* enviado à API contém só `forma_pagamento`;
  - nenhuma biblioteca ou SDK de pagamento entra no projeto.
- Upload: lista de tipos permitidos (JPEG/PNG/WebP para anúncios, JPG/PNG para perfil) verificados pelo conteúdo do arquivo, tamanho máximo, URL pré-assinada com expiração curta e bucket sem listagem pública.
- Limite de requisições nas rotas de perguntas e de contato, para evitar spam e coleta de WhatsApp em massa.
- Saída escapada por padrão (React) e cabeçalhos via `helmet` (CSP, HSTS). Consultas parametrizadas, sem SQL montado por concatenação.
- Segredos (banco, bucket, provedor de e-mail) em variáveis de ambiente, nunca versionados.

### Privacidade (LGPD)

- **Coleta mínima, por finalidade:**
  - cadastro: nome, e-mail e senha;
  - perfil: WhatsApp, bairro e cidade, "Sobre você" e foto;
  - pedido: WhatsApp de contato, CEP (só quando há entrega) e recado opcional.
- E-mail, WhatsApp e CEP nunca aparecem na listagem. O WhatsApp só sai pelo endpoint de contato, nas condições da RN28.
- Remoção de EXIF das fotos, que pode conter a localização GPS da casa do anunciante.
- Exclusão de conta (Q19, resolvida): exclusão lógica do usuário e dos anúncios, exclusão definitiva dos favoritos e do carrinho, e remoção definitiva das fotos depois de N dias (N a definir pela equipe).
- Termos de uso e política de privacidade com aceite registrado no cadastro.

### Observabilidade

- Logs estruturados em JSON (`pino`) com `request_id`, rota, status e latência. **Nunca** registrar senha, token, e-mail, WhatsApp, CEP, recado ou qualquer campo da simulação de pagamento.
- Endpoint `GET /health` que verifica a conexão com o banco, para o monitor de disponibilidade.
- Captura de erros no front e na API (por exemplo, Sentry na camada gratuita).
- Métricas mínimas:
  - latência p95 da listagem e da busca;
  - taxa de erro 5xx;
  - falhas de login;
  - uploads rejeitados;
  - pedidos criados por tipo;
  - conflitos de reserva (anúncio deixou de estar disponível durante o pedido);
  - falhas no envio de avisos.

  Essas métricas servem para validar o objetivo de desempenho, detectar abuso e acompanhar o fluxo de pedidos.

## 7. Dependências de questões em aberto do PRD

| **Questão** | **Impacto técnico**                                                                      |
| ----------- | ---------------------------------------------------------------------------------------- |
| Q03         | Adaptador do módulo `avisos` (e-mail, WhatsApp ou outro canal).                          |
| Q14         | Transições de `reservado` (prazo, liberação automática, passagem para `indisponivel`).    |
| Q20         | Ordenação padrão da listagem.                                                            |
| Q25         | Restrição `CHECK` de `frete_centavos` em anúncios de venda.                              |
| Q26         | Frete de doação com entrega: origem do valor e participação no pagamento simulado.       |
| Q27         | Critério de `GET /sugestoes` e eventual tabela de visualizações.                         |
| Q28         | Campos exibidos por forma de pagamento e simulação de pagamento recusado.                |
| Q29         | Status adicionais em `status_pedido` e quem pode alterá-los.                             |
| Q30         | Rota de pedidos recebidos para o anunciante.                                             |
| Q31         | Fluxo de recuperação de senha (token por e-mail).                                        |
| Q33         | Quais rotas de leitura ficam públicas.                                                   |

## 8. Histórico

- **v1.0:** escopo US01 a US14; contato apenas por canal externo; sem pedidos nem pagamento.
- **v2.0 (14/12/2026):** alinhado ao PRD v2.0.
  - Novos módulos: perfil, favoritos, carrinho, pedidos com pagamento simulado, perguntas, avisos e sugestões.
  - Novas tabelas de favoritos, carrinho, pedidos, pagamentos simulados, perguntas, histórico de preços e status do pedido.
  - Status `reservado` no anúncio e alternativa E (pagamento).
  - Seção de dependências das questões em aberto.
  - Correção do link para o PRD.
