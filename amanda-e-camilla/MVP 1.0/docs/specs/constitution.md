# Constituição do Projeto — Desapega Aí

| Campo | Valor |
|---|---|
| Versão | 1.0.1 |
| Situação | **Ratificada e em vigor** desde 15/12/2026, com a aprovação de Amanda e Camilla. |
| Data | 15/12/2026 |
| Fonte de produto | [PRD_v1.0](../PRD_v1.0.md) (escopo do MVP 1.0, o que é avaliado) |
| Fonte técnica | [TechDesign](../../../MVP%202.0/docs/TechDesign_2.0.md) (rascunho, ainda alinhado ao PRD v2.1; fica na pasta do MVP 2.0) |

## Como ler este documento

**Palavras normativas** (no sentido da RFC 2119):

- **DEVE / NÃO DEVE:** obrigatório. Violar impede a aprovação da spec ou do código.
- **PREFERENCIALMENTE:** é a regra padrão. Desviar exige justificativa escrita na spec.
- **PODE:** opcional.

**Origem de cada regra:**

- Códigos como `RN07`, `RNF06`, `US12`, `FS01` e `Q39` apontam para o PRD_v1.0.
- `TechDesign` aponta para uma decisão do documento técnico.
- `Anexo A` aponta para uma decisão da equipe sobre algo que os outros documentos não definiam.
- `[SUPOSIÇÃO - VALIDAR]` é a marca para suposições em specs futuras. Esta versão não tem nenhuma pendente.
- Regras sem marca de origem são normas de processo criadas por esta Constituição.

**Ordem de precedência em caso de conflito:**

1. Esta Constituição.
2. PRD_v1.0: o que o produto faz e em qual fase.
3. Spec da funcionalidade.
4. TechDesign: como construir.
5. Protótipo: referência visual e de textos.

Se esta Constituição contradisser o PRD_v1.0, o trabalho no ponto em conflito DEVE parar até que um dos dois seja corrigido: a Constituição por emenda, o PRD por decisão da equipe. Ninguém DEVE resolver o conflito por conta própria no código.

O PRD v2.1 (`amanda-e-camilla/docs/PRD.md`, hoje só no histórico do git) e o [PRD 2.0](../../../MVP%202.0/docs/PRD_2.0.md), que descreve o incremento do MVP 2.0, NÃO DEVEM ser usados como fonte de escopo do MVP.

## Dados iniciais do projeto

| Campo | Valor | Origem |
|---|---|---|
| Nome | Desapega Aí | PRD, seção 1 |
| Tipo | Aplicação web, projeto acadêmico | PRD, seção 1 |
| Equipe | Amanda e Camilla | PRD, seção 1 |
| Problema | Pessoas têm produtos em bom estado sem uso e dificuldade para achar interessados. Outras procuram usados baratos ou doações. | PRD, seção 3 |
| Usuários | Visitante, usuário cadastrado, interessado e anunciante. Uma mesma conta PODE ser interessado e anunciante. | PRD, seção 4 |
| Stack | React + Vite, Node.js + Express, PostgreSQL (Artigo 3) | TechDesign |
| Orçamento | Próximo de zero, com camadas gratuitas | TechDesign, seção 2 |
| Prazo | Até o fim do módulo | Anexo A |
| Uso do MVP | Demonstração acadêmica, só com contas e dados de teste | Anexo A |
| Escala | Até cerca de 10 mil anúncios ativos | TechDesign, seção 2 |
| Compliance | LGPD | TechDesign, seção 6 |
| Plataforma | Navegador, com layout para desktop | RNF01 |

---

## Artigo 1: Visão, Escopo e Invariantes do Negócio

### 1.1 Propósito central

O Desapega Aí é uma aplicação web para anunciar e encontrar produtos usados, para venda ou doação. Ele existe para aproximar quem tem itens parados de quem procura usados acessíveis ou gratuitos, incentivando o reaproveitamento. No MVP, a pessoa publica, encontra, avalia e salva produtos; a negociação entra na Fase 2.

### 1.2 Escopo do MVP

