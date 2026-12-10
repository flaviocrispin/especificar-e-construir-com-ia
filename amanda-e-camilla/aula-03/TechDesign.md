# Design Doc — Desapega Aí

| Campo      | Descrição                         |
| ---------- | --------------------------------- |
| Situação   | Rascunho para revisão             |
| Referência | [PRD](../PRD.md)                  |

---

## 1. Contexto e escopo

O PRD define *o que* o Desapega Aí entrega: um classificado web de venda e doação de itens usados. Este documento define *como* construir a primeira versão: arquitetura, modelo de dados, fluxos técnicos e decisões que ficam fora do produto, como hospedagem de imagens, busca e autenticação.

O escopo é o MVP descrito nas histórias US01–US14. Itens marcados como "Fora do escopo" no PRD não são retomados aqui.

## 2. Objetivos

- Arquitetura simples, que um time pequeno e em formação consiga manter e implantar.
- Regras de negócio (propriedade do anúncio, modalidade × preço) garantidas no servidor e no banco, não só na interface.
- Listagem e busca com resposta abaixo de 500 ms (p95) para até ~10 mil anúncios ativos.
- Custo de infraestrutura próximo de zero na fase inicial (camadas gratuitas).
- Manter abertas as perguntas Q01, Q03 e Q09 do PRD sem precisar de retrabalho estrutural quando forem respondidas.

## 3. Não objetivos

- Escalar para milhões de anúncios ou para tráfego nacional de pico.
- Arquitetura de microsserviços, filas ou processamento assíncrono.
- Painel administrativo e moderação (dependem de Q10–Q12).
- Internacionalização e múltiplas moedas.
- Alta disponibilidade multi-região.

## 4. Design

### 4.1 Visão geral

```
[Navegador] ──HTTPS──> [Front-end SPA (React + Vite)]
                              │ fetch JSON
                              ▼
                       [API REST (Node.js + Express)] ──> [PostgreSQL]
                              │
                              └──> [Armazenamento de objetos (fotos)]
```

- **Front-end:** SPA estática servida por CDN. Rotas públicas (listagem e detalhe) e rotas protegidas ("Meus anúncios", formulários).
- **API:** monólito Express organizado em módulos (`auth`, `anuncios`, `fotos`). Cada módulo tem rotas, validação (Zod) e acesso a dados.
- **Banco:** PostgreSQL, que concentra as regras de integridade.
- **Fotos:** bucket compatível com S3 (ex.: Cloudflare R2 ou Supabase Storage). O banco guarda só a chave do objeto.

### 4.2 Modelo de dados

```
usuarios(id, nome, email UNIQUE, senha_hash, contato, criado_em)
anuncios(id, usuario_id FK, nome, descricao, categoria, condicao,
         modalidade ENUM('venda','doacao'), preco_centavos NULL,
         status ENUM('disponivel','indisponivel'), excluido_em NULL,
         busca TSVECTOR, criado_em, atualizado_em)
fotos(id, anuncio_id FK, chave_storage, ordem)
```

Decisões relevantes:

- **Modalidade × preço no banco:** `CHECK ((modalidade='venda' AND preco_centavos > 0) OR (modalidade='doacao' AND preco_centavos IS NULL))`. Preço em centavos (inteiro) evita erros de ponto flutuante.
- **Categoria e condição** como tabelas de domínio, não ENUM. Assim, as respostas de Q05/Q06 entram por *seed*, sem migração de schema.
- **Exclusão lógica** (`excluido_em`): o anúncio some de todas as consultas públicas, mas o registro continua disponível para auditoria e eventual denúncia (Q12).
- **Indisponível vs. excluído** são estados separados. Assim, Q09 vira uma decisão de consulta (ocultar ou sinalizar), sem mudança de modelo.

### 4.3 Fluxos principais

