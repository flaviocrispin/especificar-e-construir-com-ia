# Revisão — Desapega Aí (listagem de produtos)

Registro das decisões em que a dupla revisou, corrigiu ou rejeitou o que o agente produziu.
Spec: [spec.md](spec.md) ·
Testes: [`tests/test_listagem.py`](../tests/test_listagem.py)

## Rejeitado

- **Organização do MVP proposta no feedback da Aula 04** ([feedback-aula-04.md](../feedback-aula-04.md),
  atualização de 15/12/2026). A sugestão era manter um único PRD (v2.2) em duas camadas, MVP
  (US01 a US14) e visão (Fase 2), e marcar as telas da Fase 2 com um selo no mesmo protótipo,
  criando uma prancheta "Fluxo MVP". Rejeitamos: separamos cada versão em pastas próprias,
  `MVP 1.0/` e `MVP 2.0/`, cada uma com seu PRD, suas specs e seu protótipo (commit `7402ada`).
- **Botão de WhatsApp para falar com o anunciante.** O agente sugeriu um botão de WhatsApp para
  o interessado falar com o anunciante. Nós discordamos e deixamos o contato para o futuro,
  porque queríamos um MVP pequeno, que desse para construir e testar no prazo. O custo é que o
  usuário encontra o produto, mas ainda não consegue fechar a negociação. Se fôssemos refazer,
  reavaliaríamos esse ponto, porque um botão simples já completaria o fluxo. A decisão está
  registrada na Q39 do [PRD](PRD_v1.0.md) (seção 2.3 e tabela de questões) e na INV-12 do
  [TechDesign](TechDesign_1.0.md); a INV-09 e a CS15 já impedem o WhatsApp no card.
- **Regra para doação com preço anterior** (`test_cs12_doacao_nao_mostra_preco_anterior`). O
  agente exigiu que um produto para doação nunca exibisse preço riscado, mesmo que houvesse um
  preço anterior salvo. Rejeitamos essa exigência adicional porque a CS12 define o que deve
  aparecer para uma doação ("Doação" no lugar do preço), mas deixa em aberto o caso de um
  anúncio que já teve preço. Preferimos manter o teste focado no comportamento definido até a
  dupla decidir como esse histórico deve aparecer. O teste passou a se chamar
  `test_cs12_doacao_mostra_doacao_no_lugar_do_preco` e só confere que o card mostra "Doação".
  Decisão final (17/12/2026): não voltamos com a exigência. A INV-04 do
  [TechDesign](TechDesign_1.0.md) diz que doação não tem preço, e o plano (seção 1.1) guarda os
  dois campos de preço como `null` na doação. Então, com dados válidos, esse caso não acontece.
  Além disso, o código só mostra o preço anterior quando existe um preço atual.
- **Menu da conta do MVP 2.0 na tela do MVP 1.0 (17/12/2026).** Pedimos que a página "Achados"
  mostrasse o visual do protótipo. O agente copiou o topo do protótipo completo, com sino de
  notificações, carrinho e um menu com "Meu perfil", "Mensagens" e "Sair". Nada disso existe no
  MVP 1.0. Rejeitamos: o topo voltou a ser o do protótipo do MVP 1.0, só com "Achados",
  "Favoritos" e o menu com "Meus pedidos" e "Meus anúncios".

### Do protótipo e dos documentos (antes do código)

- **PRD v2.1 com escopo ampliado.** Ao alinhar o PRD ao protótipo, o agente acrescentou as
  histórias US30 a US34: perguntas pendentes, ordenação por relevância, distância, data e preço
  (US31), conversa depois do pedido, menu do topo e sininho de notificações. Também levou o
  TechDesign e uma spec do produto inteiro para esse escopo. Rejeitamos esse escopo para o
  laboratório: seguindo o feedback, cortamos para uma funcionalidade só, a listagem. A ordenação
  e o resto ficaram como Fase 2, no `MVP 2.0/`, e o PRD v2.1 ficou só no histórico do git (ver o
  `CLAUDE.md`).
- **Cópias de segurança no repositório.** Antes de cada mudança grande no protótipo, o agente
  criava pastas `backup_antes_*` dentro do projeto. Rejeitamos: o repositório só precisa do HTML
  e das pranchetas do protótipo, e o histórico do git já guarda as versões anteriores. As pastas
  foram apagadas.
