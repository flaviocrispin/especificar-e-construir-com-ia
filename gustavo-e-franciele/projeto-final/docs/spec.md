# Especificação: Carrinho de compras corporativo salvo

> Autoria: Pessoa A. Revisão: Pessoa B.
> Base: `docs/prd.md` (PRD "Salvar carrinho"), adaptado para compras B2B em linha de comando.

## O quê

Uma miniaplicação de linha de comando, em Python, em que o comprador de uma empresa
**salva** um carrinho com itens do catálogo de fornecedores e o **recupera** em até
7 dias. Ao recuperar, vê o que mudou desde o salvamento: itens que ficaram indisponíveis
e preços que mudaram.

São dois comandos:

- `salvar`: valida e grava o carrinho do comprador;
- `abrir`: lê o carrinho salvo e o compara com o catálogo atual.

O carrinho fica gravado em um arquivo JSON local, um por comprador. Não há banco de dados nem servidor.

## Por quê

Em compras corporativas, o carrinho raramente é fechado de uma vez. O comprador monta o
pedido e para para confirmar quantidades com a área requisitante ou esperar o orçamento
do mês. Quando volta, precisa encontrar os mesmos itens. Também precisa saber se algum
fornecedor ficou sem estoque ou mudou o preço, para não ter surpresa ao emitir o pedido.

Há ainda uma regra própria do B2B: cada fornecedor exige uma **quantidade mínima de
pedido** por item. Validar isso já no salvamento evita guardar um carrinho que não
poderia virar pedido.

## Glossário

| Termo | Significado |
|---|---|
| Comprador | Usuário identificado por `comprador_id`, ligado a uma empresa (`empresa_id`) |
| Item | Código, descrição, fornecedor, preço de contrato, quantidade e quantidade mínima de pedido |
| Catálogo | `dados/catalogo.json`: itens dos fornecedores com estoque, preço atual e quantidade mínima |
| Preço no salvamento | Preço de contrato do item no momento em que o carrinho foi salvo |
| Prazo de validade | 7 dias corridos contados a partir de `salvo_em` |
| Indisponível | Item salvo que está com estoque 0 no catálogo ou que saiu do catálogo (ver P6) |
| Carrinho atual | Itens que o comprador quer salvar, já completos: código, descrição, fornecedor, preço de contrato, quantidade e quantidade mínima (ver P7) |

## Jornadas

**J1. Salvar para finalizar depois.** A compradora Ana monta um carrinho com
três itens de dois fornecedores e roda `salvar`. A aplicação confirma o salvamento,
informa quantos itens foram salvos e mostra até quando o carrinho vale.

**J2. Recuperar dias depois.** Quatro dias depois, Ana roda `abrir` em outro terminal.
Ela encontra os mesmos itens e quantidades, com o total calculado.

**J3. Recuperar com mudanças.** Ao abrir, Ana vê que um item ficou sem estoque, marcado
como indisponível e fora do total. Outro item mudou de preço: ela vê o preço atual e o
preço do salvamento.

**J4. Quantidade abaixo do mínimo.** Ana tenta salvar 5 unidades de um item cujo
fornecedor exige no mínimo 10. O carrinho não é salvo, e a mensagem diz qual item é e
qual é o mínimo.

**J5. Carrinho expirado.** Ana volta depois de 10 dias. O carrinho aparece vazio, com o
aviso de que o salvamento passou do prazo de 7 dias.

## Critérios de aceite

A numeração segue o PRD, para manter a divisão de tarefas entre A e B. A regra B2B de
quantidade mínima ganhou a História 4. Em todos os critérios, "agora" é um instante
informado à função (`agora`), para que os testes não dependam do relógio.

### História 1. Salvar e recuperar o carrinho

Como comprador, quero salvar meu carrinho para finalizar a compra depois e não perder
os itens escolhidos.

