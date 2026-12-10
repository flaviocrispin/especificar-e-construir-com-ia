# Design — Salvar carrinho

Requisitos: [`docs/prd.md`](prd.md). Este documento descreve **como** implementá-los; os critérios de aceite são citados pelo identificador (ex.: CA2.2).

## Contexto e escopo

A loja é uma biblioteca de regras de negócio em `src/`, sem servidor web nem banco ativo. O `Carrinho` vive em memória, sem dono e sem código de produto. O escopo deste design é a **camada de domínio** do "salvar carrinho": modelo de dados, regras de salvar/recuperar/mesclar/expirar e as interfaces de persistência e catálogo. A camada web (botão, cookie, sessão) e o banco concreto ficam para depois e só aparecem como contratos.

## Objetivos

- Implementar as regras do PRD como funções puras e testáveis com pytest, sem depender de banco, rede ou relógio real.
- Isolar persistência e catálogo atrás de interfaces, para trocar a implementação em memória por uma real sem mexer nas regras.
- Alterar o mínimo possível o fluxo atual `Carrinho.total()` → `pedidos.total_pedido`.

## Não objetivos

- Escolher o banco de dados ou o esquema SQL definitivo.
- Implementar o catálogo/estoque real; aqui ele é só um contrato.
- Definir o mecanismo de identificação do visitante (cookie, token) na camada web.
- Resolver as perguntas em aberto do PRD; onde o design depende delas, isso está indicado.

## Design

### Mudanças no modelo existente (`src/carrinho.py`)

- `Item` ganha `codigo: str` e `disponivel: bool = True`.
- `Carrinho.adicionar` passa a receber `codigo`. Os testes atuais de `tests/test_carrinho.py` e `tests/test_pedidos.py` serão ajustados.
- `Carrinho.total()` soma apenas itens com `disponivel=True` (CA3.2). Assim `total_pedido` continua igual e herda a regra.

### Novo módulo `src/carrinho_salvo.py`

```python
@dataclass(frozen=True)
class Dono:
    tipo: Literal["cliente", "visitante"]
    id: str

@dataclass(frozen=True)
class ItemSalvo:
    codigo: str
    quantidade: int
    preco_no_salvamento: float   # só para o aviso de mudança de preço (CA2.2)

@dataclass(frozen=True)
class CarrinhoSalvo:
    dono: Dono
    itens: tuple[ItemSalvo, ...]
    salvo_em: datetime

    def expirado(self, agora: datetime) -> bool:
        return agora >= self.salvo_em + VALIDADE   # VALIDADE = timedelta(days=7)
```

**Contratos** (`typing.Protocol`):

- `RepositorioCarrinhos`: `obter(dono) -> CarrinhoSalvo | None`, `gravar(carrinho_salvo)`, `apagar(dono)`. A chave é o `Dono`, o que garante um único carrinho por pessoa: gravar sobrescreve (CA1.2).
- `Catalogo`: `consulta(codigos) -> dict[str, InfoProduto]`, com `nome`, `preco_atual` e `disponivel`. É uma chamada em lote para evitar N consultas por carrinho.

Implementações `RepositorioEmMemoria` e `CatalogoEmMemoria` servem aos testes e à demonstração.

**Operações** (funções do módulo, com `agora: datetime` injetado):

- `salvar(carrinho, dono, repo, agora)`: converte os itens em `ItemSalvo`, sem cupom (CA1.4), e grava com `salvo_em=agora`.
- `recuperar(dono, repo, catalogo, agora) -> Recuperacao`: carrega o registro. Se estiver expirado, apaga e devolve vazio (CA4.2). Senão, consulta o catálogo, monta um `Carrinho` com o **preço atual** e a disponibilidade, e devolve também a lista `avisos: list[AvisoPreco]` (codigo, preço anterior, preço novo). Todo preço passa por `arredonda_moeda`.
- `mesclar_no_login(visitante, cliente, repo, agora) -> CarrinhoSalvo | None`: lê os dois registros, descarta os expirados, soma as quantidades por `codigo` (preservando a ordem: itens da conta e depois os novos do visitante) e apaga o registro do visitante (CA5.6). Se o resultado é gravado na conta depende da **pergunta em aberto 2**; por padrão a função **devolve** o resultado e deixa a decisão de gravar a quem chama.