- **Aba "Respondidas" nas perguntas.** Em "Meus anúncios", o agente fez duas abas: pendentes e
  respondidas. Rejeitamos a segunda, porque o anunciante só precisa ver o que falta responder, e a
  resposta já aparece no próprio anúncio. Ficou só a lista de pendentes, com um resumo do anúncio
  em cada pergunta.

## Corrigido

- **Local dos testes.** O agente criou `amanda-e-camilla/app/tests/test_listagem.py`, como
  previa o plano. Movemos para `MVP 1.0/tests/test_listagem.py` porque cada versão tem a própria
  pasta, com documentos, protótipo e código (commit `7402ada`). Uma pasta `app/` solta ficaria
  fora dessa organização, e não daria para saber a qual versão ela pertence.
  Consequência: o código da fase verde fica em `MVP 1.0/desapega/`, e não em `app/desapega/`.
  O plano e o `task.md` foram atualizados para `MVP 1.0/` e para um único `test_listagem.py`.
- **Quantidade de testes.** O `task.md` previa cerca de 40 testes, em 22 tarefas. Pedimos ao
  agente só os testes de lógica mais importantes: ficaram 12 funções de teste, ligadas aos
  critérios CS01 a CS20 e às invariantes INV-07, INV-09 e INV-14. Motivo: viabilidade de
  tempo do projeto; os 40 testes não caberiam no prazo. O plano e o `task.md` registram
  essa redução, e a lista de testes de cada tarefa ficou só como referência.
- **Testes da leitura do arquivo, da API e da tela (16/12/2026).** Ao construir essas camadas
  (T09 a T21), o agente escreveu testes para cada uma, chegando a 56 casos. Primeiro reunimos
  e cortamos esses testes (ficaram 43). Depois, por questão de tempo e por recomendação do
  professor, mantivemos só os testes da listagem (`test_listagem.py`, 19 casos). Os testes das
  outras camadas ficam como trabalho futuro, listados no README ("O que fica para depois"), e
  continuam no histórico do git. A tela é verificada pelo roteiro manual (`tests/roteiro-tela.md`).
- **Login simulado só para a demonstração.** Como o login é de outra spec, o agente propôs uma
  opção `--demo-logado`, marcada como `[SUPOSIÇÃO - VALIDAR]`: sem ela, a aplicação abria com
  ninguém logado e "Achados" ficava inacessível. Mudamos a regra: no MVP, a aplicação considera
  a pessoa logada por padrão, para permitir o fluxo completo (vitrine e "Achados"). A opção virou
  `--sem-login`, que mostra o CS08. A decisão foi registrada na spec 1.2, seção 6 (commit
  `c5b82dc`). O servidor continua negando "Achados" quando não recebe usuário, então o CS08 vale.
- **Mensagens de erro criadas pelo agente.** Ao construir a API, o agente escreveu "Não
  autorizado." (401), "Categoria inválida." (400) e "Erro interno." (500), textos que não estavam
  na spec. O `CLAUDE.md` (6.4) proíbe o agente de criar mensagens fora dos documentos. Em vez de
  remover as mensagens, nós as acrescentamos à spec 1.2, seção 6, como mensagens que não aparecem
  na tela (commit `c5b82dc`).
- **Plano e tarefas descrevendo o que não foi feito.** Depois da construção, o plano ainda
  prometia `.python-version` e `requirements-dev.txt`, e o `task.md` listava testes que tinham
  sido retirados. Atualizamos os dois para o estado real, com uma seção "Situação da
  implementação" e a rastreabilidade critério → teste → roteiro → futuro no `task.md` (commit
  `c910d9f`).
- **Textos criados pelo agente na prévia visual (17/12/2026).** No menu da conta, o agente
  escreveu "Você entrou no Desapega Aí", texto que não está no PRD nem nos protótipos. O
  `CLAUDE.md` (6.4) proíbe isso. Removemos o texto e ficou só "Minha conta", o rótulo do menu no
  protótipo. O selo "Baixou!", que aparece quando o desconto não pode ser calculado, também foi
  criado pelo agente. Mantivemos, mas o registramos na lista "Textos da prévia visual" do
  `CLAUDE.md`, que passou a ser a lista dos únicos textos permitidos na prévia.