O MVP tem **exatamente** estas dez funcionalidades (PRD, seção 2.2):

| Nº | Funcionalidade | Histórias |
|---|---|---|
| 1 | Cadastro e login | US01, US02 |
| 2 | Publicação de anúncios | US03 |
| 3 | Publicação para venda ou doação | US04, US05 |
| 4 | Meus anúncios, com edição, exclusão e disponibilidade | US14, US06, US07, US08 |
| 5 | Listagem de produtos | US09 |
| 6 | Busca | US10 |
| 7 | Filtros | US11 |
| 8 | Detalhes dos produtos | US12 |
| 9 | Favoritos | US16 |
| 10 | Lista de pedidos, com pedidos de exemplo | US24 (parcial) |

O menu do topo (US33) entra apenas com os atalhos para essas telas.

- Critérios marcados com **[Fase 2]** no PRD NÃO DEVEM ser construídos no MVP, mesmo quando a história é do MVP.
- Incluir uma funcionalidade no MVP DEVE passar por mudança no PRD e por emenda a este artigo.

### 1.3 Não-objetivos

**Fora do produto, em qualquer fase** (PRD, seção 10.2). O sistema NÃO DEVE ter:

- cobrança real nem integração com bancos, cartões ou gateways (FS01);
- integração com transportadoras, cotação real de frete ou rastreamento automático (FS02);
- chat antes do pedido, envio de arquivos em conversas ou chamadas de voz e vídeo (FS03);
- avaliações e reputação (FS04) ou mediação de conflitos (FS13);
- aplicativo mobile nativo (FS05);
- recursos de inteligência artificial no produto, como descrições, classificação, preços ou recomendações automáticas (FS06, FS07);
- GPS, mapas ou rotas (FS08);
- integração com redes sociais (FS09), anúncios patrocinados (FS10), leilões (FS11) ou troca de produtos (FS12);
- notificações push, por e-mail ou por WhatsApp, nem alertas sobre produtos novos (FS14);
- relatórios e indicadores avançados (FS15).

A proibição de IA vale para as funcionalidades do produto. Agentes de IA PODEM ser usados no desenvolvimento, seguindo esta Constituição.

**Previsto para a Fase 2, e portanto fora do MVP** (PRD, seção 10.1):

- sair da conta, recuperação de senha, perfil, troca de senha e exclusão de conta;
- ordenação, distância, Imperdíveis e sugestões;
- perguntas públicas, chat do pedido e notificações;
- carrinho, frete, entrega ou retirada, finalização, pagamento simulado e pedido de doação;
- detalhe e acompanhamento do pedido.

### 1.4 Invariantes de domínio

Nenhuma spec, migração ou código PODE violar estas regras. Cada invariante do MVP DEVE ter pelo menos um teste automatizado que falhe quando ela for quebrada.

**Válidos desde o MVP**

| ID | Invariante | Origem |
|---|---|---|
| INV-01 | O sistema NÃO DEVE gerar cobrança real, nem pedir, transmitir ou gravar dados de cartão, Pix ou boleto. | P04, RN22, RNF02 |
| INV-02 | A plataforma NÃO DEVE cobrar taxas dos usuários. | P03 |
| INV-03 | Todo anúncio DEVE ter de 1 a 5 fotos, nome, descrição, categoria, condição, modalidade, bairro e cidade. | RN01, RN43 |
| INV-04 | Todo anúncio DEVE ter uma única modalidade. Venda exige preço maior que zero; doação NÃO DEVE ter preço. | RN02, RN03, RN04 |
| INV-05 | Categoria e condição DEVEM pertencer às listas do PRD. | RN05, RN06 |
| INV-06 | Somente o proprietário PODE editar, excluir ou mudar a disponibilidade de um anúncio. | RN07 |
| INV-07 | Anúncio indisponível NÃO DEVE aparecer na listagem pública e DEVE continuar em "Meus anúncios" do proprietário. | RN08 |
| INV-08 | Excluir um anúncio exige confirmação e é definitivo: ele NÃO DEVE voltar a aparecer para nenhum usuário. | RN09 |
| INV-09 | E-mail, WhatsApp e CEP NÃO DEVEM aparecer publicamente, nem em telas nem em respostas da API. | RN31, RNF06 |
| INV-10 | Sem login, só a vitrine "Achados da semana" com filtro por categoria PODE ser acessada, além de cadastro e login. | RN45 |
| INV-11 | Cada e-mail DEVE ter no máximo uma conta, e a senha DEVE ter pelo menos 8 caracteres. | RN35, RN36 |

