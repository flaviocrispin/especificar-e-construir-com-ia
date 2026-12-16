# Revisão crítica — contribuição da Julia

> Documento preparado para revisão independente do Adriano. A revisão da outra trilha ainda não está declarada como concluída.

## Decisões e correções realizadas

1. **Sigilo do fornecedor:** mantive a Versão A, mostrando apenas vitória ou não vitória. A Versão B permanece somente no protótipo como alternativa histórica.
2. **E-mail demonstrativo:** implementei o endereço `example.com` exclusivamente como representação visual. A autenticação continua usando `entrarComoDemo(perfil.id)`.
3. **Atualização automática:** preservei o polling de 30 segundos, pausando enquanto há campo em foco, menu aberto ou aba escondida para evitar perda de dados durante a edição.
4. **Resultado do comprador:** mantive a posição e o vencedor somente onde o contrato permite, sem expor propostas ao fornecedor.
5. **Compliance:** mantive linguagem neutra, histórico de decisões e justificativa obrigatória nos estados Procedente e Descartado.

## Escopo verificado

- Frontend: `app/`, `components/`, `lib/ui/`, `tests/ui/` e protótipo.
- Não foram alterados backend, Server Actions, contratos, banco, autenticação, autorização, motor, infraestrutura ou dependências.
- `components/ui/Resumo.tsx` permanece não versionado e preservado.

## Pendências para revisão do Adriano

- Custo do polling de 30 segundos no ambiente real, especialmente quando a leitura dispara encerramento e espera do motor.
- Leituras individuais de convites encerrados no fornecedor.
- Permissões reais, encerramento pelo relógio, vencedor oficial, desempate e execução real de R1, R2 e R3.
- Validação do cenário demonstrativo e captura do X2 no ambiente real.

## Evidências de validação

- Stub: fluxo de login, comprador, fornecedor e Compliance já validado anteriormente no navegador.
- Testes de tela e servidor: 190 testes passando no baseline desta etapa.
- A validação real do Supabase e do motor não foi executada por não haver autorização para escrita no banco compartilhado.

---

# Revisão final — Bid Shield (Adriano, com revisores independentes)

Esta parte fecha o X3. Ela foi feita depois da entrega das telas, com dois subagentes revisores sem o contexto da implementação: um mapeou cada critério de aceite do PRD para os testes, e o outro conferiu o frontend contra as regras do `AGENTS.md`.

## Rejeitado

- **Deploy antes das telas.** O agente quis publicar na Vercel logo depois do backend. Recusamos ("AINDA NÃO"): sem o frontend, o professor veria só stubs, e publicar cedo obrigaria a configurar chaves duas vezes. O deploy só veio depois da tarefa 0.2.
- **Medir a lentidão rodando JavaScript no site publicado.** O agente tentou medir os tempos executando código no navegador logado no site da nuvem. Recusamos: o banco é compartilhado e está na internet. A medição foi refeita com leituras de cabeçalho (`x-vercel-id`) e com o Supabase local.

## Corrigido

- **Polling de 30 s em todas as listas.** A Julia manteve o polling pausado na edição, como pedia a revisão dela. Na revisão final, a releitura automática da lista do comprador ficou restrita a quando há cotação aberta: sem nada para mudar, ela só gerava custo.
- **`protegido` engolia o controle de fluxo do Next.** O wrapper das ações transformava `redirect()`, `notFound()` e a interrupção do pré-render em "Não foi possível concluir". Agora ele chama `unstable_rethrow`, e um teste em `tests/servidor/fachadas.test.ts` cobre o caso (`fix(acoes)`).
- **R1 era global.** O agente deduplicava o alerta R1 só por fornecedor. Assim, um fornecedor suspeito em duas categorias virava um alerta só, e a triagem de uma apagava a outra. A deduplicação passou a ser por categoria (migração `r1_por_categoria`, aprovada pelos dois).
- **`encerrada_em` era a hora do processamento.** A ordem da R2 dependia de quando alguém abria o site. Agora `encerrada_em` é igual ao prazo (TD-19), com teste de integração.
- **Login de demonstração quebrado no ar.** No teste manual depois do deploy, o Supabase devolvia `email_provider_disabled`. O provedor de e-mail foi ligado no painel, e os três perfis foram conferidos no site.
- **Lentidão (revisão final).** Foram três causas medidas:
  - as funções rodavam em `iad1` e o banco fica em `us-west-2`: o `vercel.json` agora fixa `pdx1`;
  - o encerramento fazia duas idas ao banco a cada leitura: agora é uma RPC só, `pendentes_para_analise`, com teste que confere a URL chamada;
  - a lista do fornecedor abria cada convite encerrado, num N+1 de cerca de 60 consultas: agora `listarConvites` devolve `resultado`, em contrato atualizado e com testes nos dois modos.

  O perfil e o encerramento rodam uma vez por requisição (`cache` do React).

## Aceito com ressalva

- **Encerramento "sob leitura", sem cron.** É simples e não depende de agendador no plano gratuito. A ressalva é que a primeira leitura depois do prazo espera o motor (até cerca de 8 s quando ele está frio). Está registrado nas perguntas em aberto do PRD.
- **Supabase local em Docker só para os testes (TD-18).** O desenvolvimento das telas usa os stubs. Assim, a integração real só é provada pelos testes do Adriano.
- **H17, um botão que abre os perfis, com um fornecedor só.** O PRD pedia um botão para cada fornecedor do cenário. A dupla decidiu manter a tela da Julia, que é mais simples de escolher, e o PRD (versão 0.3) passou a descrevê-la. A ressalva: os outros fornecedores fictícios continuam acessíveis por e-mail e senha, e a ação `listarAcessosDemo` ainda devolve todos.