- **"Sugeridos pra você" acima da lista completa (17/12/2026).** O agente pôs o título "Sugeridos
  pra você — Com base no que você viu e comprou" em cima da lista de "Achados". O título era
  falso: a lista mostra todos os produtos (CS07), e a US18 está na Fase 2, sem critério de sugestão
  definido (Q27). Corrigimos: voltou o título do protótipo do MVP 1.0, "Tudo o que está
  disponível", e a US18 continua na Fase 2.
- **Medidas escritas à mão no CSS (17/12/2026).** Ao copiar o visual do protótipo, o agente
  escreveu espaços e raios em pixels (`12px`, `24px`), embora existam tokens para eles. O
  TechDesign proíbe escrever direto o que os tokens cobrem. Trocamos 19 valores pelos tokens
  (`--space-*` e `--radius-*`).
- **Produtos lidos duas vezes pelo leitor de tela (17/12/2026).** A faixa "Imperdíveis" repete
  produtos que já estão na lista principal. Corrigimos: a faixa ficou fora do leitor de tela e
  do Tab (`aria-hidden`), e continua funcionando com o mouse.
- **Links para a pasta `MVP 2.0/` (17/12/2026).** Tiramos a pasta do repositório, para que a
  entrega tenha só o MVP 1.0. README, `CLAUDE.md`, PRD_v1.0, TechDesign 1.0 e o README do
  protótipo ainda apontavam para arquivos dela. Corrigimos os links: eles dizem que o MVP 2.0
  está só no histórico do git, até o commit `1a6935f`.
- **Link "Ver todos" na vitrine (17/12/2026).** Ao aplicar o visual do protótipo, entrou na
  vitrine o link "Ver todos", que a spec (seção 5) tinha retirado do MVP 1.0. A vitrine só aparece
  para quem não fez login, e o link levaria essa pessoa ao login, que não faz parte do MVP.
  "Achados" é a página principal de quem está dentro. Removemos o link.
- **Pasta `MVP 1.0/` desfeita (17/12/2026).** Sem o MVP 2.0, a pasta `MVP 1.0/` deixou de
  separar versões, e o espaço no nome obrigava a usar aspas nos comandos, como o professor
  apontou. Subimos o conteúdo para `amanda-e-camilla/` e apagamos o README interno do protótipo.
  Os caminhos atuais foram corrigidos nos documentos. As entradas mais antigas deste arquivo
  citam `MVP 1.0/` porque descrevem como era na época.

### Do protótipo e dos documentos (antes do código)

- **Motivos inventados nas comparações.** Ao marcar a alternativa escolhida em cada uma das 9
  pranchetas de comparação (anúncio, região e busca, opções A, B e C), o agente justificou as
  não escolhidas com resultados de teste com usuários que nunca fizemos. Corrigimos: os textos
  passaram a dizer só qual opção ficou no protótipo final, sem dados inventados.
- **Marca ✓ em todas as opções de "Ordenar".** A marca devia aparecer só na opção escolhida,
  mas aparecia em todas. A causa: a condição recebia o texto `'false'`, que conta como
  verdadeiro. Corrigimos passando um valor verdadeiro ou falso de fato, nos dois lugares em que
  o menu aparece (busca e favoritos).
- **Etiquetas de comprador e vendedor nas perguntas.** Pedimos que ficasse claro quem é quem nas
  perguntas do produto, e o agente pôs etiquetas coloridas em cada linha. Ficou chamativo demais:
  tiramos as etiquetas e mantivemos a mini foto de perfil, com "· vendedor(a)" em cinza ao lado
  do nome de quem anuncia.
- **`spec.md` apagado.** O feedback da Aula 04 apontou que o `docs/spec.md` estava vazio e
  deixava duas opções: apagar ou preencher. O agente apagou. Questionamos, porque as próximas
  aulas usam a spec, e pedimos para preencher. Depois, com o corte de escopo, a spec passou a
  cobrir só a listagem ([spec.md](spec.md)).

## Aceito com ressalva

- **Nome do arquivo de testes.** Pedimos um `tests.py`. O agente avisou que o pytest só
  encontra sozinho arquivos `test_*.py` ou `*_test.py`, e que um `tests.py` seria ignorado
  sem erro. Aceitamos `test_listagem.py`.