**Válidos somente durante o MVP**

| ID | Invariante | Origem |
|---|---|---|
| INV-12 | O sistema NÃO DEVE oferecer forma de contato entre interessado e anunciante. | Q39 |
| INV-13 | O sistema NÃO DEVE ter tela nem rota que crie pedidos. A lista mostra somente pedidos de exemplo já cadastrados. | Q38, US24 |
| INV-14 | A listagem DEVE ir da publicação mais recente para a mais antiga, sem opção de mudar a ordem. | RN44 |

**Válidos a partir da Fase 2**

| ID | Invariante | Origem |
|---|---|---|
| INV-15 | O frete DEVE ser calculado pela plataforma e NÃO DEVE ser informado pelo anunciante. Retirada não tem frete. | RN10, RN12, RN13 |
| INV-16 | O total (produtos e fretes) DEVE ser apresentado antes da finalização do pedido. | RN17 |
| INV-17 | Doação com retirada NÃO DEVE ter valor a pagar; com entrega, paga-se somente o frete. | RN14, RN15 |
| INV-18 | Conversa privada só PODE existir depois de um pedido, e só os participantes PODEM lê-la. | RN32, RNF06 |
| INV-19 | O WhatsApp só PODE ser visto pelas partes de um pedido. | RN23, RN38, RNF06 |
| INV-20 | Somente o anunciante PODE responder às perguntas do próprio anúncio. | RN30 |

---

## Artigo 2: Princípios Arquiteturais e de Design

### 2.1 Princípios

**PR-01. Regras garantidas no servidor e no banco, não só na tela** (TechDesign, seção 2)
- **Regra:** toda invariante DEVE ser verificada na API. Quando o banco puder garanti-la com restrição (`CHECK`, `UNIQUE`, `NOT NULL`, chave estrangeira), DEVE garanti-la também.
- **Trade-off:** aceitamos validação repetida entre tela e servidor para impedir dados inválidos.

**PR-02. Simplicidade operacional acima de escala** (TechDesign, seções 2 e 3)
- **Regra:** o sistema DEVE ter uma única API e um único banco relacional. Microsserviços, filas dedicadas e motor de busca externo NÃO DEVEM ser usados.
- **Trade-off:** aceitamos um limite de cerca de 10 mil anúncios ativos em troca de um sistema que duas pessoas conseguem manter.

**PR-03. MVP primeiro, Fase 2 só quando chegar a vez**
- **Regra:** código, tabelas, rotas e telas da Fase 2 NÃO DEVEM ser criados durante o MVP, nem "para adiantar". O desenho PODE apenas evitar escolhas que impeçam a Fase 2.
- **Trade-off:** aceitamos migrações futuras para não manter nem testar código sem uso.

**PR-04. Regra de negócio separada de HTTP, banco e tela**
- **Regra:** regras de negócio DEVEM ficar em funções que não importam Express, cliente de banco nem React. Rotas apenas validam a entrada, chamam a regra e montam a resposta.
- **Trade-off:** aceitamos alguns arquivos a mais para testar as regras sem servidor nem banco.

**PR-05. Privacidade por padrão**
- **Regra:** o sistema DEVE coletar só o que a fase atual usa. Respostas da API DEVEM listar explicitamente os campos devolvidos e NÃO DEVEM repassar o registro inteiro do banco.
- **Trade-off:** aceitamos escrever o formato de cada resposta para não vazar dados por acidente.

**PR-06. Rastreabilidade acima de velocidade**
- **Regra:** toda mudança de comportamento DEVE apontar para uma história (US) ou regra (RN) do PRD.
- **Trade-off:** aceitamos o custo de escrever antes de codificar para não construir o que ninguém pediu.

