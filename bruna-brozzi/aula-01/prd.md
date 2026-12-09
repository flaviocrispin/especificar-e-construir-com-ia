# PRD — Salvar carrinho

## Objetivos

- Permitir que a pessoa **guarde o carrinho e continue a compra depois**, sem precisar montar tudo de novo.
- Atender **clientes logados e visitantes** sem login.
- **Reduzir carrinhos abandonados** porque o navegador foi fechado ou a compra foi interrompida.
- Ao recuperar o carrinho, mostrar **informação atual e confiável**: preço vigente e disponibilidade de cada item.

## Contexto

Hoje o carrinho (`src/carrinho.py`) existe só em memória:

- `Carrinho` não está associado a nenhum cliente nem sessão.
- Cada `Item` guarda `nome`, `preco` e `quantidade`, mas **não tem identificador de produto**.
- O preço do item é fixado no momento em que ele é adicionado.
- Não há persistência. `DATABASE_URL` aparece em `.env.example`, mas nenhum código usa essa variável.
- Não há catálogo nem controle de estoque.

O fluxo atual do pedido é `Carrinho.total()` → `pedidos.total_pedido(carrinho, codigo_cupom)`, com o cupom informado à parte. O frete (`frete.calcula_frete`) é calculado separadamente e não muda com esta funcionalidade.

## Premissas

1. Cada item do carrinho passará a ter um **código de produto**. Esse código é o que define "mesmo produto", por exemplo na mesclagem. O nome não é usado para isso.
2. Um **catálogo/estoque** (a ser criado ou integrado) informa o **preço atual** e a **disponibilidade** de cada produto pelo código.
3. O visitante é identificado de forma persistente no mesmo navegador/dispositivo (por exemplo, por cookie). O mecanismo será decidido no design técnico.
4. Os **7 dias de validade** contam a partir do **último salvamento**. Salvar de novo sobrescreve o carrinho anterior e reinicia o prazo.
5. Valores monetários seguem a convenção do projeto: todo resultado passa por `utils.arredonda_moeda`.
6. As falhas de regra de negócio desta funcionalidade, como "carrinho salvo não encontrado" ou "expirado", serão exceções em `src/erros.py`, herdando de `ErroLoja`.

## Histórias e critérios de aceite

### H1 — Salvar o carrinho

**Como** cliente logado ou visitante, **quero** clicar em "Salvar carrinho" **para** continuar a compra depois.

- **CA1.1** — **Dado** que tenho itens no carrinho, **quando** clico em "Salvar carrinho", **então** os itens (código do produto e quantidade) ficam salvos, associados à minha conta ou ao meu navegador de visitante, com validade de 7 dias a partir de agora.
- **CA1.2** — **Dado** que já tenho um carrinho salvo, **quando** salvo de novo, **então** o carrinho anterior é **substituído** pelo atual e a validade recomeça a contar 7 dias.
- **CA1.3** — **Dado** que alterei o carrinho (adicionei, removi ou mudei a quantidade) e **não** cliquei em "Salvar carrinho", **quando** volto mais tarde, **então** a versão salva é a do último salvamento: nada é salvo automaticamente.
- **CA1.4** — **Dado** que apliquei um cupom ao carrinho, **quando** salvo, **então** o cupom **não** é salvo, só os itens.

### H2 — Recuperar o carrinho salvo com preço atual

**Como** cliente, **quero** recuperar meu carrinho salvo com os preços atuais **para** saber quanto vou pagar de fato.

- **CA2.1** — **Dado** que tenho um carrinho salvo dentro da validade, **quando** volto à loja (logado na mesma conta, ou como visitante no mesmo navegador), **então** os itens salvos são carregados com suas quantidades.
- **CA2.2** — **Dado** que o preço de um item mudou desde o salvamento, **quando** recupero o carrinho, **então** o item usa o **preço atual** e eu recebo um **aviso** indicando o item, o preço anterior e o preço novo.
- **CA2.3** — **Dado** que nenhum preço mudou, **quando** recupero o carrinho, **então** não aparece aviso de preço.
- **CA2.4** — **Dado** que salvei o carrinho com um cupom aplicado, **quando** recupero o carrinho, **então** ele vem sem cupom e, se eu quiser o desconto, preciso aplicar o cupom de novo.

### H3 — Itens indisponíveis

**Como** cliente, **quero** ver quais itens salvos não estão disponíveis **para** decidir o que fazer, sem perdê-los.

