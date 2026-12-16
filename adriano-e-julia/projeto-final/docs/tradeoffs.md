# Registro de decisões e trade-offs

Toda decisão técnica tem ganhos e perdas. Este arquivo registra cada uma no formato curto de ADR. Uma decisão nova ou alterada entra aqui **antes** do código. O contexto está em [`design.md`](design.md) e os requisitos em [`prd.md`](prd.md).

Status possíveis: **Aceita**, **Substituída por TD-xx** ou **Em aberto**.

---

### TD-01. Motor de regras em Python, separado da aplicação TypeScript
- **Status:** Aceita
- **Ganhos:** `pytest` (exigência do laboratório), `Decimal` e `statistics` nativos, motor isolado e testável sem banco.
- **Perdas:** duas linguagens, um salto HTTP interno, risco de configuração da Python Function na Vercel.
- **Mitigação:** um *spike* de deploy na Fase 0 e um contrato versionado com testes dos dois lados.

### TD-02. Encerramento "sob leitura" em vez de agendador
- **Status:** Aceita
- **Ganhos:** zero infraestrutura extra, totalmente testável localmente, idempotente por construção.
- **Perdas:** o vencedor e os alertas só aparecem quando um comprador ou o compliance acessa o sistema.
- **Mitigação:** o sigilo e o bloqueio de propostas pós-prazo ficam na RLS, então não dependem do processamento. Um cron futuro chama a mesma função.

### TD-03. Motor puro, sem acesso ao banco
- **Status:** Aceita
- **Ganhos:** testes rápidos e sem banco, nenhuma credencial no Python, entrada e saída reproduzíveis.
- **Perdas:** a aplicação envia o histórico inteiro da categoria a cada execução.
- **Mitigação:** volume pequeno por definição (não objetivo de escala).

### TD-04. Autorização por RLS no Postgres, e não apenas na aplicação
- **Status:** Aceita
- **Ganhos:** um bug de tela ou uma chamada direta à API do Supabase não vaza dados.
- **Perdas:** políticas SQL são mais difíceis de ler e testar que código.
- **Mitigação:** cada política ganha um caso no roteiro de teste manual de RLS (`docs/plano.md`, S1) e um comentário no SQL.

### TD-05. Papel na tabela `perfis`, nunca em `user_metadata`
- **Status:** Aceita
- **Ganhos:** o usuário não consegue se promover a compliance.
- **Perdas:** um *join* a mais para descobrir o papel.

### TD-06. Dinheiro em centavos inteiros
- **Status:** Aceita
- **Ganhos:** nenhum erro de arredondamento em soma, igual no TS (`number` inteiro seguro) e no Python (`int`).
- **Perdas:** é preciso converter na entrada e na exibição.
- **Regra:** `float` é proibido para dinheiro. Percentuais e CV usam `Decimal` no motor.

### TD-07. Coeficiente de variação populacional (`pstdev`)
- **Status:** Aceita
- **Ganhos:** as propostas são a população inteira da cotação, então é o estimador correto.
- **Perdas:** dá valores menores que o amostral com poucas propostas, o que torna a R3 um pouco mais sensível.
- **Mitigação:** mínimo de 3 propostas para a R3 se aplicar.

### TD-08. Limites fixos, versionados no código
- **Status:** Aceita
- **Ganhos:** alertas reproduzíveis, testes com valores esperados fixos, sem tela de configuração.
- **Perdas:** mudar um limite exige deploy.
- **Mitigação:** um único arquivo `motor/config.py`. Cada alerta grava os limites usados em `evidencias`.

### TD-09. Regras determinísticas em vez de ML ou score
- **Status:** Aceita
- **Ganhos:** todo alerta é explicável e testável, com menor risco jurídico.
- **Perdas:** só detecta os padrões codificados.

### TD-10. Deduplicação de alertas por categoria e `fingerprint`
- **Status:** Aceita
- **Ganhos:** reprocessar não duplica alertas e preserva a triagem.
- **Perdas:** se um rodízio "cresce" (de 6 para 9 cotações), nasce outro alerta R2 com fingerprint diferente.
- **Mitigação:** na R1, o fingerprint usa só regra e fornecedor, porque o fornecedor de cobertura continua participando e geraria um alerta novo a cada cotação perdida. Na R2, aceito no laboratório: a tela mostra os alertas que compartilham fornecedores. O fingerprint é calculado só no motor e devolvido no contrato. A deduplicação no banco é por categoria e fingerprint (decisão de 14/12/2026): como o motor analisa uma categoria por vez, o mesmo fornecedor de cobertura em duas categorias tem um alerta R1 em cada uma, cada um com a sua triagem.