### 2.2 Padrões adotados

- **Estilo:** monólito modular na API e SPA no front-end (TechDesign, seção 4.1).
- **Comunicação:** REST com JSON sobre HTTPS.
- **Módulos da API no MVP:** `auth`, `anuncios`, `fotos`, `descoberta`, `favoritos` e `pedidos` (somente leitura). São os módulos do TechDesign que atendem às dez funcionalidades.
- **Camadas de cada módulo:** rota, validação, regra de negócio e acesso a dados.

### 2.3 Design da interface

- A interface DEVE seguir o design system do projeto, em [tokens.css](../../prototipo/artefatos/ds/desapegaai/tokens.css) (RNF08). Cores e medidas cobertas pelos tokens NÃO DEVEM ser escritas diretamente nos componentes.
- As mensagens DEVEM usar o texto exato dos critérios de aceitação do PRD.
- Listagens e áreas pessoais DEVEM ter estado vazio com orientação. A listagem DEVE ter estado de carregamento, e a publicação, estado de erro com "Tentar novamente" (RNF05).
- Campos obrigatórios DEVEM ter *, com o erro junto ao campo e o resumo de erros no topo do formulário (RNF04).
- Campos DEVEM ter rótulo; o foco DEVE ser visível; erros DEVEM ser anunciados a leitores de tela; diálogos DEVEM ser identificados; botões só com ícone DEVEM ter rótulo acessível (RNF03).

---

## Artigo 3: Stack Tecnológica e Dependências

### 3.1 Tecnologias aprovadas

| Camada | Tecnologia | Papel | Origem |
|---|---|---|---|
| Linguagem | TypeScript | API e front-end | Spec (arquivos de teste `.ts`), Anexo A |
| Front-end | React + Vite | SPA estática | TechDesign |
| API | Node.js + Express | API REST | TechDesign |
| Validação | Zod | Validar toda entrada da API | TechDesign |
| Banco | PostgreSQL | Dados, integridade e busca textual em português | TechDesign |
| Fotos | Armazenamento compatível com S3 | Guardar imagens; o banco guarda só a chave | TechDesign |
| E-mail | Provedor transacional gratuito | Confirmação de cadastro (RF-CON-02) | TechDesign |
| Senhas | `argon2id` ou `bcrypt` com custo ≥ 12 | Gerar o hash da senha | TechDesign |
| Cabeçalhos | `helmet` | CSP e HSTS | TechDesign |
| Logs | `pino` | Logs estruturados em JSON | TechDesign |
| Testes da API | Vitest + Supertest | Unitários e de integração | Spec |
| Testes de tela | Playwright + axe-core | E2E e acessibilidade | Spec |

- A extensão `earthdistance` está no TechDesign, mas serve à distância e ao frete. Ela NÃO DEVE ser instalada no MVP.
- Versões: DEVE ser usada a versão LTS do Node.js e uma versão do PostgreSQL com suporte ativo, ambas fixadas no repositório.
- Ainda não foram escolhidos: hospedagem, provedor de fotos, provedor de e-mail, biblioteca de acesso ao banco e ferramenta de migração. A primeira spec que precisar de um deles DEVE propor a escolha.

### 3.2 Política de novas dependências

Uma dependência nova só PODE entrar se atender a **todos** os critérios:

1. Resolve uma necessidade de uma spec aprovada da fase atual.
2. A plataforma (Node.js, navegador, PostgreSQL) e as dependências já aprovadas não resolvem o problema de forma razoável.
3. É gratuita e tem licença de código aberto.
4. Não tem vulnerabilidade alta ou crítica em `npm audit`.
5. Não gera custo na escala prevista.

**Registro:** a spec DEVE informar nome, motivo, alternativa descartada e como remover. Incluir ou trocar um item da tabela 3.1 exige emenda. Bibliotecas auxiliares exigem apenas o registro na spec.

**Proibições:**

- bibliotecas ou SDKs de pagamento, inclusive em modo *sandbox* (FS01, TechDesign);
- SDKs de IA no produto (FS07), de mapas (FS08) ou de redes sociais (FS09);
- serviço externo que receba dado pessoal sem que a spec descreva qual dado e para quê.

