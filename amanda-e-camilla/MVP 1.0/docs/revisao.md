# Revisão — Desapega Aí (listagem de produtos)

Registro das decisões em que a dupla revisou, corrigiu ou rejeitou o que o agente produziu.
Spec: [spec.md](spec.md) ·
Testes: [`tests/test_listagem.py`](../tests/test_listagem.py)

> Itens marcados com **[A DECIDIR]** ainda dependem da revisão da dupla. Ao decidir, movam o
> item para a seção certa (Rejeitado, Corrigido ou Aceito com ressalva) e completem o motivo.

## Rejeitado

- **Organização do MVP proposta no feedback da Aula 04** ([feedback-aula-04.md](../../feedback-aula-04.md),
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

## Corrigido

- **Local dos testes.** O agente criou `amanda-e-camilla/app/tests/test_listagem.py`, como
  previa o plano. Movemos para `MVP 1.0/tests/test_listagem.py` porque [motivo da dupla].
  Consequência: o código da fase verde fica em `MVP 1.0/desapega/`, e não em `app/desapega/`.
  O plano e o `task.md` foram atualizados para `MVP 1.0/` e para um único `test_listagem.py`.
- **Quantidade de testes.** O `task.md` previa cerca de 40 testes, em 22 tarefas. Pedimos ao
  agente só os testes de lógica mais importantes: ficaram 12 funções de teste, ligadas aos
  critérios CS01 a CS20 e às invariantes INV-07, INV-09 e INV-14. Motivo: viabilidade de
  tempo do projeto; os 40 testes não caberiam no prazo. O plano e o `task.md` registram
  essa redução, e a lista de testes de cada tarefa ficou só como referência.
- **Testes da leitura do arquivo, da API e da tela (16/12/2026).** Ao construir essas camadas
  (T09 a T21), o agente chegou a 56 casos em 12 arquivos. Reunimos os testes em três arquivos
  (`test_listagem.py`, `test_repositorio.py` e `test_web.py`) e cortamos o que não protege um
  critério da spec, uma invariante ou a demonstração: `/health`, rota desconhecida, página
  inicial e foto servidas, e os testes do comando de execução. Os quatro testes do seed viraram
  um, e o de caminhos fora das pastas públicas ficou com 2 casos em vez de 5. Ficaram 43 casos.
  A tela continua coberta pelo roteiro manual (`tests/roteiro-tela.md`).

## Aceito com ressalva

- **Nome do arquivo de testes.** Pedimos um `tests.py`. O agente avisou que o pytest só
  encontra sozinho arquivos `test_*.py` ou `*_test.py`, e que um `tests.py` seria ignorado
  sem erro. Aceitamos `test_listagem.py`.
- **Categoria inválida gera erro** (`test_vitrine_categoria_invalida_gera_erro` e
  `test_vitrine_categoria_invalida_400`). O agente propôs que a vitrine lançasse `ValueError` ao
  receber "Carros", categoria que não existe no catálogo. No início, rejeitamos a exigência,
  porque a spec não definia como tratar uma categoria desconhecida. Com a API, a categoria passou
  a chegar pela URL, e a spec 1.2 (seção 6) definiu a mensagem "Categoria inválida.". Por isso,
  aceitamos a regra: o domínio lança o erro e a API responde 400 com essa mensagem. Ressalva: na
  tela, as categorias são botões fixos, então a pessoa nunca vê esse erro.

### [A DECIDIR] Regras que o agente criou além da spec

- **Doação sem preço riscado** (`test_cs12_doacao_nao_mostra_preco_anterior`). O agente exigiu
  que uma doação nunca mostre preço anterior, mesmo com valor salvo no arquivo. A spec não diz
  isso. Decisão: [manter / remover], porque [motivo].
- **`descricao` como campo proibido no card** (`test_inv09_cs15_card_sem_dados_do_anunciante`).
  A CS15 só proíbe e-mail, WhatsApp e CEP; o agente acrescentou `descricao` (e
  `anunciante_id`, que vem do plano). Decisão: [a descrição pode ou não aparecer no card],
  porque [motivo].

### [A DECIDIR] Conferência dos valores esperados

- **CS01 e CS03** (`test_cs01_cs03_...`): com 10 anúncios publicados há 10 a 19 dias, devem
  ficar os de 10 a 17 dias, nessa ordem. Conferido à mão por [nome] em [data]: [ok / errado].
- **CS04** (`test_cs04_categoria_filtra_antes_de_cortar_em_8`): o livro é o 9º em "Tudo" e
  deve aparecer sozinho em "Livros". Conferido por [nome] em [data]: [ok / errado].
- **INV-14 e CS17** (`test_inv14_cs17_...`): ordem esperada
  `a-0003, a-0002, quatro, voltou, seis`. Conferido por [nome] em [data]: [ok / errado].

### O que ficou sem teste automático

- A leitura do arquivo JSON (CS18 e CS21), a API e o acesso a "Achados" (CS08) ganharam testes
  na construção dessas camadas (ver "Corrigido"). Ficou sem teste automático o comportamento da
  tela no navegador (CS06, CS09, CS19, CS22 a CS24), verificado pelo roteiro manual.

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

### Depois da leitura do arquivo, da API e da tela (16/12/2026)

Comando rodado dentro de `MVP 1.0/`, depois do corte dos testes descrito em "Corrigido".

```
$ python -m pytest -q
...........................................                              [100%]
43 passed in 1.07s
```