- **Categoria inválida gera erro** (`test_vitrine_categoria_invalida_gera_erro`). O agente propôs que a vitrine lançasse `ValueError` ao
  receber "Carros", categoria que não existe no catálogo. No início, rejeitamos a exigência,
  porque a spec não definia como tratar uma categoria desconhecida. Com a API, a categoria passou
  a chegar pela URL, e a spec 1.2 (seção 6) definiu a mensagem "Categoria inválida.". Por isso,
  aceitamos a regra: o domínio lança o erro e a API responde 400 com essa mensagem. Ressalvas: na
  tela, as categorias são botões fixos, então a pessoa nunca vê esse erro; e o teste da resposta
  400 da API ficou como trabalho futuro.
- **Variação A do plano: API JSON + página com JavaScript puro** (commit `4ded7bb`). O
  feedback do professor pediu uma stack mais leve que React, Express e PostgreSQL. O agente
  propôs duas variações em Python, com arquivo JSON e pytest, e recomendou a A, a única que cumpre
  a spec sem mudá-la (CS19 e CS22). Aceitamos. Ressalva: o pytest não roda JavaScript, então os
  critérios de tela (CS06, CS09, CS19, CS22 a CS24) não têm teste automático e são verificados
  pelo roteiro manual. A variação B teria mais testes automáticos, mas exigiria mudar a spec.
- **Cobertura da tela só por roteiro manual** (`tests/roteiro-tela.md`). A cobertura da
  interface é feita por um roteiro de testes manuais, executado em 17/12/2026 pela pessoa da
  dupla que não escreveu o código (`task.md`, T21). Aceitamos com ressalva: ainda não há testes
  automatizados para a tela, porque o pytest não roda JavaScript e uma ferramenta de navegador
  seria uma dependência nova. O roteiro precisa ser repetido a cada mudança na tela. Quando uma
  ferramenta de navegador for aceita, cada linha do roteiro deve virar um teste automático.
- **Páginas que ainda não existem.** "Achados" sem login redireciona para `/entrar`, e o card de
  "Achados" leva a `/produto/<id>`, como pedem o plano e o CS09. As duas páginas são de outras
  specs e, por enquanto, respondem "Não encontrado". Aceitamos, porque construí-las sairia do
  escopo do laboratório (só a listagem).
- **Frete do protótipo é só uma simulação.** No protótipo do MVP 2.0, o agente calculou o frete
  pelo primeiro dígito do CEP (mesma região ou não). Mantivemos, porque bastava para testar o
  fluxo de compra. Ressalva: o valor não é real, e o TechDesign 2.0 propõe outro cálculo,
  pela distância. A mensagem "Não encontramos esse CEP." existe só no TechDesign, não no
  protótipo.
- **`descricao` como campo proibido no card** (`test_inv09_cs15_card_sem_dados_do_anunciante`).
  A CS15 só proíbe e-mail, WhatsApp e CEP, mas o agente acrescentou `descricao` e
  `anunciante_id` à lista do teste. Mantivemos os dois. A seção 7 da [spec](spec.md) diz que o
  card mostra só foto, nome, preço, condição, categoria, bairro e cidade, e que o nome de quem
  anunciou não aparece. O plano (seção 2) monta o card com uma lista permitida de campos, sem
  `anunciante_id`. A descrição fica para a página do produto, que é de outra spec. Ressalva:
  a descrição não é um dado privado. O teste junta duas regras, a CS15 (dados privados) e a
  lista de campos da seção 7.
- **CS23 conferido sem leitor de tela** (`tests/roteiro-tela.md`, linha 8). O roteiro pedia o
  Narrador ou o NVDA, que são do Windows. Na execução (17/12/2026, Chrome no Linux), trocamos o
  leitor de tela pelo painel de acessibilidade do Chrome: ele mostra que o aviso é uma região
  viva (`role="status"`, `aria-live="polite"`) e que as três mensagens aparecem nele. Ressalva:
  isso prova que a página avisa o leitor de tela, mas não que ele leu a mensagem em voz alta. O
  teste com um leitor de verdade fica como trabalho futuro.
- **Prévia visual na página "Achados" (17/12/2026).** Quisemos que "Achados" já tivesse a cara
  do protótipo: "Favoritos", o menu da conta, a busca, os filtros e o coração dos cards aparecem,
  mas não funcionam. O coração muda de cor e nada é salvo. Aceitamos com ressalva: a Constituição
  (princípio 5) diz que o que está fora do escopo da spec não deve ser implementado. Por isso,
  nada disso tem regra de negócio, e cada parte está listada na spec 1.4 (seção 5.1), com a spec
  em que será construída.