---

## Artigo 4: Padrões de Código, Qualidade e Testes

### 4.1 Organização de diretórios

Os artefatos e o código ficam na pasta da equipe, conforme o [README](../../../README.md) da equipe. A estrutura vem da Spec. A organização dentro de `src/` é livre, desde que respeite o PR-04.

```text
amanda-e-camilla/
├── README.md
├── MVP 1.0/             escopo construído e avaliado
│   ├── docs/            PRD_v1.0 e specs/ (esta Constituição e uma pasta por funcionalidade)
│   ├── prototipo/       protótipo só com as telas do MVP
│   ├── api/
│   │   ├── src/         um diretório por módulo
│   │   ├── migrations/
│   │   └── tests/
│   └── web/
│       ├── src/
│       └── e2e/
└── MVP 2.0/             visão (Fase 2): PRD_2.0, TechDesign e protótipo completo
```

### 4.2 Nomenclatura

- Termos de domínio DEVEM estar em português e iguais aos do PRD: `anuncio`, `modalidade`, `favorito`. O TechDesign já segue esse padrão.
- Tabelas e colunas: `snake_case`, sem acento, com tabelas no plural (TechDesign).
- Rotas: minúsculas, com hífen, no plural (`/meus-anuncios`).
- Código TypeScript: `camelCase` para variáveis e funções, `PascalCase` para tipos e componentes.

### 4.3 Tipagem e verificação automática

- O TypeScript DEVE rodar em modo `strict`. `any` e `@ts-ignore` NÃO DEVEM ser usados sem comentário com o motivo.
- Os tipos de entrada da API DEVEM ser derivados dos esquemas Zod, sem declaração duplicada.
- Valores em dinheiro DEVEM ser inteiros em centavos, com o sufixo `_centavos` no banco (TechDesign).
- Compilação, lint e testes DEVEM passar sem erros antes da revisão.

### 4.4 Estratégia de testes

| Tipo | O que DEVE cobrir |
|---|---|
| Unitário | Regras de negócio, com casos válidos, inválidos e de limite (por exemplo, senha com 7 e com 8 caracteres). |
| Integração | Cada rota da API, com um PostgreSQL real de teste: sucesso, erro de validação e acesso negado. |
| E2E | As jornadas principais do MVP, listadas abaixo. |

**Jornadas E2E do MVP:**

1. criar conta, entrar e chegar em "Achados";
2. publicar um anúncio de venda e um de doação;
3. editar, excluir e mudar a disponibilidade de um anúncio;
4. buscar, filtrar, abrir o detalhe e favoritar;
5. ver a lista de pedidos de exemplo.

**Uma spec só está concluída quando:**

- cada critério de aceitação da fase tem pelo menos um teste, e o teste cita o critério;
- cada invariante afetada tem teste;
- cada rota de escrita tem teste de autorização (TechDesign, seção 6);
- todos os testes passam, e nenhum foi desativado para permitir a entrega.

A cobertura mínima é medida por critério, não por linha: 100% dos critérios de aceitação da fase e 100% das invariantes do MVP. Não há meta de percentual de linhas.

Correção de defeito DEVE incluir um teste que falhava antes dela.

**Desempenho:** listagem e busca DEVEM responder em menos de 500 ms (p95) com 10 mil anúncios ativos (TechDesign, seção 2).

### 4.5 Tratamento de erros

- A API DEVE devolver erros em um formato único, com código, mensagem e campos inválidos.
- Erros NÃO DEVEM expor *stack trace*, consulta SQL ou nomes internos.
- Acesso a anúncio alheio DEVE responder `404`, para não revelar que ele existe (TechDesign).
- Falha de login NÃO DEVE dizer se o erro está no e-mail ou na senha (US02).
- Se a publicação falhar, os dados DEVEM ser mantidos, e "Tentar novamente" NÃO DEVE criar anúncio duplicado (US03, TechDesign).
- Erros capturados NÃO DEVEM ser ignorados: DEVEM ser tratados, registrados ou repassados.

