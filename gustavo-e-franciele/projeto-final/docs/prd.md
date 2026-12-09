# PRD: Salvar carrinho

> Exemplo didático. Números e dados de pesquisa são fictícios.

## Dados do projeto

| | |
|---|---|
| Participantes | Produto (responsável), Design, Engenharia de checkout |
| Situação | Em descoberta |
| Entrega-alvo | Próximo trimestre |
| Design técnico | `design_salvar_carrinho.md` |

## Objetivos

- Aumentar em 10% a conversão de carrinhos salvos em até 3 meses após o lançamento.
- Reduzir o abandono de carrinho causado pela troca de dispositivo.

## Contexto e alinhamento estratégico

Clientes abandonam 30% dos carrinhos ao trocar de dispositivo: montam o
carrinho no celular durante o dia e voltam pelo computador à noite, mas
encontram o carrinho vazio. Hoje o carrinho só existe na sessão do navegador.

Recuperar esses carrinhos ataca diretamente a meta do ano de aumentar a
conversão do checkout, sem exigir novas campanhas de aquisição.

## Premissas

- A maioria dos clientes começa a compra pelo celular.
- Clientes que compram com frequência já fazem login; exigir login para
  salvar não afasta o público que mais se beneficia.
- Sete dias cobrem a maior parte das compras adiadas.
- O estoque de cada produto pode ser consultado no momento em que o
  carrinho é aberto.

## Histórias e critérios de aceite

### História 1 — Salvar e recuperar o carrinho

Como cliente, quero salvar meu carrinho para finalizar a compra depois,
para não perder os itens escolhidos.

**Critério 1.1**
Dado que estou logado e tenho itens no carrinho
Quando toco em "Salvar para depois"
Então vejo a confirmação de que o carrinho foi salvo

**Critério 1.2**
Dado que salvei meu carrinho
Quando fecho o navegador e volto em até 7 dias
Então encontro os mesmos itens e quantidades

**Critério 1.3**
Dado que salvei meu carrinho no celular
Quando entro na minha conta pelo computador em até 7 dias
Então encontro os mesmos itens e quantidades

**Critério 1.4**
Dado que salvei meu carrinho há mais de 7 dias
Quando abro o carrinho
Então ele está vazio

**Critério 1.5**
Dado que meu carrinho está vazio
Quando abro o carrinho
Então a opção "Salvar para depois" não aparece

### História 2 — Itens que mudaram desde que salvei

Como cliente, quero saber o que mudou nos itens salvos, para decidir a
compra sem surpresas no pagamento.

**Critério 2.1**
Dado que um item salvo ficou sem estoque
Quando abro o carrinho
Então vejo o item marcado como indisponível, sem removê-lo

**Critério 2.2**
Dado que há um item indisponível no carrinho
Quando vejo o total
Então o total não inclui o item indisponível

**Critério 2.3**
Dado que o preço de um item mudou depois que salvei
Quando abro o carrinho
Então vejo o preço atual do item

### História 3 — Falha ao salvar

Como cliente, quero saber quando o carrinho não foi salvo, para não
contar com algo que não vai estar lá depois.

**Critério 3.1**
Dado que estou logado e tenho itens no carrinho
Quando toco em "Salvar para depois" e o salvamento falha
Então vejo uma mensagem de erro com a opção de tentar de novo
E os itens continuam no carrinho

## Interação e design

Protótipo navegável: a ser produzido na Aula 04 (Claude Design).

## Perguntas em aberto

- Como mostrar o aviso de item indisponível? (Explorar duas alternativas no protótipo.)
- Quando o preço de um item muda, basta mostrar o preço atual ou é preciso destacar a mudança?
- Se o cliente já tem itens no carrinho do outro dispositivo, o carrinho salvo substitui ou se junta a eles?
- O carrinho deve ser salvo automaticamente, sem o botão "Salvar para depois"?
- Há limite de itens em um carrinho salvo?

## Fora do escopo

- Carrinho salvo para clientes não logados.
- Compartilhar o carrinho com outras pessoas.
- Vários carrinhos salvos por cliente.
- Lembretes por e-mail ou notificação sobre o carrinho salvo.
- Reservar estoque para os itens salvos.