**Erros** em `src/erros.py`, herdando de `ErroLoja`: `CarrinhoVazio`, se a pergunta 4 decidir proibir salvar vazio, e `ProdutoNaoEncontrado`, quando o catálogo não conhece um código salvo. Este último é tratado como item indisponível, não como falha da recuperação inteira.

**Expiração** é verificada na leitura (preguiçosa) e complementada por `expurgar_expirados(repo, agora)`, a ser executado periodicamente para não manter dados vencidos (ver Privacidade).

## Alternativas consideradas

**1. Persistir no navegador (localStorage/cookie) em vez de no servidor**

- Prós: não precisa de banco; funciona para visitante sem esforço.
- Contras: não atende o cliente logado em outro dispositivo; a mesclagem no login exige enviar o carrinho do cliente ao servidor do mesmo jeito; o cliente pode adulterar preços e quantidades; a expiração depende do navegador.
- Decisão: rejeitada. O servidor guarda o carrinho, e o navegador guarda apenas o identificador do visitante.

**2. Salvar um snapshot completo (nome, preço, cupom, total) e reexibi-lo como estava**

- Prós: recuperação sem consultar o catálogo; reflete exatamente o que a pessoa viu.
- Contras: contradiz o PRD (preço atual, disponibilidade atual, cupom não salvo); duplica dados do catálogo, que ficam desatualizados.
- Decisão: rejeitada. Guardamos só `codigo`, `quantidade` e o preço do salvamento, este apenas para gerar o aviso.

**3. Guardar o carrinho como blob JSON em vez de tabela de itens**

- Prós: esquema simples, uma leitura por carrinho, sobrescrita atômica.
- Contras: dificulta consultas analíticas ("produtos mais salvos") e migrações do formato.
- Decisão: **adiada**, já que o contrato `RepositorioCarrinhos` esconde essa escolha. Para o primeiro repositório real, o JSON é suficiente.

## Preocupações transversais

**Segurança**

- O identificador do visitante deve ser aleatório e imprevisível (`secrets.token_urlsafe`, ≥ 128 bits), em cookie `HttpOnly`, `Secure` e `SameSite=Lax`. Ele nunca deve ser derivado de dado do cliente.
- O `Dono` vem sempre da sessão autenticada ou do cookie, **nunca** de parâmetro da requisição. Isso impede ler ou sobrescrever o carrinho de outra pessoa.
- Preço e disponibilidade vêm sempre do `Catalogo`, nunca do que o navegador envia.
- A mesclagem só deve ocorrer após autenticação bem-sucedida e só com o visitante da própria sessão.
- Validar `quantidade > 0` e limitar o tamanho do carrinho (pergunta em aberto 8) contra abuso de armazenamento.

**Privacidade (LGPD)**

- O carrinho de cliente é dado pessoal, porque associa interesses de compra a uma pessoa identificada. A retenção é limitada pelos 7 dias, e o expurgo periódico garante que dados vencidos sejam apagados, não só ignorados.
- O cookie de visitante é funcional (necessário ao serviço pedido), mas deve aparecer na política de cookies (pergunta em aberto 10).
- A exclusão de conta deve apagar o carrinho salvo (`repo.apagar(Dono("cliente", id))`).
- Logs não devem conter o identificador completo do visitante nem os itens do carrinho associados ao cliente.

**Observabilidade**

- Logs estruturados (`logging`) nas operações `salvar`, `recuperar`, `mesclar_no_login` e `expurgar_expirados`, com tipo de dono, quantidade de itens e resultado (ok, expirado, inexistente).
- Métricas: carrinhos salvos/recuperados por tipo de dono, taxa de recuperação antes de expirar, avisos de preço emitidos, itens indisponíveis na recuperação, mesclagens e itens somados, e registros expurgados.
- Conversão: proporção de carrinhos recuperados que viram pedido. Isso mede o objetivo de reduzir abandono e ajuda a avaliar o risco de recompra (pergunta em aberto 5).
- Alertas para falhas do `Catalogo`: se ele estiver fora, a recuperação deve falhar de forma explícita, sem marcar tudo como indisponível em silêncio.
