# Bid Shield

Cotações B2B com propostas lacradas até o prazo e alertas de possível conluio entre fornecedores.

O comprador cria a cotação e convida fornecedores. Cada fornecedor envia uma proposta que ninguém vê antes do prazo. Quando o prazo passa, o sistema escolhe o vencedor por uma regra fixa e analisa o histórico da categoria. Se encontrar um padrão de cobertura (R1), rodízio (R2) ou preços próximos demais (R3), gera um alerta que só o compliance pode triar.

**Acesse o sistema no ar:** [bid-shield-cotacoes.vercel.app](https://bid-shield-cotacoes.vercel.app). Ele usa só dados fictícios, e os três perfis entram pelo botão "Entrar com um perfil de demonstração", sem senha.

## Comece aqui (tutorial)

Roda em menos de 5 minutos, sem conta em nenhum serviço e sem chaves. Precisa do Node.js 20.9 ou mais novo.

Todos os comandos deste README rodam dentro da pasta do projeto, `adriano-e-julia/projeto-final/`, onde fica o `package.json`. Na raiz do repositório, o `npm` não encontra os scripts.

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Suba o app:
   ```bash
   npm run dev
   ```
3. Abra http://localhost:3000 e clique em **Entrar**.
4. Clique em **Entrar com um perfil de demonstração**, escolha **Rafael Lima (Comprador)** e clique em **Entrar**.
5. Abra uma cotação encerrada, por exemplo "Arruelas lisas, lote 5": as propostas aparecem abertas, com o vencedor no topo.
6. Abra o menu com o seu nome, no canto superior direito, e escolha **Marina Souza (Compliance)**. A fila mostra os alertas do cenário. Abra um, veja as evidências e registre uma decisão.

Sem o arquivo `.env.local`, o app usa dados fixos na memória (modo stub). Tudo volta ao início quando o `npm run dev` reinicia.

## Como fazer (guias)

### Entrar com e-mail e senha no modo stub

Use qualquer e-mail do cenário com qualquer senha, menos `errada`, que simula senha incorreta:
- `rafael.lima@exemplo.test` (comprador);
- `marina.souza@exemplo.test` (compliance);
- `contato.alfa@exemplo.test`, `contato.beta@exemplo.test`, `contato.gama@exemplo.test`, `contato.delta@exemplo.test` (fornecedores).

### Criar uma cotação e ver o encerramento

1. Como comprador, clique em **Nova cotação**.
2. Preencha título, categoria, prazo (alguns minutos à frente), itens e pelo menos dois fornecedores convidados.
3. Entre como um fornecedor convidado e envie os preços e o frete. O total exibido é o que o servidor calculou.
4. Depois do prazo, abra a cotação como comprador: ela encerra na primeira leitura e mostra o vencedor.

### Rodar os testes

```bash
npm test                     # Vitest: servidor e telas, sem Docker e sem chaves
npm run lint
npm run build                # o mesmo build da Vercel; confere os tipos
```

Os testes do motor de regras precisam do Python 3.12 ou mais novo:

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/python -m pytest      # já roda em modo resumido; -q a mais esconde a contagem
```

Os testes de integração (RLS, ações reais e encerramento) rodam contra um Supabase local no Docker:

```bash
npx supabase start -x imgproxy,mailpit,studio,edge-runtime,logflare,vector,realtime,storage-api,supavisor
npm run test:integracao
```

### Rodar com banco de verdade

1. Crie um `.env.local` com as variáveis da tabela de referência abaixo. Ele nunca vai para o Git.
2. Aplique as migrações de `supabase/migrations/` no seu projeto do Supabase.
3. Recrie os usuários e o cenário fictício com `npm run demo:restaurar` (contra um projeto na nuvem, ele pede `-- --confirmar`).
4. Para o vencedor e os alertas saírem na hora, aponte `MOTOR_URL` para `http://127.0.0.1:8001/api/motor/detectar` e rode o motor num segundo terminal. Ele lê o `MOTOR_SECRET` só do ambiente, então passe o mesmo valor do `.env.local`:
   ```bash
   python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt   # uma vez
   MOTOR_SECRET="$(grep '^MOTOR_SECRET=' .env.local | cut -d= -f2-)" npm run motor:local
   ```

## Referência

### Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | App local em http://localhost:3000 |
| `npm test` | Vitest dos projetos `servidor` (node) e `ui` (jsdom) |
| `npm run test:integracao` | Vitest contra o Supabase local no Docker |
| `npm run lint` | ESLint |
| `npm run build` | Build de produção, com checagem de tipos |
| `npm run motor:local` | Motor em `127.0.0.1:8001`, para desenvolvimento |
| `npm run demo:restaurar` | Recria os usuários e o cenário fictícios |
| `.venv/bin/python -m pytest` | Testes do motor de regras |

### Variáveis de ambiente

Sem as duas primeiras, o app roda no modo stub.

| Variável | Para quê | Vai ao navegador? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto Supabase | sim |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública do Supabase (a RLS protege os dados) | sim |
| `SUPABASE_SECRET_KEY` | Chave secreta, usada só no encerramento e no `demo:restaurar` | não |
| `MOTOR_SECRET` | Segredo do header `X-Motor-Secret` entre o app e o motor | não |
| `MOTOR_URL` | Endereço do motor fora da Vercel (lá, o app usa o próprio domínio) | não |
| `DEMO_HABILITADO` | `true` liga os botões de demonstração | não |
| `DEMO_SENHA` | Senha dos usuários fictícios, lida só no servidor | não |

### Regras de negócio

| Regra | Resumo |
|---|---|
| Total da proposta | Σ(quantidade × preço unitário) + frete, em centavos inteiros, calculado no servidor |
| Vencedor | Menor total; empate: maior avaliação na categoria, depois a última alteração mais antiga e, por fim, o menor identificador do fornecedor |
| R1, cobertura | ≥ 5 participações na categoria, ≥ 80% delas entre 5% e 20% acima do vencedor, nenhuma vitória |
| R2, rodízio | ≥ 6 cotações seguidas com o mesmo grupo de ≥ 3 fornecedores, e todos venceram no trecho |
| R3, preços próximos | ≥ 3 propostas com coeficiente de variação abaixo de 1% |

Os detalhes ficam em [`docs/prd.md`](docs/prd.md). As ações que as telas usam estão em [`docs/contrato-acoes.md`](docs/contrato-acoes.md), e a entrada e saída do motor, em [`docs/contrato-motor.md`](docs/contrato-motor.md).

### Estrutura

| Pasta | Conteúdo |
|---|---|
| `app/`, `components/`, `lib/ui/` | Telas e componentes (Next.js App Router) |
| `lib/servidor/` | Server Actions, domínio e encerramento |
| `motor/`, `api/motor/` | Motor de regras em Python e o adaptador HTTP |
| `supabase/migrations/` | Tabelas, RLS e funções do banco |
| `tests/` | `ui/`, `servidor/`, `integracao/`, `motor/` e `contrato/` |
| `docs/` | Especificação, design, plano, decisões e revisão |

## Por que funciona assim (explicação)

- **Encerramento na leitura, sem agendador.** A cotação encerra no primeiro acesso depois do prazo, pelo relógio do banco, e a data de encerramento é o próprio prazo. Um agendador custaria uma peça a mais para operar no plano gratuito. Ver [`docs/design.md`](docs/design.md) (alternativa A2) e [`docs/tradeoffs.md`](docs/tradeoffs.md).
- **Motor em Python puro, separado do app.** As regras são estatística simples (média, desvio populacional, sequências), testadas com pytest e sem dependências. Ele recebe o histórico da categoria, devolve vencedor e alertas, e não acessa o banco.
- **Sigilo garantido pelo banco, não pela tela.** O papel vem da tabela `perfis`, e as políticas de RLS impedem que um fornecedor leia propostas de outro ou que alguém veja valores antes do prazo. A tela nunca esconde dado como forma de controle de acesso.
- **Alerta é indício, não acusação.** Os textos falam em "padrão compatível com" e a decisão é sempre do compliance. Alertas repetidos são agrupados por uma impressão digital, e o reprocessamento nunca muda uma triagem já feita.
- **Dinheiro em centavos inteiros.** Nunca `float`: o total oficial é recalculado no servidor a cada envio.

A especificação (o quê, por quê, jornadas e critérios centrais) está em [`docs/spec.md`](docs/spec.md); o teste ponta a ponta com capturas, em [`docs/capturas/`](docs/capturas/README.md); e o que a dupla rejeitou ou corrigiu do agente, em [`docs/revisao.md`](docs/revisao.md).