- **Autenticação:** sessão no servidor com cookie `HttpOnly`, `Secure`, `SameSite=Lax`. Um middleware `exigirDono` carrega o anúncio e compara `usuario_id` com o usuário da sessão antes de editar, excluir ou mudar o status. Se o anúncio não pertencer ao usuário, a API responde `404`, para não revelar que ele existe.
- **Upload de fotos:** o cliente pede uma URL pré-assinada (`POST /anuncios/:id/fotos/upload-url`), envia a foto direto ao bucket e confirma. Na confirmação, a API valida tipo e tamanho, remove metadados EXIF e gera miniatura. O arquivo nunca passa pelo processo Express.
- **Busca e filtros:** `GET /anuncios?q=&categoria=&condicao=&modalidade=&pagina=`. A busca textual usa o full-text do Postgres (`to_tsvector('portuguese', nome || descricao)`) com índice GIN. Os filtros viram cláusulas `WHERE` combináveis. A paginação é por cursor (`criado_em`, `id`), e a ordenação padrão é "mais recentes" até Q20 ser respondida.
- **Contato:** o detalhe do anúncio expõe um link para um canal externo (`wa.me/…` ou `mailto:`), coerente com FS03. O dado de contato fica num endpoint separado (`GET /anuncios/:id/contato`), o que permite exigir login ou aplicar limite de requisições quando Q01 e Q03 forem decididas.

## 5. Alternativas consideradas

### A. Backend-as-a-Service (Supabase ou Firebase) no lugar da API própria

- **Prós:** autenticação, banco e storage prontos; muito menos código; entrega mais rápida.
- **Contras:** as regras de propriedade ficariam em *Row Level Security* ou *Security Rules*, que são mais difíceis de testar e depurar para o time. Há dependência de fornecedor e menos oportunidade de exercitar a construção de uma API, um objetivo didático do projeto.
- **Decisão:** rejeitada para a API, mas o storage do Supabase continua válido como bucket de fotos.

### B. Monólito com renderização no servidor (Express + EJS, ou Next.js)

- **Prós:** melhor SEO para páginas de anúncio, um único deploy, sem CORS.
- **Contras:** mistura apresentação e regra de negócio no mesmo código. Uma interface rica (formulário com várias fotos, filtros sem recarregar a página) fica mais trabalhosa e é mais difícil dividir o trabalho entre front e back.
- **Decisão:** rejeitada no MVP. Se SEO virar prioridade, migrar o front para Next.js reaproveitando a mesma API.

### C. Busca com `ILIKE '%termo%'` ou com motor dedicado (Meilisearch/Elasticsearch)

- **`ILIKE` — prós:** trivial de implementar. **Contras:** não usa índice, ignora acentos e plurais e degrada com o volume.
- **Motor dedicado — prós:** relevância e tolerância a erros de digitação. **Contras:** mais um serviço para operar e sincronizar.
- **Decisão:** full-text do Postgres, o meio-termo. Revisitar se a qualidade da busca virar reclamação recorrente.

### D. JWT em `localStorage` no lugar de sessão com cookie

- **Prós:** API sem estado, simples de consumir de outros clientes.
- **Contras:** token exposto a XSS e revogação difícil (logout ou troca de senha).
- **Decisão:** rejeitada. Um único cliente web não precisa do benefício da API sem estado.

## 6. Preocupações transversais

### Segurança

- Senhas com `argon2id` (ou `bcrypt` com custo ≥ 12). Limite de tentativas no login e no cadastro por IP e por e-mail.
- Autorização sempre no servidor (`exigirDono`), com teste automatizado para cada rota de escrita.
- Upload: lista de tipos permitidos (JPEG/PNG/WebP) verificados pelo conteúdo do arquivo, tamanho máximo, URL pré-assinada com expiração curta e bucket sem listagem pública.
- Saída escapada por padrão (React) e cabeçalhos via `helmet` (CSP, HSTS). Consultas parametrizadas, sem SQL montado por concatenação.
- Segredos em variáveis de ambiente, nunca versionados.

### Privacidade (LGPD)

- Coleta mínima: nome, e-mail, senha e um contato. E-mail e contato nunca aparecem na listagem; o contato só sai pelo endpoint dedicado.
- Remoção de EXIF das fotos, que pode conter a localização GPS da casa do anunciante.
- Exclusão de conta (Q19): proposta de anonimizar o usuário e excluir logicamente os anúncios, com remoção definitiva das fotos depois de N dias.
- Termos de uso e política de privacidade com aceite registrado no cadastro.

### Observabilidade

- Logs estruturados em JSON (`pino`) com `request_id`, rota, status e latência. **Nunca** registrar senha, token, e-mail ou contato.
- Endpoint `GET /health` que verifica a conexão com o banco, para o monitor de disponibilidade.
- Captura de erros no front e na API (ex.: Sentry na camada gratuita).
- Métricas mínimas: latência p95 da listagem e da busca, taxa de erro 5xx, falhas de login e uploads rejeitados. Essas métricas servem tanto para validar o objetivo de desempenho quanto para detectar abuso.
