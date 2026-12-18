# Revisão — Desapega Aí (listagem de produtos)

Registro das decisões em que a dupla revisou, corrigiu ou rejeitou o que o agente produziu.
Spec: [spec.md](spec.md) ·
Testes: [`tests/test_listagem.py`](../tests/test_listagem.py) ·
Roteiro da tela: [`tests/roteiro-tela.md`](../tests/roteiro-tela.md)

O repositório tem só o MVP: o [PRD](PRD.md), com o que é da Fase 2 marcado nele, a spec, o
protótipo do MVP e o código da listagem. O protótipo completo, com as telas da Fase 2, está só no
histórico do git. Este arquivo registra as
decisões que valem para o que está no repositório hoje.

## Rejeitado

- **Organização do MVP proposta no feedback da Aula 04** ([feedback-aula-04.md](../feedback-aula-04.md),
  atualização de 15/12/2026). A sugestão era manter um único PRD (v2.2) em duas camadas, MVP
  (US01 a US14) e visão (Fase 2), e marcar as telas da Fase 2 com um selo no mesmo protótipo,
  criando uma prancheta "Fluxo MVP". Rejeitamos o PRD v2.2 e o selo. Ficou um PRD só do MVP,
  com os itens da Fase 2 marcados dentro dele, e um protótipo só com as telas do MVP, sem selo.
  A vitrine "Achados da semana" do Fluxo 1, que foi para a Fase 2, ficou no protótipo como
  visão por um tempo e saiu dele em 17/12/2026 (ver "Vitrine pública para visitantes", abaixo).
- **Botão de WhatsApp para falar com o anunciante.** O agente sugeriu um botão de WhatsApp para
  o interessado falar com o anunciante. Nós discordamos e deixamos o contato para o futuro,
  porque queríamos um MVP pequeno, que desse para construir e testar no prazo. O custo é que o
  usuário encontra o produto, mas ainda não consegue fechar a negociação. Se fôssemos refazer,
  reavaliaríamos esse ponto, porque um botão simples já completaria o fluxo. A decisão está
  registrada na Q39 do [PRD](PRD.md) (seção 2.3 e tabela de questões) e na INV-12 do
  [TechDesign](TechDesign.md); a INV-09 e a CS16 já impedem o WhatsApp no card.
- **Regra para doação com preço anterior** (`test_cs13_doacao_nao_mostra_preco_anterior`). O
  agente exigiu que um produto para doação nunca exibisse preço riscado, mesmo que houvesse um
  preço anterior salvo. Rejeitamos essa exigência adicional porque a CS13 define o que deve
  aparecer para uma doação ("Doação" no lugar do preço), mas deixa em aberto o caso de um
  anúncio que já teve preço. Preferimos manter o teste focado no comportamento definido até a
  dupla decidir como esse histórico deve aparecer. O teste passou a se chamar
  `test_cs13_doacao_mostra_doacao_no_lugar_do_preco` e só confere que o card mostra "Doação".
  Decisão final (17/12/2026): não voltamos com a exigência. A INV-04 do
  [TechDesign](TechDesign.md) diz que doação não tem preço, e o plano (seção 1.1) guarda os
  dois campos de preço como `null` na doação. Então, com dados válidos, esse caso não acontece.
  Além disso, o código só mostra o preço anterior quando existe um preço atual.
- **Topo da Fase 2 na tela do MVP (17/12/2026).** Pedimos que a página "Achados" mostrasse o
  visual do protótipo. O agente copiou o topo do protótipo completo, com sino de notificações,
  carrinho e um menu com "Meu perfil", "Mensagens" e "Sair". Nada disso existe no MVP.
  Rejeitamos: o topo voltou a ser o do protótipo do MVP, só com "Achados",
  "Favoritos" e o menu com "Meus pedidos" e "Meus anúncios".
