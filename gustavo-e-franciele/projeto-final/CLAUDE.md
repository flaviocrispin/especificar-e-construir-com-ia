# Regras do projeto (laboratório final, em dupla)

Miniaplicação de linha de comando em Python: carrinho de compras corporativo salvo (B2B).
Material base: `docs/prd.md`. Especificação: `docs/spec.md`.

## Quem sou
- Eu sou a **Pessoa A**. Trabalhe só na minha parte, no branch `pessoa-a`.
- Nunca faça merge para `main`: isso acontece por pull request aprovado pela Pessoa B.
- Minha parte: escrever `docs/spec.md`; revisar `docs/design.md`; exemplos de uso do
  fluxo e dos erros ao **salvar**; plano junto com B; módulo `salvar` (critérios 1.1,
  1.5, 3.1 e 4.1–4.3) e comando `salvar` da CLI; revisão do código de B; README
  (tutorial e guias práticos).

## Interface combinada com a Pessoa B (não alterar sem avisar)
- Arquivo `dados/carrinhos/<comprador_id>.json` com `comprador_id`, `empresa_id`,
  `salvo_em` (ISO 8601) e `itens` (codigo, fornecedor, quantidade, preco_no_salvamento).
- `salvar_carrinho(comprador_id, empresa_id, itens, agora) -> Resultado`
- `abrir_carrinho(comprador_id, catalogo, agora) -> CarrinhoAberto`
- Se eu depender de código de B que ainda não existe, crie uma fixture nesse formato.

## Como trabalhar
- Etapas na ordem: spec → design → exemplos → plano → implementação → revisão → README.
- Ao fim de cada etapa, PARE, mostre o resultado e espere minha aprovação.
- TDD: teste primeiro (pytest), mostrar falhando, implementar o mínimo, mostrar passando.
- Um commit por passo, em Conventional Commits (`test(carrinho): ...`, `feat(carrinho): ...`).
- Valores esperados calculados à mão, nunca com a função testada.
- Nunca afrouxe nem apague um teste para fazê-lo passar.
- Pare após 3 falhas seguidas no mesmo teste ou diante de qualquer dúvida de escopo.
- Se algo não estiver definido, pergunte em vez de inventar.

## Código
- Simples, sem engenharia desnecessária. Só biblioteca padrão do Python + pytest.
- Não registrar itens do carrinho em logs.
- Fora do escopo: aprovação por alçada, RFQ, pedido de compra, ERP, vários carrinhos,
  compartilhamento, notificações, reserva de estoque, múltiplas moedas, interface web.