- **CA3.1** — **Dado** que um item salvo está fora de estoque ou descontinuado, **quando** recupero o carrinho, **então** o item continua no carrinho, **marcado como indisponível**.
- **CA3.2** — **Dado** que há itens indisponíveis no carrinho, **quando** o total é calculado (`Carrinho.total()` e, portanto, `total_pedido`), **então** esses itens **não entram** no total.
- **CA3.3** — **Dado** que um item estava indisponível, **quando** ele volta a ter estoque e eu recupero ou atualizo o carrinho, **então** a marcação some e o item volta a entrar no total.

### H4 — Expiração

**Como** loja, **quero** que carrinhos salvos expirem **para** não guardar dados antigos indefinidamente.

- **CA4.1** — **Dado** que salvei o carrinho há menos de 7 dias, **quando** volto, **então** consigo recuperá-lo.
- **CA4.2** — **Dado** que se passaram 7 dias ou mais desde o último salvamento, **quando** volto, **então** o carrinho salvo **não** é recuperado e é tratado como inexistente.

### H5 — Mesclar o carrinho do visitante ao fazer login

**Como** visitante que salvou um carrinho, **quero** que meus itens sejam juntados aos da minha conta quando eu fizer login **para** não perder nada.

- **CA5.1** — **Dado** que tenho um carrinho salvo como visitante e outro na conta, ambos dentro da validade, **quando** faço login, **então** os dois são **mesclados**.
- **CA5.2** — **Dado** que o mesmo produto (mesmo código) está nos dois carrinhos, **quando** a mesclagem acontece, **então** as quantidades são **somadas**. Exemplo: 2 no visitante + 3 na conta = 5.
- **CA5.3** — **Dado** que um produto está em apenas um dos carrinhos, **quando** a mesclagem acontece, **então** ele entra no resultado com a quantidade original.
- **CA5.4** — **Dado** que só existe o carrinho do visitante (ou só o da conta), **quando** faço login, **então** o resultado é esse carrinho, sem alterações.
- **CA5.5** — **Dado** que o carrinho de visitante está expirado, **quando** faço login, **então** ele é ignorado na mesclagem.
- **CA5.6** — **Dado** que a mesclagem aconteceu, **quando** ela termina, **então** o carrinho salvo do visitante deixa de existir separadamente e não é mesclado de novo num próximo login.

### H6 — Carrinho salvo após a compra

- **CA6.1** — **Dado** que concluí uma compra usando o carrinho recuperado, **quando** a compra é finalizada, **então** o carrinho salvo **continua existindo** até expirar ou ser sobrescrito por um novo salvamento.

## Perguntas em aberto

1. **Lembretes:** e-mails ou notificações como "seu carrinho expira amanhã" não foram marcados como fora do escopo. Eles entram nesta versão? Se sim, quais, quando são enviados e por qual canal?
2. **Resultado da mesclagem:** depois de mesclar no login, o resultado é **salvo automaticamente** como carrinho da conta, com nova validade de 7 dias, ou só fica salvo quando a pessoa clicar em "Salvar carrinho"?
3. **Mesclagem e estoque:** se a soma das quantidades passar do estoque disponível, o que acontece? O item fica marcado como indisponível (H3) ou a quantidade é ajustada?
4. **Carrinho vazio:** é permitido salvar um carrinho vazio? Se for, ele apaga o carrinho salvo anterior?
5. **Recompra:** como o carrinho salvo continua existindo após a compra (H6), recuperá-lo depois pode levar a uma compra repetida sem querer. É preciso algum aviso?
6. **Aviso de preço:** só aparece quando o preço sobe ou também quando ele cai? O aviso precisa ser confirmado pela pessoa?
7. **Itens indisponíveis:** a pessoa pode removê-los manualmente? Um item descontinuado deveria ficar marcado para sempre (até expirar)?
8. **Limites:** há um número máximo de itens ou de quantidade por carrinho salvo?
9. **Identificação do visitante:** qual mecanismo será usado e o que acontece se a pessoa limpar os cookies ou trocar de dispositivo? (Esperado: o carrinho de visitante é perdido.)
10. **Privacidade/LGPD:** o carrinho de visitante associado a um identificador de navegador exige consentimento ou aviso de cookies?

## Fora do escopo

- Compartilhar o carrinho salvo com outra pessoa (por link ou de outra forma).
- Salvamento automático: o carrinho só é salvo pelo clique em "Salvar carrinho".
- Vários carrinhos salvos ou carrinhos com nome: há um único carrinho salvo por pessoa.
- Reserva de estoque para itens de carrinhos salvos.
- Salvar o cupom junto com o carrinho.
- Mudanças no cálculo de frete.