### 4.6 Logs e observabilidade

- Cada requisição DEVE registrar `request_id`, rota, status e latência, em JSON (TechDesign).
- Logs NÃO DEVEM conter senha, token, e-mail, WhatsApp, CEP, coordenadas ou texto escrito por usuários em recados, perguntas e mensagens (TechDesign).
- A API DEVE ter `GET /health`, que verifica a conexão com o banco (TechDesign).
- Métricas mínimas do MVP (TechDesign): latência p95 da listagem e da busca, taxa de erros 5xx, falhas ao publicar, falhas de login e fotos rejeitadas.

---

## Artigo 5: Segurança, Privacidade e Dados

### 5.1 Autenticação

- Senhas DEVEM ser guardadas somente como hash, com um algoritmo da tabela 3.1, e sempre exibidas mascaradas (RNF07).
- A sessão DEVE ficar no servidor, com cookie `HttpOnly`, `Secure` e `SameSite=Lax`. Token de sessão NÃO DEVE ser guardado em `localStorage` (TechDesign).
- Login e cadastro DEVEM ter limite de tentativas por IP e por e-mail (TechDesign).
- Como "Sair" é da Fase 2, a sessão do MVP DEVE expirar sozinha 24 horas depois do login. Nenhuma tela é criada para isso.

### 5.2 Autorização

- A autorização DEVE ser verificada no servidor em toda rota. Esconder um botão na tela não é controle de acesso.
- Rotas DEVEM exigir login por padrão. As públicas são somente as permitidas pelo INV-10 e a `GET /health`.
- O usuário DEVE ser identificado pela sessão, nunca por um ID enviado na requisição.

### 5.3 Dados pessoais

**Dados coletados no MVP:**

| Dado | Onde | Visibilidade |
|---|---|---|
| Nome | Cadastro | Público para usuários logados, no detalhe do anúncio |
| E-mail | Cadastro | Privado |
| Senha | Cadastro | Guardada somente como hash |
| Bairro e cidade | Anúncio | Público, no card e no detalhe |
| Fotos do produto | Anúncio | Público |

- O MVP NÃO DEVE coletar WhatsApp, CEP, foto de perfil nem "Sobre você", porque as funcionalidades que os usam são da Fase 2.
- Metadados EXIF DEVEM ser removidos das fotos, pois podem conter a localização da casa do anunciante (TechDesign).
- Os dados de exemplo, inclusive os pedidos, DEVEM ser fictícios e NÃO DEVEM usar dados de pessoas reais.
- O MVP DEVE usar somente contas e dados de teste, e NÃO DEVE ser aberto a usuários reais. Por isso, termos de uso, política de privacidade e exclusão de conta não são necessários no MVP.
- Antes de receber usuários reais, a equipe DEVE rever esta seção por emenda, conforme a LGPD.

### 5.4 Proteção da aplicação

- Consultas SQL DEVEM ser parametrizadas, e conteúdo de usuários DEVE ser exibido escapado (TechDesign).
- Fotos de anúncio DEVEM ser JPEG, PNG ou WebP, verificadas pelo conteúdo do arquivo (TechDesign), com até 5 MB cada, o mesmo limite que o PRD dá à foto de perfil.
- O envio de fotos DEVE usar URL pré-assinada de curta duração, e o armazenamento NÃO DEVE permitir listagem pública (TechDesign).
- Segredos DEVEM ficar em variáveis de ambiente e NÃO DEVEM ser versionados (README, TechDesign).

### 5.5 Modelagem, migração e retenção

- Mudança de estrutura do banco DEVE ser feita por migração versionada. Migração já aplicada em ambiente compartilhado NÃO DEVE ser editada.
- Migração que apague dados DEVE estar descrita na spec, com plano de retorno.
- Categorias e condições DEVEM ser tabelas de domínio carregadas por *seed* (TechDesign).
- Os pedidos de exemplo DEVEM ser carregados por *seed*, separado das migrações, para serem removidos na Fase 2. Cada item DEVE guardar uma cópia do nome e do preço, para não depender de um anúncio existir.
- A alteração de preço DEVE ser registrada em histórico, porque os cards do MVP exibem o preço anterior (US09, TechDesign).
- **Exclusão de anúncio:** no MVP, excluir DEVE apagar o anúncio do banco, com suas fotos e os favoritos que apontam para ele (RN09). A exclusão lógica do TechDesign só se justifica com pedidos reais e fica para a Fase 2.
- O MVP não precisa de prazo nem de rotina de retenção: o que é excluído é apagado na hora, e o restante são dados de teste.