**Critério 1.1. Salvar com sucesso** *(Pessoa A)*
- **Dado** que sou o comprador `C1` da empresa `E1` e tenho no carrinho pelo menos um item que respeita a quantidade mínima
- **Quando** executo `salvar`
- **Então** vejo a confirmação "Carrinho salvo com N item(ns). Válido até DD/MM/AAAA HH:MM."
- **E** existe o arquivo `dados/carrinhos/C1.json` com `comprador_id`, `empresa_id`, `salvo_em` (ISO 8601, igual a `agora`) e, para cada item, `codigo`, `fornecedor`, `quantidade` e `preco_no_salvamento`
- **E** `preco_no_salvamento` é o preço de contrato que veio no item do carrinho atual (o salvamento não consulta o catálogo; ver P7)

**Critério 1.2. Recuperar dentro do prazo** *(Pessoa B)*
- **Dado** que salvei meu carrinho há até 7 dias, inclusive no limite exato de 7 dias
- **Quando** executo `abrir`
- **Então** encontro os mesmos itens, com os mesmos códigos e quantidades

**Critério 1.3. Recuperar a partir de outra execução** *(Pessoa B)*
- **Dado** que salvei meu carrinho em uma execução da aplicação
- **Quando** executo `abrir` em outra execução (outro terminal), informando só o meu `comprador_id`
- **Então** encontro os mesmos itens e quantidades, lidos apenas do arquivo salvo, sem depender do estado da execução anterior

> Adaptação: no PRD, o critério 1.3 trata de trocar de dispositivo. Com persistência
> local, o equivalente mais próximo é outra execução lendo o mesmo arquivo (ver P8).
> No teste, a "outra execução" é simulada gravando o arquivo JSON direto no disco e
> chamando `abrir` só com o `comprador_id`, sem ter chamado `salvar` antes.

**Critério 1.4. Carrinho expirado** *(Pessoa B)*
- **Dado** que salvei meu carrinho há mais de 7 dias
- **Quando** executo `abrir`
- **Então** o carrinho aparece vazio, com o aviso "Seu carrinho salvo expirou (salvo em DD/MM/AAAA)."

**Critério 1.5. Carrinho vazio não é salvo** *(Pessoa A)*
- **Dado** que meu carrinho não tem itens
- **Quando** executo `salvar`
- **Então** vejo a mensagem "Carrinho vazio: não há o que salvar."
- **E** nenhum arquivo é criado ou alterado; se havia um carrinho salvo antes, ele continua igual

> Adaptação: na CLI não existe botão para esconder. O equivalente de "a opção não
> aparece" é a aplicação recusar o salvamento.

### História 2. Itens que mudaram desde que salvei

Como comprador, quero saber o que mudou nos itens salvos, para decidir a compra sem
surpresas na emissão do pedido.

**Critério 2.1. Item indisponível continua no carrinho** *(Pessoa B)*
- **Dado** que um item salvo está com estoque 0 no catálogo, ou não existe mais no catálogo
- **Quando** executo `abrir`
- **Então** vejo o item marcado como `[INDISPONÍVEL]`, sem que ele seja removido do carrinho
- **E** um item com estoque maior que 0, mesmo menor que a quantidade salva, continua disponível (ver P6)

**Critério 2.2. Total sem itens indisponíveis** *(Pessoa B)*
- **Dado** que há um item indisponível no carrinho
- **Quando** vejo o total
- **Então** o total é a soma de preço atual × quantidade apenas dos itens disponíveis, em reais, com duas casas decimais

**Critério 2.3. Preço atual e mudança destacada** *(Pessoa B)*
- **Dado** que o preço de um item no catálogo é diferente do `preco_no_salvamento`
- **Quando** executo `abrir`
- **Então** vejo o preço atual do item, calculado no total
- **E** vejo a marca "preço alterado", com o preço do salvamento ao lado

### História 3. Falha ao salvar

Como comprador, quero saber quando o carrinho não foi salvo, para não contar com algo
que não vai estar lá depois.

**Critério 3.1. Falha de gravação** *(Pessoa A)*
- **Dado** que tenho itens válidos no carrinho
- **Quando** executo `salvar` e a gravação do arquivo falha (por exemplo, a pasta não permite escrita)
- **Então** vejo a mensagem "Não foi possível salvar o carrinho. Tente novamente com o mesmo comando."
- **E** o resultado devolve os itens sem alteração
- **E** o carrinho salvo anteriormente, se existir, continua íntegro (não fica arquivo pela metade)
- **E** o comando termina com código de saída diferente de 0

