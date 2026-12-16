# Mini design doc: Bid Shield, detector de conluio em cotações

Requisitos em [`docs/prd.md`](prd.md). Lista completa de decisões e trade-offs em [`docs/tradeoffs.md`](tradeoffs.md).

## Contexto e escopo

Aplicação web com três perfis e dois fluxos: o transacional (cotação, convite, proposta selada, encerramento), que gera o histórico, e o analítico (motor de regras e triagem), que o consome. O desafio de engenharia está em três pontos: garantir o sigilo e a separação de perfis no banco, e não só na interface; manter o motor de regras puro e testável em Python, dentro de um projeto Next.js na Vercel; e encerrar cotações por prazo sem infraestrutura de agendamento.

## Objetivos

- Autorização garantida no Postgres (RLS), para que um bug de tela não vaze dados.
- Motor de regras sem I/O: recebe dados, devolve resultados. Cada critério de aceite de H9 a H13 tem pelo menos um teste em `tests/motor/`.
- Processamento idempotente: rodar duas vezes produz o mesmo estado.
- Dois contratos versionados: motor ↔ backend ([`contrato-motor.md`](contrato-motor.md)) e backend ↔ frontend ([`contrato-acoes.md`](contrato-acoes.md)), que também é a fronteira de trabalho entre Adriano e Julia.

## Não objetivos

- Escalar para milhares de cotações por categoria (o motor relê o histórico inteiro da categoria).
- Processamento em tempo real no instante exato do prazo.
- Alta disponibilidade, filas e *workers* dedicados.

## Design

### Arquitetura

```
Navegador ──► Next.js (Vercel, App Router, TS)
                │  Server Actions / Route Handlers
                │    ├─ Supabase (cliente do usuário, sujeito a RLS)
                │    └─ Supabase (service role, só no servidor, só no encerramento)
                │
                └─► POST /api/motor/detectar  (Vercel Python Function)
                      └─ pacote `motor/` (Python puro: vencedor, R1, R2, R3)

Supabase: Auth (e-mail e senha) + Postgres com RLS
```

### Modelo de dados

O modelo completo está em [`modelo-dados.md`](modelo-dados.md). As tabelas abaixo são as que sustentam decisões deste documento:

| Tabela | Por que importa |
|---|---|
| `perfis` | Guarda o `papel`, que decide toda a autorização |
| `cotacoes` | `status`, `prazo` e `analisada_em` controlam o encerramento idempotente |
| `propostas` | `atualizada_em` entra no desempate; a RLS sela os valores até o prazo |
| `avaliacoes` | A média por categoria desempata total igual (TD-15) |
| `alertas` | `fingerprint` único por categoria evita duplicar alertas no reprocessamento |

**O papel fica na tabela `perfis`, nunca em `user_metadata`**, que o próprio usuário pode editar. O trigger de cadastro sempre grava `fornecedor`.

### Políticas de RLS essenciais

- `cotacoes` e `cotacao_itens`: o comprador dono, os fornecedores convidados e o compliance podem ler.
- `propostas`: o fornecedor lê e escreve só a própria, e só enquanto `now() < prazo`. O comprador lê só quando `status = 'encerrada'`. O compliance lê tudo.
- `alertas` e `alerta_historico`: somente compliance.

### Fluxo de encerramento ("sob leitura", idempotente)

1. Ao carregar o painel do comprador ou do compliance, o servidor chama `processarPendentes()`.
2. Reivindica atomicamente, pela função `encerrar_vencidas`: `update cotacoes set status='encerrada', encerrada_em=prazo where status='aberta' and prazo <= now() returning id`. Quem não recebe a linha não processa. `encerrada_em` é o prazo, não a hora da leitura (TD-19).
3. Para cada categoria com cotações `encerrada` e `analisada_em is null`, monta o histórico completo da categoria e chama o motor.
4. Persiste o `vencedor_id` das cotações novas e faz *upsert* dos alertas pela categoria e pelo `fingerprint` devolvido pelo motor, atualizando cotações e evidências sem tocar no status de triagem existente.
5. Marca `analisada_em`. Se o motor falhar, `analisada_em` continua nulo e a próxima leitura tenta de novo.

O sigilo do prazo não depende desse fluxo: a RLS de `propostas` já recusa escritas depois do prazo, mesmo antes do processamento.

### Contrato do motor (v1)