---

## Artigo 6: Governança de Especificações

### 6.1 Fluxo de uma funcionalidade

Nenhum código de funcionalidade DEVE ser escrito antes de a spec ser aprovada.

1. **Conferir o escopo:** a funcionalidade está no PRD_v1.0 e na fase atual. Se não estiver, a mudança começa pelo PRD.
2. **Escrever a spec** com o conteúdo da seção 6.2.
3. **Revisar** contra o checklist da seção 6.3.
4. **Aprovar:** quem não escreveu a spec aprova.
5. **Construir** só o que está na spec, com os testes.
6. **Concluir** conforme a seção 4.4 e atualizar a rastreabilidade na spec.

Correção de defeito que não muda comportamento especificado e mudança só de texto em documentação PODEM dispensar a spec.

### 6.2 Conteúdo obrigatório de uma spec

1. Identificação: título, versão, autoria e situação (rascunho, aprovada ou concluída).
2. Objetivo, em até 3 frases.
3. Histórias, regras e requisitos do PRD que atende, e a fase.
4. O que fica fora, incluindo os critérios da Fase 2.
5. Critérios de aceitação em Dado/Quando/Então, com as mensagens do PRD.
6. Telas e rotas afetadas, com a regra de acesso de cada uma.
7. Dados: tabelas, migrações e dados pessoais envolvidos.
8. Erros e casos de borda.
9. Invariantes afetadas e como são garantidas.
10. Plano de testes, com um teste por critério, no mínimo.
11. Dependências novas, conforme a seção 3.2, ou "nenhuma".
12. Questões em aberto e suposições.

### 6.3 Checklist de conformidade

Uma spec só PODE ser aprovada se todas as respostas forem "sim":

- [ ] Tudo o que ela propõe está no PRD_v1.0?
- [ ] Nada da Fase 2 entrou no MVP?
- [ ] Nenhuma invariante é violada?
- [ ] Cada critério pode ser verificado por um teste?
- [ ] Cada rota tem regra de acesso definida?
- [ ] Os dados pessoais coletados são só os permitidos na fase?
- [ ] As dependências novas cumprem a seção 3.2?
- [ ] Nenhuma questão em aberto impede a construção?

### 6.4 Revisão de código e agentes de IA

- Todo código DEVE ser revisado por alguém da equipe que não o escreveu.
- Código gerado por IA segue as mesmas regras, e quem o envia responde por ele.
- Agentes de IA DEVEM ler esta Constituição, o PRD_v1.0 e a spec antes de gerar código.
- Agentes de IA NÃO DEVEM criar funcionalidades, regras ou mensagens que não estejam nesses documentos. Na falta de informação, DEVEM parar e perguntar, ou marcar `[SUPOSIÇÃO - VALIDAR]`.
- Agentes de IA NÃO DEVEM alterar esta Constituição nem o PRD sem pedido explícito da equipe.
- Mensagens de commit DEVEM dizer o que mudou, com um prefixo de tipo, por exemplo: `docs: preenche a spec de favoritos`.
- Commits NÃO DEVEM ser feitos diretamente na `main` (README).

### 6.5 Ratificação e processo de emenda

**Ratificação:** a versão 1.0.0 foi aprovada por Amanda e Camilla em 15/12/2026. Qualquer mudança a partir de agora segue o processo de emenda.

**Emenda:**