- **Vitrine pública para visitantes (17/12/2026).** O agente construiu a página inicial como uma
  vitrine pública, "Achados da semana", com os 8 produtos mais recentes e filtro por categoria
  para quem não fez login, como pediam o protótipo (Fluxo 1) e o PRD na época (RN45). Rejeitamos:
  para nós, essa página era dispensável, e a listagem deveria existir só para quem fez login.
  Sem login, a página inicial e "Achados" levam para o login (INV-10), e o filtro por categoria
  foi para o botão "Filtros" de "Achados". Revisamos o PRD: a vitrine (RF-DES-01 e RN45) passou
  para a Fase 2. No começo, ela ficou no protótipo como visão. Depois, no mesmo dia, saiu também
  do protótipo, que passou a ser igual à tela construída (commit `f96c9dd`): sem login, "Achados"
  leva ao login.
- **Busca e filtros nesta spec (17/12/2026).** Perguntamos se a filtragem podia entrar na spec,
  e o agente acrescentou a busca e os filtros à spec e ao código. Rejeitamos e descartamos as
  mudanças: a busca (US10) e a filtragem (US11) são funcionalidades a mais, que pedem specs
  próprias. Desta spec, só entrou depois o filtro por categoria, no grupo "Tipo" do botão
  "Filtros".

### Do protótipo e dos documentos (antes do código)

- **PRD v2.1 com escopo ampliado.** Ao alinhar o PRD ao protótipo, o agente acrescentou as
  histórias US30 a US34: perguntas pendentes, ordenação por relevância, distância, data e preço
  (US31), conversa depois do pedido, menu do topo e sininho de notificações. Também levou o
  TechDesign e uma spec do produto inteiro para esse escopo. Rejeitamos esse escopo para o
  laboratório: seguindo o feedback, cortamos para uma funcionalidade só, a listagem. A ordenação
  e o resto ficaram como Fase 2. O PRD v2.1 ficou só no histórico do git, e o `CLAUDE.md` proíbe
  usá-lo como fonte de escopo.
- **Cópias de segurança no repositório.** Antes de cada mudança grande no protótipo, o agente
  criava pastas `backup_antes_*` dentro do projeto. Rejeitamos: o repositório só precisa do HTML
  e das pranchetas do protótipo, e o histórico do git já guarda as versões anteriores. As pastas
  foram apagadas.

## Corrigido

- **Local dos testes.** O agente criou `app/tests/test_listagem.py`, com o código em
  `app/desapega/`, como previa o plano. Uma pasta `app/` solta ficava separada dos documentos e do
  protótipo da mesma versão. Corrigimos: os testes ficam em `tests/` e o código em `desapega/`,
  direto em `amanda-e-camilla/`, num único `test_listagem.py`. O plano e o `task.md` usam esses
  caminhos.
- **Quantidade de testes.** O `task.md` previa cerca de 40 testes, nas tarefas T01 a T22. Pedimos ao
  agente só os testes de lógica mais importantes: ficaram **10 funções de teste, com 17 casos**,
  ligadas aos critérios CS01, CS04, CS08, CS11 a CS18 e CS21 e às invariantes INV-07, INV-09 e
  INV-14. Motivo: viabilidade de tempo do projeto; os 40 testes não caberiam no prazo. O plano e
  o `task.md` registram essa redução, e a lista de testes de cada tarefa ficou só como
  referência.
- **Testes da leitura do arquivo, da API e da tela (16/12/2026).** Ao construir essas camadas
  (T09 a T21), o agente escreveu testes para cada uma, chegando a 56 casos. Primeiro reunimos
  e cortamos esses testes (ficaram 43). Depois, por questão de tempo e por recomendação do
  professor, mantivemos só os testes da listagem (`test_listagem.py`, 17 casos). Os testes das
  outras camadas ficam como trabalho futuro, listados no README ("O que fica para depois"), e
  continuam no histórico do git. A tela é verificada pelo roteiro manual (`tests/roteiro-tela.md`).
- **Login simulado só para a demonstração.** Como o login é de outra spec, o agente propôs uma
  opção `--demo-logado`, marcada como `[SUPOSIÇÃO - VALIDAR]`: sem ela, a aplicação abria com
  ninguém logado e "Achados" ficava inacessível. Mudamos a regra: no MVP, a aplicação considera
  a pessoa logada por padrão, para permitir o fluxo completo de "Achados". A opção virou
  `--sem-login`, que mostra o CS02. A decisão foi registrada na spec, seção 6 (commit
  `c5b82dc`). O servidor continua negando "Achados" quando não recebe usuário, então o CS02 vale.