## Rastreabilidade: critério de aceite → teste

O PRD tem 17 histórias e 63 critérios Dado/Quando/Então (62 na versão 0.2, mais o novo do H8 sobre o resultado na lista de convites). O primeiro revisor agrupou alguns critérios e contou 56; a contagem linha a linha, feita pelo segundo revisor, dá 63. Nenhum critério ficou sem teste no mapa:
- **Todos cobertos, menos 3 parciais, no primeiro mapa:** pytest para R1 a R3 e o vencedor; Vitest de integração para RLS, ações e encerramento; Vitest de UI para as telas.
- **3 parciais, todos fechados nesta revisão:**
  1. **H13, alerta R1 atualizado quando o fornecedor perde mais uma.** Novo teste de integração em `tests/integracao/encerramento.test.ts` ("R1 que cresce"): a fila continua com um alerta só, com a sexta cotação, as evidências em 6 participações e a triagem "em análise" mantida.
  2. **H17, um botão por fornecedor.** O PRD foi alinhado à tela (ver "Aceito com ressalva"), e o teste de UI `tests/ui/auth.test.tsx` já cobre o comportamento.
  3. **H17, nenhuma senha no repositório.** Novo `tests/servidor/sem-senha.test.ts`: nenhum `.env` versionado, nenhum valor literal para `DEMO_SENHA`, `SUPABASE_SECRET_KEY` ou `MOTOR_SECRET`, nenhuma chave `sb_secret_`, e, quando a `DEMO_SENHA` está no ambiente, o valor dela não aparece em nenhum arquivo. Rodado também com a senha real carregada, sem imprimi-la.
- **Critério novo do H8:** coberto pelos testes de `listarConvites` em `tests/integracao/fornecedor.test.ts` e `tests/servidor/stubs.test.ts`.
- **Resultado:** os 63 critérios têm teste.

## Resposta às pendências da Julia

- **Polling de 30 s:** a lista do comprador só se relê sozinha quando há cotação aberta, e o encerramento passou a custar uma ida ao banco por leitura (`pendentes_para_analise`).
- **Leituras individuais de convites encerrados:** acabaram. `listarConvites` devolve o `resultado` de cada convite, e a página do fornecedor não chama mais `obterCotacaoFornecedor` em laço.
- **Permissões, encerramento, vencedor, R1 a R3 e X2 no ambiente real:** validados no Supabase local (as mesmas migrações da nuvem) com o motor local, pelos 102 testes de integração e pelo roteiro do X2 em [`docs/capturas/`](capturas/README.md). Nada disso rodou contra o projeto da nuvem, de propósito, para não escrever no banco compartilhado.

## Feedback da aula 04 (protótipo)

Conferido item a item em 16/12/2026:
- **Alternativas lado a lado:** atendido. O protótipo mostra as Versões A e B em duas colunas, com a A marcada como decisão adotada, ao abrir `docs/prototipo/index.html?comparacao=ab` (conferido no Chrome).
- **Estado de carregamento:** resolvido no código, e não no protótipo. O PRD dizia que o protótipo "passa a representar essas esperas", mas o protótipo não tem nenhum estado de carregamento; o texto foi corrigido para registrar onde cada estado está na aplicação.
- **README com status atual e PRD apontando para o protótipo:** atendidos. O status do README da pasta da dupla foi atualizado para 16/12.
- **Protótipo congelado:** registrado no PRD que ele é referência histórica e que, onde divergem, as telas reais mandam.

## Checklist do laboratório

- [x] Todos os testes passam, e a saída está abaixo.
- [x] Cada critério de aceite tem teste: os 63, depois dos dois testes novos desta revisão.
- [x] Nenhum teste foi afrouxado ou apagado: nenhum arquivo de teste foi apagado no histórico. Na revisão final, `tests/ui/filtros.test.tsx` e `tests/ui/fornecedor.test.tsx` só passaram a receber o `resultado` dentro do próprio convite, com as mesmas contagens e asserções.
- [x] Não há código fora do escopo do PRD: o revisor do frontend não achou violação das regras do `AGENTS.md`.
- [x] O README permite rodar em menos de cinco minutos: o `README.md` da pasta da dupla (escrito pela Julia, X4) resume o projeto em Diátaxis, e o `projeto-final/README.md` traz o tutorial completo no modo stub (`npm install` e `npm run dev`, sem chaves), conferido no navegador seguindo os passos escritos.
- [x] Commits em Conventional Commits: só os dois commits iniciais do repositório do curso fogem do padrão.
- [x] Este relatório lista mais de três decisões contra o agente ou corrigidas.

## Evidência

```
$ .venv/bin/python -m pytest -q
152 passed in 1.69s

$ npm test            # servidor + telas
 Test Files  27 passed (27)
      Tests  202 passed | 1 skipped (203)   # o pulado compara o valor dos segredos e só roda com eles no ambiente (rodado à parte: 12 de 12)

$ npm run test:integracao   # Supabase local: RLS, ações reais, encerramento com o motor
 Test Files  11 passed (11)
      Tests  102 passed (102)

$ npm run lint && npm run build
(sem avisos; build ok)
```
