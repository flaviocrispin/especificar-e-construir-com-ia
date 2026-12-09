# Design: Carrinho de compras corporativo salvo

> **Rascunho** escrito pela Pessoa A, a pedido, no lugar da Pessoa B.
> Precisa da revisão e aprovação da Pessoa B, principalmente nos pontos marcados com **[B decide]**.
> Base: `docs/spec.md` (P6 a P8 já decididas).

## 1. Visão geral

São dois módulos de domínio independentes e uma CLI fina por cima deles:

```
carrinho/
  __init__.py
  salvar.py      # Pessoa A: salvar_carrinho (1.1, 1.5, 3.1, 4.1–4.3)
  recuperar.py   # Pessoa B: abrir_carrinho (1.2–1.4, 2.1–2.3)
  cli.py         # comandos salvar (A) e abrir (B)
  __main__.py    # permite `python -m carrinho ...`
dados/
  catalogo.json
  carrinhos/<comprador_id>.json
tests/
  test_salvar.py
  test_recuperar.py
  test_cli.py
```

Princípios:
- As funções de domínio não leem o relógio nem imprimem nada. Recebem `agora` e devolvem um objeto de resultado, e a CLI cuida de imprimir e do código de saída.
- `salvar.py` e `recuperar.py` não importam um ao outro. O único contrato entre eles é o arquivo JSON (seção 3).
- Só biblioteca padrão: `re`, `json`, `dataclasses`, `datetime`, `decimal`, `pathlib`, `os`, `argparse`.
- Nada de `logging` e nada de imprimir itens fora da saída normal do comando.

## 2. Dinheiro e datas

- **Preços** usam `Decimal` no código e string no JSON (`"12.50"`), para evitar erro de arredondamento de `float` no total (2.2). Na tela aparecem como `R$ 1.234,50`. **[B decide]**: o tipo do campo `preco_no_salvamento` não estava fixado na interface combinada.
- **Datas** usam `datetime` com fuso (`aware`). `salvo_em` é gravado com `agora.isoformat()`, por exemplo `"2026-12-09T14:30:00-03:00"`. Na CLI, `agora = datetime.now().astimezone()`.
- **Validade:** `validade = salvo_em + timedelta(days=7)`. O carrinho vale enquanto `agora - salvo_em <= timedelta(days=7)` (P9).

## 3. Formatos de arquivo

### 3.1 Carrinho salvo: `dados/carrinhos/<comprador_id>.json` (interface combinada)

```json
{
  "comprador_id": "C1",
  "empresa_id": "E1",
  "salvo_em": "2026-12-09T14:30:00-03:00",
  "itens": [
    {"codigo": "P001", "fornecedor": "Papelaria Sul", "quantidade": 10, "preco_no_salvamento": "12.50"}
  ]
}
```

Só esses campos são gravados. Descrição e quantidade mínima não vão para o arquivo: ao abrir, a descrição vem do catálogo, e o mínimo não é revalidado (fora do escopo).

### 3.2 Carrinho atual: entrada do comando `salvar` (P7)

É um arquivo JSON informado pelo comprador, com os itens já completos, como se fosse o carrinho da sessão:

```json
{
  "itens": [
    {"codigo": "P001", "descricao": "Papel A4", "fornecedor": "Papelaria Sul",
     "preco": "12.50", "quantidade": 10, "quantidade_minima": 10}
  ]
}
```

### 3.3 Catálogo: `dados/catalogo.json`

```json
{
  "P001": {"descricao": "Papel A4", "fornecedor": "Papelaria Sul",
           "preco": "12.50", "estoque": 300, "quantidade_minima": 10}
}
```

O catálogo é um dicionário indexado por `codigo`, e o código é único no catálogo. A CLI carrega o arquivo e passa o dicionário a `abrir_carrinho`, com os preços já convertidos para `Decimal`.

## 4. Módulo `salvar` (Pessoa A)

```python
@dataclass
class Resultado:
    ok: bool
    mensagens: list[str]   # confirmação (1.1) ou uma linha por erro (1.5, 3.1, 4.2)
    itens: list[dict]      # os mesmos itens recebidos, sem alteração (3.1)

def salvar_carrinho(comprador_id, empresa_id, itens, agora, *, pasta=PASTA_CARRINHOS) -> Resultado
```

`pasta` é um parâmetro opcional, só com nome (keyword-only), com padrão `Path("dados/carrinhos")`. Com ele, os testes usam `tmp_path` e conseguem simular uma falha de gravação. **[B decide]**: é um acréscimo compatível à interface combinada, mas precisa de aviso.

As validações seguem esta ordem e param no primeiro tipo de erro encontrado:

0. **ID inválido (P12):** se `comprador_id` não passa no padrão da seção 8, devolve `ok=False` com `"Identificador de comprador inválido."` e não toca no disco.
1. **Vazio (1.5):** se `itens == []`, devolve `ok=False` com a mensagem `"Carrinho vazio: não há o que salvar."` e não toca no disco.
2. **Mínimo (4.1–4.3):** verifica todos os itens e junta as violações (`quantidade < quantidade_minima`). Se houver alguma, devolve `ok=False` com uma linha por item, no formato `"Item P001 (Papelaria Sul): quantidade 5 abaixo do mínimo de 10 unidades."`, e não toca no disco.
3. **Gravação atômica (1.1, 3.1):**
   - cria a pasta, se necessário (`mkdir(parents=True, exist_ok=True)`);
   - escreve em `<comprador_id>.json.tmp` na mesma pasta;
   - faz `os.replace(tmp, destino)`, que é atômico no mesmo sistema de arquivos, de modo que o arquivo anterior só é trocado se a escrita terminou;
   - qualquer `OSError` remove o `.tmp` (se existir) e devolve `ok=False` com `"Não foi possível salvar o carrinho. Tente novamente com o mesmo comando."` e os itens intactos.