`POST /api/motor/detectar`, protegido pelo header `X-Motor-Secret`. A aplicação envia o histórico encerrado da categoria (totais em centavos, horário da última alteração e avaliação do fornecedor em cada proposta, e o vencedor já fixado das cotações antigas). O motor devolve o vencedor de cada cotação e os alertas com evidências. Só o motor implementa o desempate. Formato completo e regras de versionamento em [`contrato-motor.md`](contrato-motor.md).

## Alternativas consideradas

### A1. Motor de regras em TypeScript, no próprio Next.js
- **Prós:** uma linguagem, um toolchain, nenhum salto de rede, deploy trivial.
- **Contras:** perde o `pytest` previsto no laboratório e o `Decimal` nativo.
- **Decisão:** rejeitada. O `pytest` é exigência do laboratório e o `Decimal` evita erros de arredondamento nos percentuais.

### A2. Encerramento ativo por agendador (`pg_cron` com `pg_net`, ou Vercel Cron)
- **Prós:** processa no instante do prazo, sem depender de acesso.
- **Contras:** o `pg_net` chamaria um endpoint público, com mais segredo e mais falhas silenciosas para depurar. No plano Hobby da Vercel, um cron roda no máximo uma vez por dia, com precisão de cerca de uma hora ([documentação](https://vercel.com/docs/cron-jobs/usage-and-pricing), consultada em 09/12/2026). Ambos são difíceis de testar localmente.
- **Decisão:** rejeitada para o laboratório. A função `processarPendentes()` é a mesma que um cron chamaria no futuro, então trocar o gatilho não altera a lógica.

### A3. Detecção por machine learning (anomalia) ou score único de risco
- **Prós:** pode achar padrões que ninguém codificou.
- **Contras:** não explica o alerta, exige muitos dados, não permite testes com valor esperado fixo e cria risco jurídico ao sinalizar um fornecedor sem evidência legível.
- **Decisão:** rejeitada. As regras determinísticas são o requisito central.

### A4. Motor lendo o Supabase diretamente
- **Prós:** menos dados trafegando.
- **Contras:** o motor precisaria da service role, passaria a ter I/O, e os testes precisariam de banco.
- **Decisão:** rejeitada. O motor recebe tudo pelo contrato.

## Regras de design

Saíram da constituição em 16/12/2026 (TD-20), porque são decisões técnicas, e não princípios. Continuam valendo para todo o código:
- **Autorização vive no banco.** Toda regra de acesso é uma política RLS. Esconder um botão na interface não conta como controle de acesso.
- **Dinheiro é inteiro.** Centavos em `int` ou `bigint`; `float` nunca toca dinheiro.
- **O motor é puro.** `motor/` não faz I/O, não acessa banco nem rede e não lê o relógio.
- **Simplicidade acima de generalidade.** Nada de abstração, dependência ou configuração "para o futuro".
- **Segredos ficam no servidor.** Nenhum segredo em `NEXT_PUBLIC_*`, no repositório ou em logs.

## Preocupações transversais

### Segurança
- RLS habilitada em todas as tabelas, com política explícita por papel. Uma tabela sem política fica negada.
- A `SUPABASE_SECRET_KEY` (chave secreta, a antiga `service_role`) e o `MOTOR_SECRET` existem apenas no servidor (variáveis da Vercel e `.env.local`). Nenhuma variável `NEXT_PUBLIC_` carrega segredo.
- O Supabase é um projeto em nuvem no plano Free, compartilhado pela dupla (TD-17). Como o repositório é público, nenhuma senha vai para o seed: os usuários fictícios de demonstração (H17) recebem a senha da variável `DEMO_SENHA`, e o login de demonstração acontece no servidor.
- O endpoint do motor recusa requisições sem o segredo, com payload acima de um limite de tamanho ou com `versao` desconhecida.

### Privacidade
- O sigilo das propostas antes do prazo é a principal regra de privacidade, garantida pela RLS.
- Alertas são dados sensíveis sobre empresas: visíveis só ao compliance, com linguagem de indício.
- Dados pessoais mínimos: e-mail, nome e CNPJ (dado de pessoa jurídica). Nada além disso é coletado.
- Os logs não registram preços, CNPJ nem e-mail, apenas IDs.

### Observabilidade
- Logs estruturados em JSON nas duas funções (Next e Python), com `correlation_id` propagado no header `X-Correlation-Id`.
- Cada execução do motor registra: número de cotações, alertas por regra, duração e versão do contrato.
- Cotações com `status='encerrada'` e `analisada_em` nulo há mais de 10 minutos indicam falha no processamento e aparecem num aviso no painel de compliance.
- `alerta_historico` é a trilha de auditoria da triagem, e é *append-only* (sem política de update ou delete).