### História 4. Quantidade mínima do fornecedor (regra B2B)

Como comprador, quero ser avisado quando um item não atinge a quantidade mínima do
fornecedor, para não salvar um carrinho que não pode virar pedido.

**Critério 4.1. Salvamento bloqueado abaixo do mínimo** *(Pessoa A)*
- **Dado** que um item do carrinho tem quantidade menor que a quantidade mínima do fornecedor
- **Quando** executo `salvar`
- **Então** o carrinho não é salvo; nenhum arquivo é criado ou alterado

**Critério 4.2. Mensagem indica item e mínimo** *(Pessoa A)*
- **Dado** que um ou mais itens estão abaixo da quantidade mínima
- **Quando** executo `salvar`
- **Então** vejo uma linha por item que viola a regra, no formato "Item CODIGO (FORNECEDOR): quantidade Q abaixo do mínimo de M unidades."
- **E** o comando termina com código de saída diferente de 0

**Critério 4.3. Quantidade igual ao mínimo é aceita** *(Pessoa A)*
- **Dado** que todos os itens têm quantidade igual ou maior que o mínimo do fornecedor
- **Quando** executo `salvar`
- **Então** o carrinho é salvo, como em 1.1

## Fora do escopo

Herdado do PRD e da adaptação B2B. Não será implementado, mesmo que pareça útil:

- aprovação por alçada;
- cotação/RFQ;
- emissão de pedido de compra;
- integração com ERP;
- vários carrinhos por comprador (salvar de novo substitui o anterior; ver P3);
- compartilhar o carrinho com outros compradores;
- notificações e lembretes;
- reserva de estoque;
- múltiplas moedas (tudo em reais);
- interface web;
- carrinho para usuário não identificado;
- autenticação real (o `comprador_id` é informado na linha de comando);
- edição do catálogo pela aplicação (ele é um arquivo simulado);
- revalidar a quantidade mínima ao abrir.

## Perguntas em aberto e decisões propostas

As cinco primeiras vêm do PRD. As demais surgiram na adaptação B2B. P6 a P8, P11 e P12 já
estão decididas; as demais são propostas e aguardam aprovação da dupla.

| # | Pergunta | Decisão proposta |
|---|---|---|
| P1 | Como mostrar o aviso de item indisponível? | Marca `[INDISPONÍVEL]` na linha do item e, abaixo do total, o resumo "N item(ns) indisponível(is) fora do total". Os exemplos de uso (etapa 3) mostram as duas formas. |
| P2 | Quando o preço muda, basta mostrar o atual ou é preciso destacar? | Destacar: "R$ atual (preço alterado; era R$ X)". Isso atende o "ver o que mudou" do tema (critério 2.3). |
| P3 | O carrinho salvo substitui ou se junta ao de outro dispositivo? | Na CLI não existe carrinho de sessão para juntar. Salvar de novo **substitui** o carrinho anterior e reinicia o prazo de 7 dias. |
| P4 | Salvar automaticamente, sem o botão? | Não. O salvamento é sempre explícito, pelo comando `salvar`. |
| P5 | Há limite de itens? | Sem limite neste laboratório. Fica registrado como risco no design doc. |
| P6 | Estoque maior que 0, mas menor que a quantidade salva: o item fica indisponível? | **Decidido: não.** Indisponível é só estoque 0 (o "sem estoque" do PRD) ou item que saiu do catálogo (não há preço atual para o total). Estoque parcial continua disponível: reserva de estoque está fora do escopo, assim como revalidar o mínimo ao abrir. |
| P7 | De onde vêm descrição, fornecedor, preço de contrato e quantidade mínima ao salvar? | **Decidido: do próprio carrinho atual.** Como no PRD ("tenho itens no carrinho"), os itens chegam completos a `salvar_carrinho`, que não consulta o catálogo (a interface combinada não recebe catálogo). Não há o erro "código não encontrado" ao salvar. O formato do carrinho atual na CLI fica para o design doc. |
| P8 | O critério 1.3 (outro dispositivo) faz sentido com arquivo local? | **Decidido: manter 1.3 separado, adaptado** para "outra execução lendo o mesmo arquivo". Preserva a numeração do PRD e custa um teste simples: gravar o JSON direto no disco e chamar `abrir` sem ter chamado `salvar`. |
| P9 | Exatamente 7 dias ainda vale? | Sim: vale enquanto `agora − salvo_em ≤ 7 dias`. Passou disso, expirou. |
| P10 | Ao abrir um carrinho expirado, o arquivo é apagado? | Não é exigência da spec. A forma de expirar (apagar ou ignorar) fica para o design doc da Pessoa B. |
| P11 | E se o arquivo do carrinho atual ou o catálogo não existir ou estiver malformado? | **Decidido:** a CLI mostra "Não foi possível ler o arquivo ARQUIVO." e termina com código de saída 1, sem detalhar o conteúdo. |
| P12 | O `comprador_id` vira nome de arquivo: e se tiver `/` ou `..`? | **Decidido:** só são aceitos letras, números, `-` e `_`. Outro ID é recusado antes de tocar no disco, com "Identificador de comprador inválido." e código de saída 1. |