4. **Sucesso:** devolve `ok=True` com `"Carrinho salvo com N item(ns). Válido até DD/MM/AAAA HH:MM."`, onde a validade é `agora + 7 dias`.

Salvar de novo substitui o carrinho anterior e reinicia o prazo (P3).

Para simular a falha nos testes (3.1), o `pasta` aponta para um caminho que é um arquivo comum, em vez de uma pasta. Isso funciona igual no Windows e no Linux, ao contrário de usar permissões de escrita. Para testar que "não fica arquivo pela metade", usa-se `monkeypatch` em `os.replace` para que ele levante `OSError` e verifica-se que o arquivo anterior ficou igual e que não sobrou nenhum `.tmp`.

## 5. Módulo `recuperar` (Pessoa B)

```python
@dataclass
class ItemAberto:
    codigo: str
    descricao: str | None          # None se saiu do catálogo
    fornecedor: str
    quantidade: int
    preco_no_salvamento: Decimal
    preco_atual: Decimal | None    # None se saiu do catálogo
    disponivel: bool               # False se estoque 0 ou fora do catálogo (P6)
    preco_alterado: bool           # preco_atual existe e é diferente do preço no salvamento

@dataclass
class CarrinhoAberto:
    itens: list[ItemAberto]
    total: Decimal                 # soma de preco_atual × quantidade só dos disponíveis (2.2)
    avisos: list[str]              # por exemplo, o aviso de expiração (1.4)

def abrir_carrinho(comprador_id, catalogo, agora, *, pasta=PASTA_CARRINHOS) -> CarrinhoAberto
```

- Com `comprador_id` inválido (P12), levanta `ValueError("Identificador de comprador inválido.")`, que a CLI converte em mensagem e saída 1. **[B decide]**: `CarrinhoAberto` não tem campo de erro, por isso a proposta usa exceção.
- Se não existe arquivo, devolve um carrinho vazio com o aviso `"Nenhum carrinho salvo."`. **[B decide]**: a spec não define esta mensagem.
- **Expirado (1.4):** devolve um carrinho vazio com `"Seu carrinho salvo expirou (salvo em DD/MM/AAAA)."`.
- **P10 (proposta):** o arquivo expirado é **ignorado, não apagado**. Assim `abrir` só lê, o que é mais simples e mais fácil de testar. **[B decide]**
- **Estoque parcial** (`0 < estoque < quantidade`) continua disponível (P6).

## 6. CLI

```
python -m carrinho salvar --comprador C1 --empresa E1 --carrinho meu_carrinho.json
python -m carrinho abrir  --comprador C1
```

- A CLI usa `argparse`. A função `main(argv) -> int` devolve o código de saída, o que permite testá-la sem subprocesso.
- **Códigos de saída:** 0 quando dá certo, 1 em qualquer erro de negócio ou de gravação (3.1, 4.2).
- **`salvar`:** lê o carrinho atual, chama `salvar_carrinho`, imprime `mensagens` (as de erro vão para `stderr`) e devolve 0 ou 1 conforme `ok`.
- **`abrir`:** lê o catálogo, chama `abrir_carrinho` e imprime uma linha por item, o total e os avisos. Um exemplo de saída fica para a etapa 3:
  ```
  P001  Papel A4        10 x R$ 12,50
  P002  Toner HP         2 x R$ 310,00 (preço alterado; era R$ 290,00)
  P003  Caneta azul     50 x R$ 1,20   [INDISPONÍVEL]
  Total: R$ 745,00
  1 item(ns) indisponível(is) fora do total
  ```
- **Arquivo de entrada ausente ou malformado (P11, decidido):** se o carrinho atual (`salvar`) ou o catálogo (`abrir`) não existir ou não for um JSON válido, a CLI mostra `"Não foi possível ler o arquivo ARQUIVO."` e sai com 1, sem detalhar o conteúdo.

## 7. Testes

- Cada teste usa `tmp_path` como `pasta` e nunca toca em `dados/` de verdade.
- `agora` é fixo nos testes, por exemplo `datetime(2026, 12, 9, 14, 30, tzinfo=timezone(timedelta(hours=-3)))`.
- Os valores esperados (datas de validade, totais, mensagens) são escritos à mão no teste.
- Pessoa B não depende de `salvar.py`: os testes de `recuperar` gravam o JSON da seção 3.1 direto no disco (é isso que o critério 1.3 pede).
- Os nomes dos testes estão na tabela critério → teste da spec.

## 8. Riscos e limitações

| Risco | Tratamento |
|---|---|
| Sem limite de itens (P5) | Aceito no laboratório. Um arquivo muito grande seria lento, mas não quebra nada. |
| Dois `salvar` ao mesmo tempo para o mesmo comprador | O último a gravar vence. A gravação atômica evita arquivo corrompido, mas não evita perder uma das duas versões. Fica fora do escopo. |
| Fuso horário | Usar `datetime` com fuso em todo lugar. Comparar um `datetime` sem fuso com um com fuso levanta erro, e esse erro aparece cedo nos testes. |
| `comprador_id` usado como nome de arquivo | Um ID com `/` ou `..` escaparia da pasta. **Decidido (P12):** só são aceitos letras, números, `-` e `_` (`re.fullmatch(r"[A-Za-z0-9_-]+", comprador_id)`). Qualquer outro ID é recusado por `salvar_carrinho` e `abrir_carrinho` antes de tocar no disco, com `"Identificador de comprador inválido."` e saída 1 na CLI. |
| Dados do carrinho em log | Não há `logging`. As mensagens de erro não listam itens, exceto o código e o fornecedor do item abaixo do mínimo (4.2), que a spec exige. |