### TD-11. Desempate pela última alteração mais antiga
- **Status:** Aceita
- **Ganhos:** quem fixou o preço primeiro é premiado, e editar a proposta tem custo.
- **Perdas:** um fornecedor que corrige um erro de digitação perde a prioridade no desempate.

### TD-12. Vencedor calculado no motor, não no SQL
- **Status:** Aceita
- **Ganhos:** uma única implementação do desempate, coberta por `pytest`.
- **Perdas:** o vencedor só existe depois do processamento.

### TD-13. Stack mista aceita pelo instrutor?
- **Status:** Em aberto (PRD, pergunta 1). Se a resposta for "não", rever a TD-01 (motor em TypeScript com Vitest).

### TD-14. Commits direto no branch da dupla, sem branches de tarefa nem PR
- **Status:** Aceita
- **Ganhos:** fluxo simples para duas sessões do Claude Code em máquinas diferentes, sem branches esquecidos nem merges pendentes. O `git pull --rebase` antes de todo commit evita enviar trabalho desatualizado.
- **Perdas:** não há revisão antes do código entrar no branch, e um erro de um lado aparece direto para o outro.
- **Mitigação:** commit só com confirmação humana e testes passando, zonas de propriedade por pasta, `docs/progresso.md` editado por seções separadas e revisão cruzada dos commits no início de cada sessão.

### TD-15. Avaliação do fornecedor como critério de desempate
- **Status:** Aceita
- **Ganhos:** em empate de total, vence quem entregou bem antes, e não só quem enviou primeiro.
- **Perdas:** o comprador passa a influenciar vitórias futuras com as notas que dá. O vencedor depende de um dado que muda com o tempo.
- **Mitigação:** a avaliação só decide empate exato de total. O vencedor de uma cotação é fixado quando ela é processada e nunca recalculado (`vencedor_id` no contrato do motor). Cada nota fica registrada com o comprador que a deu.

### TD-16. Biblioteca padrão primeiro no motor
- **Status:** Aceita
- **Ganhos:** função pequena na Vercel, *cold start* rápido e nenhuma dependência para manter. Para o volume esperado (centenas de cotações por categoria), as regras rodam em milissegundos.
- **Perdas:** algumas contas ficam mais verbosas do que com numpy ou pandas.
- **Regra:** uma biblioteca externa só entra quando uma medição mostrar que a biblioteca padrão é lenta demais para o volume real. A medição é registrada aqui.

### TD-17. Supabase e Vercel em nuvem, no plano gratuito, em vez de banco local
- **Status:** Aceita (2026-12-10)
- **Contexto:** MVP de trabalho final de módulo, sem orçamento. A dupla quer o app funcionando com o mínimo de instalação, e a Julia não precisa de Docker para trabalhar.
- **Ganhos:** ninguém instala Docker nem Supabase CLI local; os dois veem o mesmo banco; cada push pode gerar um deploy de preview na Vercel (plano Hobby), e o mesmo deploy valida a Python Function (tarefa 0.2).
- **Perdas:**
  - O projeto Free pausa depois de uma semana sem acesso ao banco. Reativar é um clique no painel, sem perda de dados.
  - Limites do plano Free: 2 projetos ativos por conta e 500 MB de banco por projeto. Sobra para o protótipo.
  - Os dados de teste dos dois se misturam, e um erro numa migração afeta os dois ao mesmo tempo.
  - O banco fica na internet, e o repositório é público: senhas de seed exporiam o comprador e o compliance.
  - O acesso de demonstração com um clique (H17) deixa qualquer pessoa com a URL entrar como comprador, compliance ou fornecedor e alterar os dados do cenário.
- **Mitigação:**
  - Nunca rodar `supabase db reset` no projeto da nuvem; só `supabase db push` de migrações novas, aplicadas pelo Adriano.
  - Nenhuma senha no repositório: os usuários de demonstração são criados pelo script `demo:restaurar` com a senha da variável `DEMO_SENHA`, e o botão entra pelo servidor.
  - Só dados fictícios no app publicado. Antes da apresentação, `npm run demo:restaurar` recria o cenário do zero, e depois dela `DEMO_HABILITADO=false` desliga o acesso de demonstração.
  - Chaves no `.env.local` de cada pessoa e nas variáveis da Vercel; a `service_role` só no servidor.
  - O projeto fica na conta do Adriano, e só ele o configura. A Julia trabalha só pelas Server Actions e recebe as chaves uma vez, por canal privado, sem precisar acessar a conta nem pedir mudanças no painel.
  - Acessar o app na semana da apresentação, para que o projeto não esteja pausado.