## Tabela critério → teste

Os nomes dos testes são propostos e serão confirmados no plano (etapa 4).

| Critério | Teste (pytest) | Arquivo | Responsável |
|---|---|---|---|
| 1.1 | `test_salvar_cria_arquivo_com_campos_combinados` | `tests/test_salvar.py` | A |
| 1.1 | `test_salvar_mostra_confirmacao_com_validade` | `tests/test_salvar.py` | A |
| 1.2 | `test_abrir_dentro_do_prazo_traz_mesmos_itens` | `tests/test_recuperar.py` | B |
| 1.2 | `test_abrir_no_limite_exato_de_7_dias` | `tests/test_recuperar.py` | B |
| 1.3 | `test_abrir_le_somente_do_arquivo_salvo` | `tests/test_recuperar.py` | B |
| 1.4 | `test_abrir_apos_7_dias_retorna_vazio_com_aviso` | `tests/test_recuperar.py` | B |
| 1.5 | `test_salvar_carrinho_vazio_e_recusado` | `tests/test_salvar.py` | A |
| 1.5 | `test_salvar_vazio_nao_altera_carrinho_existente` | `tests/test_salvar.py` | A |
| 2.1 | `test_item_sem_estoque_marcado_indisponivel_sem_remover` | `tests/test_recuperar.py` | B |
| 2.1 | `test_item_fora_do_catalogo_marcado_indisponivel` | `tests/test_recuperar.py` | B |
| 2.1 | `test_estoque_parcial_continua_disponivel` | `tests/test_recuperar.py` | B |
| 2.2 | `test_total_exclui_itens_indisponiveis` | `tests/test_recuperar.py` | B |
| 2.3 | `test_preco_alterado_mostra_atual_e_anterior` | `tests/test_recuperar.py` | B |
| 3.1 | `test_falha_de_gravacao_retorna_erro_e_itens_intactos` | `tests/test_salvar.py` | A |
| 3.1 | `test_falha_de_gravacao_preserva_carrinho_anterior` | `tests/test_salvar.py` | A |
| 4.1 | `test_quantidade_abaixo_do_minimo_nao_salva` | `tests/test_salvar.py` | A |
| 4.2 | `test_mensagem_lista_cada_item_abaixo_do_minimo` | `tests/test_salvar.py` | A |
| 4.3 | `test_quantidade_igual_ao_minimo_e_aceita` | `tests/test_salvar.py` | A |
| CLI | `test_cli_salvar_codigo_de_saida` (sucesso = 0; erro ≠ 0) | `tests/test_cli.py` | A |
| CLI | `test_cli_abrir_exibe_carrinho` | `tests/test_cli.py` | B |
| P11 | `test_cli_salvar_arquivo_de_carrinho_invalido` | `tests/test_cli.py` | A |
| P11 | `test_cli_abrir_catalogo_invalido` | `tests/test_cli.py` | B |
| P12 | `test_salvar_recusa_comprador_id_invalido` | `tests/test_salvar.py` | A |
| P12 | `test_abrir_recusa_comprador_id_invalido` | `tests/test_recuperar.py` | B |
