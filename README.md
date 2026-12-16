# Desapega Aí

Aplicação web para anunciar e encontrar produtos usados, para venda ou doação. Ela aproxima quem tem itens em bom estado parados em casa de quem procura usados baratos ou gratuitos.

Projeto acadêmico de **Amanda e Camilla** para o módulo **Especificar e Construir com IA**, desenvolvido com especificação antes do código (SDD, *Spec-Driven Development*).

**Versão atual: MVP 1.0.** Os arquivos estão em [`amanda-e-camilla/`](amanda-e-camilla/), no branch `aluno/amanda-e-camilla`.

## Situação atual

Atualizado em 16/12/2026.

| Etapa | Situação |
|---|---|
| PRD, Constituição e protótipo do MVP 1.0 | Concluído |
| TechDesign do MVP 1.0 | Rascunho, aguardando revisão |
| Spec da listagem de produtos | Escrita, aguardando aprovação |
| Plano e tarefas da listagem | Escritos, aguardando a escolha da variação técnica |
| Código e testes | Ainda não iniciados |

## O que será construído

O laboratório final implementa **somente a listagem de produtos**:

- **"Achados da semana"**, na página inicial: sem login, mostra os 8 produtos disponíveis mais recentes, com filtro por categoria.
- **"Achados"**: com login, mostra todos os produtos disponíveis, do mais recente para o mais antigo.

Cada card mostra foto, nome, preço ou "Doação", condição, bairro e cidade. E-mail, WhatsApp e CEP de quem anuncia nunca aparecem.

O MVP 1.0 descreve dez funcionalidades. As outras nove, como cadastro, publicação, busca e favoritos, estão no PRD e no protótipo, mas não serão implementadas no laboratório.

**Direção técnica do plano:** Python 3, dados em arquivo JSON e testes com pytest, sem dependências de produção.

## Como ver o protótipo

Baixe ou clone o repositório e abra este arquivo no navegador, sem instalar nada:

`amanda-e-camilla/MVP 1.0/prototipo/html/desapega-ai-prototipo-mvp1.html`

Para entrar, use qualquer e-mail e senha fictícios. O [README do protótipo](amanda-e-camilla/MVP%201.0/prototipo/README.md) traz outras dicas de teste.

A aplicação ainda não tem código. As instruções para executá-la e testá-la entram aqui quando a implementação começar.

## Documentos do MVP 1.0

| Documento | Para que serve |
|---|---|
| [Constituição](amanda-e-camilla/MVP%201.0/docs/specs/constitution.md) | Os cinco princípios do projeto |
| [PRD](amanda-e-camilla/MVP%201.0/docs/PRD_v1.0.md) | O que o produto faz e para quem |
| [Spec da listagem](amanda-e-camilla/MVP%201.0/docs/specs/listagem-produtos/spec-listagem-de-produtos.md) | O quê e o porquê, com 24 critérios de sucesso |
| [Plano](amanda-e-camilla/MVP%201.0/docs/specs/listagem-produtos/plano.md) e [tarefas](amanda-e-camilla/MVP%201.0/docs/specs/listagem-produtos/task.md) | Como construir e testar a listagem |
| [TechDesign](amanda-e-camilla/MVP%201.0/docs/TechDesign_1.0.md) | Regras de negócio, padrões técnicos e segurança |
| [CLAUDE.md](amanda-e-camilla/CLAUDE.md) | Processo de trabalho e regras para agentes de IA |

## Estrutura de pastas

```text
amanda-e-camilla/
├── CLAUDE.md               processo e regras para agentes de IA
├── MVP 1.0/                versão atual
│   ├── docs/               PRD e TechDesign
│   │   └── specs/          Constituição
│   │       └── listagem-produtos/   spec, plano e tarefas
│   └── prototipo/          protótipo navegável
├── MVP 2.0/                melhorias futuras
├── anotacoes-aula.ipynb    anotações e prompts das aulas
└── feedback-*.md           feedbacks do professor
```

## Melhorias futuras

A pasta [`MVP 2.0/`](amanda-e-camilla/MVP%202.0/) guarda ideias para depois do MVP 1.0, como carrinho, pagamento simulado, cálculo de frete, chat do pedido e perfil. Nada dela faz parte da entrega atual.