- **"Imperdíveis" (US17) trazida para o MVP (17/12/2026).** A faixa "Imperdíveis pra você", com
  carrossel e régua do coração, veio do protótipo completo. O feedback da Aula 04 permite incluir
  no máximo uma história da Fase 2. Escolhemos a US17, porque a faixa já estava quase pronta e
  depende só dos favoritos (US16, que já é MVP). Revisamos o PRD_v1.0: a US17 entrou na
  funcionalidade 9 (Favoritos). Ressalvas: a faixa mostra os produtos que baixaram de preço, e
  não só os favoritos, porque os favoritos ainda não existem; e ela só funciona de verdade depois
  da spec de favoritos e da sua própria spec.
- **Página inicial com login leva para "Achados" (17/12/2026).** Pedimos que, ao abrir o
  `localhost`, a aplicação já entrasse em "Achados". O agente fez `GET /` responder `303` para
  `/achados` quando há pessoa logada. Aceitamos e registramos na spec 1.4 (seções 2 e 6) e no
  plano (seção 3.2). Ressalva: no modo padrão, que considera a pessoa logada, a vitrine só
  aparece com `--sem-login`. A tela mudou depois da execução do roteiro manual, então ele
  precisa ser executado de novo, e a spec 1.4 aguarda a aprovação de Amanda.

### O que ficou sem teste automático

- Só a lógica da listagem tem teste automático. A leitura do arquivo JSON (CS18 e CS21), a API
  (CS07, CS08 e INV-09 nas respostas) e a tela (CS06, CS09, CS19 a CS24) ficam como trabalho
  futuro (ver "Corrigido"). Enquanto isso, a tela é verificada pelo roteiro manual.

## Evidência

### Fase vermelha: testes escritos antes do código (16/12/2026)

Comando rodado dentro de `MVP 1.0/`. Falha esperada: o pacote `desapega` ainda não existe.

```
$ python -m pytest -q
    from desapega.dominio.listagem import achados, formatar_preco, para_card, vitrine
E   ModuleNotFoundError: No module named 'desapega'
=========================== short test summary info ===========================
ERROR tests/test_listagem.py
!!!!!!!!!!!!!!!!!!! Interrupted: 1 error during collection !!!!!!!!!!!!!!!!!!!!
1 error in 0.19s
```

### Fase verde: depois do código (16/12/2026)

Comando rodado dentro de `MVP 1.0/`, com o pacote `desapega` implementado.

```
$ python -m pytest -q
...................                                                      [100%]
19 passed in 0.03s
```

### Depois das mudanças na tela (17/12/2026)

Comando rodado dentro de `MVP 1.0/`, depois da prévia visual, da revisão do PRD e do
redirecionamento da página inicial. Nenhuma regra da listagem mudou.

```
$ python -m pytest -q
...................                                                      [100%]
19 passed in 0.04s
```

### Conferência dos valores esperados (17/12/2026)

Os valores esperados destes testes foram calculados de novo à mão, a partir da spec, sem olhar a
saída das funções. Conferido por Amanda e Camilla em 17/12/2026.

- **CS01 e CS03** (`test_cs01_cs03_vitrine_mostra_os_8_mais_recentes_de_qualquer_data`): há 10
  anúncios, publicados entre 10 e 19 dias atrás, todos com mais de uma semana. Do mais novo ao
  mais antigo, os 8 primeiros são os de 10, 11, 12, 13, 14, 15, 16 e 17 dias. Os de 18 e 19
  dias ficam de fora. **Ok.**
- **CS04** (`test_cs04_categoria_filtra_antes_de_cortar_em_8`): os 8 de "Casa" têm de 0 a 7
  dias, e o livro tem 30. Em "Tudo", os 8 de "Casa" ocupam a vitrine e o livro, o 9º, fica de
  fora. Em "Livros", primeiro filtra a categoria e depois corta em 8. Assim, sobra só o livro.
  **Ok.**
- **INV-14 e CS17** (`test_inv14_cs17_mais_recente_primeiro_e_desempate_por_id`): por data,
  `a-0002` e `a-0003` têm 2 dias, `quatro` tem 4, `voltou` tem 5 e `seis` tem 6. No empate de 2
  dias, o id maior vem antes, então `a-0003` fica antes de `a-0002`. `voltou` fica na posição
  da data original, entre 4 e 6 dias. Ordem: `a-0003, a-0002, quatro, voltou, seis`. **Ok.**
