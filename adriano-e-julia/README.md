# Adriano e Julia

Artefatos da dupla no módulo **Especificar e Construir com IA**.

| Pasta | Conteúdo |
|---|---|
| [`aula-03/`](aula-03/) | Mini design doc de exemplo: salvar carrinho |
| [`projeto-final/`](projeto-final/) | Laboratório da Aula 10: **Bid Shield**, detector de conluio em cotações |

## Projeto final

Uma aplicação web de cotações B2B em que compradores convidam fornecedores, os fornecedores enviam propostas seladas e um motor de regras aponta indícios de conluio (proposta de cobertura, rodízio de vencedores e preços próximos demais) para a área de compliance analisar.

**Publicado em:** https://bid-shield-cotacoes.vercel.app, com os três perfis e só dados fictícios.

O passo a passo completo para rodar, testar e entender o projeto está no [README do projeto](projeto-final/README.md).

### Status (atualizado em 16/12/2026)

| Parte | Responsável | Situação |
|---|---|---|
| Motor de regras em Python (M1 a M7): vencedor, R1 cobertura, R2 rodízio, R3 preços próximos e endpoint `/api/motor/detectar` | Adriano | Pronto |
| Banco no Supabase (S1): tabelas, RLS em todas, escrita só por funções que conferem o papel | Adriano | Pronto, aplicado na nuvem |
| Server Actions reais (S2 a S7): sessão, cadastro, cotação, proposta, encerramento com o motor, compliance e avaliação, com troca automática para os stubs sem as chaves | Adriano | Pronto |
| Cenário de demonstração (X1): `npm run demo:restaurar` gera exatamente um R1, um R2 e um R3 | Adriano | Pronto, criado na nuvem |
| Deploy (0.2 e 0.3): Supabase `bid-shield` e Vercel `bid-shield` | Adriano | Pronto |
| Telas (F1 a F8): login, cotações, propostas, painel do compliance e avaliação | Julia | Pronto e publicado ([protótipo histórico](projeto-final/docs/prototipo/index.html)) |
| Fase final (X2 a X5): teste ponta a ponta, revisão, README Diátaxis e checklist | Os dois | Pronto: [X2 com capturas](projeto-final/docs/capturas/README.md), [revisão](projeto-final/docs/revisao.md) e [checklist](projeto-final/docs/checklist-entrega.md) |

Testes: 152 no `pytest` (motor), 202 no `npm test` (servidor e telas, sem Docker) e 102 no `npm run test:integracao` (RLS e ações reais contra um Supabase local no Docker). Os 63 critérios de aceite do PRD têm teste. O detalhe de cada entrega está no [registro de progresso](projeto-final/docs/progresso.md).

| Documento | Descrição |
|---|---|
| [PRD](projeto-final/docs/prd.md) | Objetivos, contexto, premissas, histórias com critérios de aceite e fora do escopo |
| [Design](projeto-final/docs/design.md) | Arquitetura, RLS, encerramento e alternativas |
| [Modelo de dados](projeto-final/docs/modelo-dados.md) | Tabelas e campos do Supabase |
| [Contrato das ações](projeto-final/docs/contrato-acoes.md) | Server Actions: fronteira entre frontend e backend |
| [Contrato do motor](projeto-final/docs/contrato-motor.md) | Formato da chamada entre a aplicação e o motor de regras |
| [Trade-offs](projeto-final/docs/tradeoffs.md) | Registro das decisões técnicas, com ganhos e perdas |
| [Plano](projeto-final/docs/plano.md) | Tarefas divididas entre backend (Adriano) e frontend (Julia) |
| [Especificação](projeto-final/docs/spec.md) | O quê, por quê, jornadas e critérios de aceite centrais |
| [Constituição](projeto-final/docs/constituicao.md) | Os 5 princípios do projeto |
| [Progresso](projeto-final/docs/progresso.md) | Status de cada tarefa e registro do que mudou em cada entrega |
| [AGENTS.md](projeto-final/AGENTS.md) | Contexto para agentes de IA |
| [Enunciado](projeto-final/docs/referencia/10_Laboratorio_miniaplicacao.md) | Enunciado do laboratório (material do curso) |

**Stack:** Next.js 16 e TypeScript na Vercel, motor de regras em Python (Vercel Python Function), Supabase (Postgres, Auth e RLS).

## Comece aqui — tutorial

1. Entre em `adriano-e-julia/projeto-final/`.
2. Instale as dependências com `npm install`.
3. Inicie o modo stub com `npm run dev` e abra `http://localhost:3000`.
4. Na tela de login, clique em **Entrar com um perfil de demonstração**, escolha comprador, fornecedor ou Compliance e clique em **Entrar**.

## Como fazer — guias práticos

- Executar testes frontend e server-side: `npm test`.
- Conferir lint: `npm run lint`.
- Validar build de produção: `npm run build`.
- Navegar pelos três perfis: use os botões de demonstração no login; o modo stub não grava no banco compartilhado.
- Consultar o protótipo histórico: abra `projeto-final/docs/prototipo/index.html` diretamente no navegador. Para ver as Versões A e B lado a lado, acrescente `?comparacao=ab` ao endereço.

## Referência

- O app usa Next.js 16, React 19, TypeScript e Vitest.
- Sem `.env.local`, o app utiliza stubs e dados fictícios em memória.
- Com as variáveis reais, as Server Actions usam o ambiente Supabase compartilhado; não crie dados reais sem combinar com Adriano.
- Datas são exibidas em `America/Sao_Paulo`; valores monetários trafegam em centavos inteiros.
- A Versão A do resultado do fornecedor mostra apenas vitória ou não vitória, preservando o sigilo das propostas.
- O protótipo contém as alternativas A/B lado a lado como registro histórico; a aplicação funcional segue a Versão A.

## Por que funciona assim — explicação

O BidShield separa comprador, fornecedor e Compliance. O comprador cria cotações, o fornecedor envia propostas lacradas e o Compliance analisa indícios neutros gerados pelas regras R1, R2 e R3 após o encerramento. O vencedor é calculado no servidor/motor, e o frontend não recalcula totais nem controla permissões.

Consulte o [PRD](projeto-final/docs/prd.md), o [design técnico](projeto-final/docs/design.md), os [contratos](projeto-final/docs/contrato-acoes.md), o [registro de progresso](projeto-final/docs/progresso.md), a [revisão crítica](projeto-final/docs/revisao.md) e a [transferência final](projeto-final/docs/transferencia-final.md).

## Como trabalhar com os agentes

Os dois usam o Claude Code. Abram a sessão **dentro de `adriano-e-julia/projeto-final/`**, para que ele carregue o `CLAUDE.md`, que importa o `AGENTS.md`. As regras de git estão na seção "Git e GitHub" do `AGENTS.md`.