1. **Propor:** descrever o artigo afetado, o texto atual, o texto novo, o motivo e o impacto em specs e código existentes.
2. **Avaliar:** verificar se a mudança contradiz o PRD_v1.0. Se contradisser, o PRD DEVE ser atualizado antes.
3. **Aprovar:** Amanda e Camilla aprovam.
4. **Registrar:** atualizar a versão e o histórico em um commit exclusivo.
5. **Adequar:** listar as specs afetadas e ajustá-las antes de continuar a construção delas.

**Versão:**

- **maior** (2.0.0): remove ou altera uma invariante, um princípio ou o escopo;
- **menor** (1.1.0): acrescenta regra ou tecnologia;
- **correção** (1.0.1): melhora o texto sem mudar o sentido.

Não há exceção informal. Um desvio temporário DEVE ser uma emenda com data de término.

---

## Anexo A: Decisões da equipe

Pontos que os outros documentos não definiam, resolvidos da forma mais simples e sem acrescentar funcionalidades ao MVP.

| Nº | Ponto | Decisão | Seção |
|---|---|---|---|
| 1 | Prazo | Até o fim do módulo. | Dados iniciais |
| 2 | Uso do MVP | Demonstração acadêmica, só com contas e dados de teste. | 5.3 |
| 3 | Termos, privacidade e exclusão de conta | Não entram no MVP, porque não há usuários reais. | 5.3 |
| 4 | Linguagem | TypeScript em modo `strict`, como a Spec já indica. | 3.1 e 4.3 |
| 5 | Versões | Node.js LTS e PostgreSQL com suporte ativo. | 3.1 |
| 6 | Dependências | Gratuitas, de código aberto e sem vulnerabilidade alta ou crítica. | 3.2 |
| 7 | Pastas e nomes | Estrutura da Spec, com `camelCase` e `PascalCase` no código. | 4.1 e 4.2 |
| 8 | Cobertura de testes | Um teste por critério e por invariante, no mínimo, sem meta de percentual. | 4.4 |
| 9 | Erros da API | Um formato único. | 4.5 |
| 10 | Fim da sessão | Expira 24 horas depois do login, sem tela nova. | 5.1 |
| 11 | Fotos de anúncio | Até 5 MB cada. | 5.4 |
| 12 | Pedidos de exemplo | Carregados por *seed*, com cópia do nome e do preço. | 5.5 |
| 13 | Exclusão de anúncio | Apaga do banco na hora, sem rotina de retenção. | 5.5 |
| 14 | Aprovações | Quem não escreveu revisa. Emendas precisam da aprovação de Amanda e Camilla. | 6.1, 6.4 e 6.5 |

## Anexo B: Como usar os documentos ainda não atualizados

O TechDesign e o protótipo completo (`MVP 2.0/prototipo/`) seguem o PRD v2.1. Eles não precisam ser reescritos para o MVP começar: continuam como referência, com estas regras.

| Documento | Regra de uso no MVP |
|---|---|
| TechDesign e Spec | Vale somente o que atende às dez funcionalidades da seção 1.2. O restante é referência para a Fase 2. |
| TechDesign e Spec | Q04, Q31 e Q33 aparecem como pendentes, mas valem as decisões do PRD_v1.0: "Bairro e cidade" no anúncio, recuperação de senha na Fase 2 e detalhe só com login. |
| TechDesign | A localização vem do formulário de anúncio (RN43), não do perfil, e não há coordenadas. |
| TechDesign | A exclusão de anúncio segue a seção 5.5. O aceite de termos não se aplica ao MVP. |
| Protótipo | Para o MVP, vale o protótipo de `MVP 1.0/prototipo/`, que já segue o PRD_v1.0. O protótipo completo (`MVP 2.0/prototipo/`) é só visão. |

## Histórico

- **1.0.0 (15/12/2026):** primeira versão, aprovada por Amanda e Camilla.
- **1.0.1 (15/12/2026):** correção de texto, sem mudar o sentido. O PRD_v2.0 passou a se chamar PRD_v1.0 (MVP 1.0), e os documentos foram separados nas pastas `MVP 1.0/` e `MVP 2.0/`. Links, organização de diretórios (4.1) e Anexo B atualizados.
  - Antes da ratificação, as 16 suposições iniciais foram resolvidas (Anexo A), sem mudança no escopo do MVP.