### TD-18. Supabase local no Docker só para os testes automáticos do backend; escritas por funções `security definer`
- **Status:** Aceita (2026-12-13)
- **Contexto:** a TD-17 deixa o app e a Julia só com o projeto da nuvem. Os testes de RLS e das ações reais, porém, criam e apagam usuários e cotações aos montes, e o encerramento precisa do motor de verdade. Rodar isso no banco compartilhado sujaria o cenário de demonstração e poderia quebrar a sessão da Julia.
- **Decisão:**
  - `npm run test:integracao` sobe contra um Supabase **local** (`npx supabase start`, no Docker da máquina do Adriano), com as mesmas migrações. O setup recusa rodar se a URL não for local. `npm test` continua sem Docker (stubs, domínio e UI).
  - O app publicado e o da Julia continuam só no projeto da nuvem. A Julia não precisa de Docker.
  - As escritas de várias tabelas (`criar_cotacao`, `salvar_proposta`, `mudar_status_alerta`, `avaliar_fornecedor`) são funções SQL `security definer` com `search_path` vazio, que conferem `auth.uid()` e o papel de `perfis` antes de gravar. O papel `authenticated` só tem `SELECT` nas tabelas. Com `security invoker`, ele precisaria de `INSERT`/`UPDATE` diretos, e aí qualquer usuário poderia gravar uma proposta com um total inventado pela API REST, sem passar pelo recálculo do servidor.
  - `historico_categoria` e `aplicar_resultado_motor` só podem ser executadas pela chave secreta.
- **Ganhos:** testes reproduzíveis e descartáveis, sem tocar nos dados da nuvem; o total oficial e o papel são impostos pelo banco, não só pelo app.
- **Perdas:**
  - O Adriano precisa do Docker para rodar a suíte de integração.
  - Uma função `security definer` ignora a RLS: um erro na checagem dentro dela abre o acesso. Por isso cada uma tem teste de papel errado chamando o banco direto.
  - A RLS não esconde colunas: um fornecedor convidado consegue ler, pela API REST, o `vencedor_id` (um UUID, sem nome) de uma cotação encerrada. Risco aceito, porque o PRD já mostra a ele se venceu ou não.

### TD-19. `encerrada_em` é o prazo, não a hora da leitura que encerrou
- **Status:** Aceita (Adriano e Julia, 14/12/2026)
- **Contexto:** o encerramento acontece sob leitura (TD-02): cotações que venceram em momentos diferentes podem ser encerradas pela mesma leitura.
- **Ganhos:** cada cotação guarda o momento em que de fato fechou para propostas, o mesmo limite que `salvar_proposta` usa. A R2 ordena por `(encerrada_em, id)` e deixa de embaralhar, pelo UUID aleatório, cotações que empatavam na hora da leitura. O cenário de demonstração já usava o prazo.
- **Perdas:** `encerrada_em` não diz quando a leitura aconteceu; `analisada_em` cobre a hora da análise.
- **Linhas antigas:** as cotações encerradas antes da mudança mantêm a hora da leitura. Reescrevê-las mudaria o histórico de alertas já triados, e o banco na nuvem só tem dados fictícios. Numa categoria com cotações dos dois tipos, uma antiga encerrada por uma leitura tardia pode ficar, na ordem, depois de uma nova com prazo anterior; o `demo:restaurar` recria o cenário já com o prazo.

### TD-20. Constituição com 5 princípios; as regras técnicas vão para o design
- **Status:** Aceita (Adriano e Julia, 16/12/2026)
- **Contexto:** o feedback da aula 07 pediu de 3 a 5 princípios. A constituição tinha 10, e cinco deles eram decisões técnicas: RLS, centavos, motor puro, simplicidade e segredos.
- **Ganhos:** a constituição fica curta e só com o que guia o trabalho da dupla (especificação, TDD, testes, alertas neutros e responsabilidade pelo código). As decisões técnicas ficam junto da arquitetura, onde quem altera o código as procura.
- **Perdas:** nenhuma regra deixou de valer. As cinco foram copiadas, sem mudança de sentido, para a seção "Regras de design" do `docs/design.md`, e o `AGENTS.md` continua repetindo as de segurança e de domínio.