- **Mensagens de erro criadas pelo agente.** Ao construir a API, o agente escreveu "Não
  autorizado." (401), "Categoria inválida." (400) e "Erro interno." (500), textos que não estavam
  na spec. O `CLAUDE.md` (6.4) proíbe o agente de criar mensagens fora dos documentos. Em vez de
  remover as mensagens, nós as acrescentamos à spec, seção 6, como mensagens que não aparecem
  na tela (commit `c5b82dc`).
- **Plano e tarefas descrevendo o que não foi feito.** Depois da construção, o plano ainda
  prometia `.python-version` e `requirements-dev.txt`, e o `task.md` listava testes que tinham
  sido retirados. Atualizamos os dois para o estado real, com uma seção "Situação da
  implementação" no `task.md` (commit `c910d9f`). A rastreabilidade critério → tarefa → teste →
  roteiro ficou só na [spec, seção 11](spec.md#11-rastreabilidade), para não haver duas cópias.
- **Textos criados pelo agente na prévia visual (17/12/2026).** No menu da conta, o agente
  escreveu "Você entrou no Desapega Aí", texto que não está no PRD nem nos protótipos. O
  `CLAUDE.md` (6.4) proíbe isso. Removemos o texto e ficou só "Minha conta", o rótulo do menu no
  protótipo. O selo "Baixou!", que aparece quando o desconto não pode ser calculado, também foi
  criado pelo agente. Mantivemos, mas o registramos na lista "Textos da prévia visual" do
  `CLAUDE.md`, que passou a ser a lista dos únicos textos permitidos na prévia.
- **"Sugeridos pra você" acima da lista completa (17/12/2026).** O agente pôs o título "Sugeridos
  pra você — Com base no que você viu e comprou" em cima da lista de "Achados". O título era
  falso: a lista mostra todos os produtos (CS01), e a US18 está na Fase 2, sem critério de sugestão
  definido (Q27). Corrigimos: voltou o título do protótipo do MVP, "Tudo o que está
  disponível", e a US18 continua na Fase 2.
- **Medidas escritas à mão no CSS (17/12/2026).** Ao copiar o visual do protótipo, o agente
  escreveu espaços e raios em pixels (`12px`, `24px`), embora existam tokens para eles. O
  TechDesign proíbe escrever direto o que os tokens cobrem. Trocamos 19 valores pelos tokens
  (`--space-*` e `--radius-*`).
- **Produtos lidos duas vezes pelo leitor de tela (17/12/2026).** A faixa "Imperdíveis" repete
  produtos que já estão na lista principal. Corrigimos: a faixa ficou fora do leitor de tela e
  do Tab (`aria-hidden`), e continua funcionando com o mouse.
- **Duas cópias dos tokens (17/12/2026).** Para a tela ficar com o visual do protótipo, o agente
  copiou o `tokens.css` do design system para `desapega/web/estatico/`. O feedback da Aula 04
  pediu uma única cópia dos tokens. Corrigimos: apagamos a cópia do app, e o servidor entrega
  `/estatico/tokens.css` direto de `prototipo/artefatos/ds/desapegaai/tokens.css`. Uma mudança
  nos tokens do protótipo passa a valer no app sem copiar nada.
- **Régua do coração travando (17/12/2026).** Ao trazer a faixa "Imperdíveis" do protótipo, o
  agente copiou o visual da régua, mas não a animação. A bolinha pulava direto para cada
  posição, o coração parava torto e, ao arrastar, a faixa grudava em cada card. Corrigimos com a
  lógica do protótipo: a régua segue a rolagem com suavização, o coração gira enquanto a faixa
  anda e termina em pé, e o encaixe nos cards fica desligado durante o arraste.

### Do protótipo e dos documentos (antes do código)

- **Motivos inventados nas comparações.** Ao marcar a alternativa escolhida em cada prancheta de
  comparação (hoje, as 6 do protótipo do MVP: anúncio e busca, opções A, B e C), o agente justificou as
  não escolhidas com resultados de teste com usuários que nunca fizemos. Corrigimos: os textos
  passaram a dizer só qual opção ficou no protótipo final, sem dados inventados.
- **`spec.md` apagado.** O feedback da Aula 04 apontou que o `docs/spec.md` estava vazio e
  deixava duas opções: apagar ou preencher. O agente apagou. Questionamos, porque as próximas
  aulas usam a spec, e pedimos para preencher. Depois, com o corte de escopo, a spec passou a
  cobrir só a listagem ([spec.md](spec.md)).

## Aceito com ressalva

- **Nome do arquivo de testes.** Pedimos um `tests.py`. O agente avisou que o pytest só
  encontra sozinho arquivos `test_*.py` ou `*_test.py`, e que um `tests.py` seria ignorado
  sem erro. Aceitamos `test_listagem.py`.
- **Categoria inválida gera erro** (`test_achados_categoria_invalida_gera_erro`). O agente
  propôs que a listagem lançasse `ValueError` ao receber "Carros", categoria que não existe no
  catálogo. No início, rejeitamos a exigência, porque a spec não definia como tratar uma
  categoria desconhecida. Com a API, a categoria passou a chegar pela URL, e a spec (seção 6)
  definiu a mensagem "Categoria inválida.". Por isso, aceitamos a regra: o domínio lança o erro e
  a API responde 400 com essa mensagem. Ressalvas: na tela, as categorias são botões fixos do
  menu "Filtros", então a pessoa nunca vê esse erro; e o teste da resposta 400 da API ficou como
  trabalho futuro.
- **Variação A do plano: API JSON + página com JavaScript puro** (commit `4ded7bb`). O
  feedback do professor pediu uma stack mais leve que React, Express e PostgreSQL. O agente
  propôs duas variações em Python, com arquivo JSON e pytest, e recomendou a A, a única que cumpre
  a spec sem mudá-la (CS20 e CS23). Aceitamos. Ressalva: o pytest não roda JavaScript, então os
  critérios de tela (CS02, CS03, CS05 a CS11 e CS20 a CS25) não têm teste automático e são
  verificados pelo roteiro manual. A variação B teria mais testes automáticos, mas exigiria mudar
  a spec.
- **Cobertura da tela só por roteiro manual** (`tests/roteiro-tela.md`). A cobertura da
  interface é feita por um roteiro de testes manuais, que a pessoa da dupla que não escreveu o
  código executa (`task.md`, T21). Aceitamos com ressalva: ainda não há testes automatizados para
  a tela, porque o pytest não roda JavaScript e uma ferramenta de navegador seria uma dependência
  nova. O roteiro precisa ser repetido a cada mudança na tela. Quando uma
  ferramenta de navegador for aceita, cada linha do roteiro deve virar um teste automático.
- **Roteiro executado pelo agente (17/12/2026).** A pedido de Camilla, o agente executou o
  roteiro no Chrome, e as 15 linhas passaram (registro no fim do roteiro). Aceitamos com
  ressalvas: isso não cumpria a T21, porque o agente não é a pessoa da dupla que não escreveu o
  código. Em 18/12/2026, Amanda executou o roteiro, e as 15 linhas passaram, o que cumpre a T21;
  o carregando (linha 10) foi visto atrasando
  a resposta pelo console, e não com o "3G lento"; e os servidores rodaram nas portas 8780 a 8782,
  e não na 8000. O agente também notou que, sem nenhum produto, a faixa "Imperdíveis" aparece com
  o título e sem cards. Isso não é critério da spec e fica registrado aqui para a dupla decidir.
- **Páginas que ainda não existem.** "Achados" sem login redireciona para `/entrar`, e o card de
  "Achados" leva a `/produto/<id>`, como pedem o plano e o CS03. As duas páginas são de outras
  specs e, por enquanto, respondem "Não encontrado". Aceitamos, porque construí-las sairia do
  escopo do laboratório (só a listagem).
- **`descricao` como campo proibido no card** (`test_inv09_cs16_card_sem_dados_do_anunciante`).
  A CS16 só proíbe e-mail, WhatsApp e CEP, mas o agente acrescentou `descricao` e
  `anunciante_id` à lista do teste. Mantivemos os dois. A seção 7 da [spec](spec.md) diz que o
  card mostra só foto, nome, preço, condição, categoria, bairro e cidade, e que o nome de quem
  anunciou não aparece. O plano (seção 2) monta o card com uma lista permitida de campos, sem
  `anunciante_id`. A descrição fica para a página do produto, que é de outra spec. Ressalva:
  a descrição não é um dado privado. O teste junta duas regras, a CS16 (dados privados) e a
  lista de campos da seção 7.
- **CS24 conferido sem leitor de tela** (`tests/roteiro-tela.md`, linha 14). A dupla não
  conferiu o CS24 com um leitor de tela de verdade, como o Narrador ou o NVDA. Por isso, o
  roteiro confere o CS24 pelo painel de acessibilidade do Chrome: ele mostra que o aviso é uma região viva
  (`role="status"`, `aria-live="polite"`) e que as três mensagens aparecem nele. Ressalva: isso
  prova que a página avisa o leitor de tela, mas não que ele leu a mensagem em voz alta. O teste
  com um leitor de verdade fica como trabalho futuro.
- **Prévia visual na página "Achados" (17/12/2026).** Quisemos que "Achados" já tivesse a cara
  do protótipo: "Favoritos", o menu da conta, a busca e o coração dos cards aparecem, mas não
  funcionam. O coração muda de cor e nada é salvo. Aceitamos com ressalva: a Constituição
  (princípio 5) diz que o que está fora do escopo da spec não deve ser implementado. Por isso,
  nada disso tem regra de negócio, e cada parte está listada na spec (seção 5.1), com a spec
  em que será construída.
- **"Imperdíveis" (US17) trazida para o MVP (17/12/2026).** A faixa "Imperdíveis pra você", com
  carrossel e régua do coração, veio do protótipo completo, da Fase 2. O feedback da Aula 04 permite incluir no
  máximo uma história da Fase 2. Escolhemos a US17, porque a faixa já estava quase pronta e
  depende só dos favoritos (US16, que já é MVP). Revisamos o PRD_v1.0: a US17 entrou na
  funcionalidade 9 (Favoritos). Depois, a faixa também entrou no protótipo do MVP, em "Achados"
  (commit `f96c9dd`). Ressalvas: a faixa mostra os produtos que baixaram de preço, e
  não só os favoritos, porque os favoritos ainda não existem; e ela só funciona de verdade depois
  da spec de favoritos e da sua própria spec.
- **Página inicial leva para "Achados" (17/12/2026).** Pedimos que, ao abrir o `localhost`, a
  aplicação já entrasse em "Achados", a página principal de quem fez login. O agente fez `GET /`
  responder `303` para `/achados` com login e para `/entrar` sem login. Registramos na spec
  (seções 2 e 6) e no plano (seção 3.2). Ressalva: a página de login é de outra spec e ainda
  responde "Não encontrado".
- **Filtro por categoria no botão "Filtros" (17/12/2026).** O protótipo tem um menu lateral
  "Filtros" com três grupos: "Tipo", "Condição" e "Venda ou doação" (US11). O agente fez só o
  grupo "Tipo", que é o filtro por categoria desta spec. Aceitamos com ressalvas: os outros dois
  grupos são de outra spec e não aparecem no menu; no estado vazio com filtro, o PRD pede
  "Limpar busca e filtros", mas a busca é de outra spec, então o botão usa "Limpar filtros", texto
  da US11 (spec, seção 6); e a contagem "N produtos" acima da lista vem do protótipo (CS05).
- **Código antes da aprovação da spec (17/12/2026).** O CLAUDE.md (seção 6.1) diz que nenhum
  código deve ser escrito antes de a spec ser aprovada. Para chegar à apresentação, Camilla e o
  agente atualizaram a spec, os testes e o código no mesmo dia, e a aprovação de Amanda ficou
  para depois. Aceitamos com ressalva: o checklist da seção 6.3 está preenchido na spec
  ("Aprovação"). Em 18/12/2026, antes da entrega, Amanda executou o roteiro manual, revisou o
  código e aprovou a spec, sem pedir mudanças.

### O que ficou sem teste automático

- Só a lógica da listagem tem teste automático. A leitura do arquivo JSON (CS19 e CS22), a API
  (CS01, CS02, CS08 e INV-09 nas respostas) e a tela (CS03, CS05 a CS11 e CS20 a CS25) ficam
  como trabalho futuro (ver "Corrigido"). Enquanto isso, a tela é verificada pelo roteiro manual.

## Evidência

### Fase vermelha: filtro por categoria (17/12/2026)

Os testes do filtro foram escritos antes do código e rodados contra a versão anterior de
`desapega/dominio/listagem.py`, em que `achados()` ainda não recebia a categoria. Comando rodado
dentro de `amanda-e-camilla/`. Saída completa, sem edição:

```
$ python -m pytest -q --tb=short
...........F..FFF                                                        [100%]
================================== FAILURES ===================================
__________ test_inv07_cs17_indisponivel_nao_aparece_em_nenhuma_lista __________
tests\test_listagem.py:131: in test_inv07_cs17_indisponivel_nao_aparece_em_nenhuma_lista
    assert ids(achados(lista, "Casa")) == ["medio", "velho"]
               ^^^^^^^^^^^^^^^^^^^^^^
E   TypeError: achados() takes 1 positional argument but 2 were given
__________ test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem __________
tests\test_listagem.py:187: in test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem
    assert ids(achados(lista, "Livros")) == [f"livro{i:02d}" for i in range(10)]
               ^^^^^^^^^^^^^^^^^^^^^^^^
E   TypeError: achados() takes 1 positional argument but 2 were given
__________________ test_achados_categoria_invalida_gera_erro __________________
tests\test_listagem.py:198: in test_achados_categoria_invalida_gera_erro
    achados([anuncio("a1")], "Carros")
E   TypeError: achados() takes 1 positional argument but 2 were given
_____________ test_cs21_sem_produtos_devolve_lista_vazia_sem_erro _____________
tests\test_listagem.py:210: in test_cs21_sem_produtos_devolve_lista_vazia_sem_erro
    assert achados([anuncio("a1", categoria="Casa")], "Livros") == []
           ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
E   TypeError: achados() takes 1 positional argument but 2 were given
=========================== short test summary info ===========================
FAILED tests/test_listagem.py::test_inv07_cs17_indisponivel_nao_aparece_em_nenhuma_lista
FAILED tests/test_listagem.py::test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem
FAILED tests/test_listagem.py::test_achados_categoria_invalida_gera_erro - Ty...
FAILED tests/test_listagem.py::test_cs21_sem_produtos_devolve_lista_vazia_sem_erro
4 failed, 13 passed in 0.17s
```

### Fase verde: depois do código (17/12/2026)

Mesmo comando, com `achados(anuncios, categoria=None)` implementada. São 10 testes e 17 casos.

```
$ python -m pytest -q
.................                                                        [100%]
17 passed in 0.07s
```

### Conferência dos valores esperados (17/12/2026)

Os valores esperados destes testes foram calculados de novo à mão, a partir da spec, sem olhar a
saída das funções.

- **INV-14 e CS18** (`test_inv14_cs18_mais_recente_primeiro_e_desempate_por_id`), conferido por
  Amanda e Camilla: por data, `a-0002` e `a-0003` têm 2 dias, `quatro` tem 4, `voltou` tem 5 e
  `seis` tem 6. No empate de 2 dias, o id maior vem antes, então `a-0003` fica antes de
  `a-0002`. `voltou` fica na posição da data original, entre 4 e 6 dias. Ordem:
  `a-0003, a-0002, quatro, voltou, seis`. **Ok.**
- **CS08** (`test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem`), conferido por Camilla
  e por Amanda (18/12/2026): os produtos de "Casa" têm 0, 2, 4, …, 18 dias, e os livros, 1, 3, 5, …, 19 dias;
  o livro indisponível tem 0 dia. Em "Livros", saem os 10 livros disponíveis, de `livro00`
  (1 dia) a `livro09` (19 dias), nessa ordem, e o indisponível fica de fora. Sem categoria, são
  20. **Ok.**
