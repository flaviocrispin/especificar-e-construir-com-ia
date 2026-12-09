# Exemplos de uso: fluxo e erros ao salvar

> Autoria: Pessoa A. Base: `docs/spec.md` e `docs/design.md`.
> Os valores foram calculados à mão e servem de referência para os testes.
> As saídas de `abrir` seguem o formato proposto no design e dependem da aprovação da Pessoa B.

## Dados usados nos exemplos

- **Comprador:** `C1` (Ana), da empresa `E1`.
- **Instante do salvamento (`agora`):** 09/12/2026 14:30, horário de Brasília (`2026-12-09T14:30:00-03:00`).
- **Validade:** 09/12/2026 14:30 + 7 dias = **16/12/2026 14:30**.

O carrinho atual de Ana fica em `carrinho_ana.json`. São três itens de dois fornecedores:

```json
{
  "itens": [
    {"codigo": "P001", "descricao": "Papel A4", "fornecedor": "Papelaria Sul",
     "preco": "12.50", "quantidade": 10, "quantidade_minima": 10},
    {"codigo": "P002", "descricao": "Toner HP 85A", "fornecedor": "Info Distribuidora",
     "preco": "290.00", "quantidade": 2, "quantidade_minima": 1},
    {"codigo": "P003", "descricao": "Caneta azul", "fornecedor": "Papelaria Sul",
     "preco": "1.20", "quantidade": 50, "quantidade_minima": 50}
  ]
}
```

Nos exemplos, as mensagens de erro saem em `stderr`, e o código de saída aparece entre colchetes.

---

## Parte 1. Fluxo principal

### Exemplo 1. Salvar com sucesso (J1; critérios 1.1 e 4.3)

```
$ python -m carrinho salvar --comprador C1 --empresa E1 --carrinho carrinho_ana.json
Carrinho salvo com 3 item(ns). Válido até 16/12/2026 14:30.
[saída 0]
```

Os itens P001 (10 de mínimo 10) e P003 (50 de mínimo 50) estão exatamente no mínimo e
são aceitos (4.3).

Arquivo gravado em `dados/carrinhos/C1.json`:

```json
{
  "comprador_id": "C1",
  "empresa_id": "E1",
  "salvo_em": "2026-12-09T14:30:00-03:00",
  "itens": [
    {"codigo": "P001", "fornecedor": "Papelaria Sul", "quantidade": 10, "preco_no_salvamento": "12.50"},
    {"codigo": "P002", "fornecedor": "Info Distribuidora", "quantidade": 2, "preco_no_salvamento": "290.00"},
    {"codigo": "P003", "fornecedor": "Papelaria Sul", "quantidade": 50, "preco_no_salvamento": "1.20"}
  ]
}
```

Descrição e quantidade mínima não são gravadas (design, seção 3.1).

### Exemplo 2. Recuperar quatro dias depois, sem mudanças (J2; critérios 1.2 e 1.3)

Em 13/12/2026, Ana roda o comando em outro terminal. O catálogo tem os mesmos preços, e todos os itens têm estoque.

```
$ python -m carrinho abrir --comprador C1
P001  Papel A4          10 x R$ 12,50
P002  Toner HP 85A       2 x R$ 290,00
P003  Caneta azul       50 x R$ 1,20
Total: R$ 765,00
[saída 0]
```

Conta: 10 × 12,50 = 125,00; 2 × 290,00 = 580,00; 50 × 1,20 = 60,00. Total: 125,00 + 580,00 + 60,00 = **765,00**.

### Exemplo 3. Recuperar com mudanças (J3; critérios 2.1, 2.2 e 2.3; P1, P2 e P6)

Também em 13/12/2026, mas agora o catálogo mudou:
- o toner P002 subiu para R$ 310,00 e tem estoque 1, menor que as 2 unidades salvas;
- a caneta P003 está com estoque 0.

```
$ python -m carrinho abrir --comprador C1
P001  Papel A4          10 x R$ 12,50
P002  Toner HP 85A       2 x R$ 310,00 (preço alterado; era R$ 290,00)
P003  Caneta azul       50 x R$ 1,20   [INDISPONÍVEL]
Total: R$ 745,00
1 item(ns) indisponível(is) fora do total
[saída 0]
```

- P003 aparece marcado, mas continua no carrinho (2.1), e o resumo abaixo do total mostra a segunda forma do aviso (P1).
- P002 continua disponível, porque o estoque parcial (1 de 2) não torna o item indisponível (P6). Ele entra no total com o preço atual (2.3).
- Conta: 10 × 12,50 = 125,00; 2 × 310,00 = 620,00; P003 fica fora. Total: 125,00 + 620,00 = **745,00** (2.2).

Se P003 tivesse saído do catálogo, a linha seria igual, com `[INDISPONÍVEL]` (P6). A
forma de exibir a descrição nesse caso fica com a Pessoa B, porque ela não está no
arquivo salvo.

### Exemplo 4. Carrinho expirado (J5; critério 1.4)

Em 19/12/2026, dez dias depois do salvamento:

```
$ python -m carrinho abrir --comprador C1
Seu carrinho salvo expirou (salvo em 09/12/2026).
[saída 0]
```

No limite, em 16/12/2026 às 14:30, o carrinho ainda vale (P9).

---

## Parte 2. Erros ao salvar

Em todos os erros, o carrinho **não** é salvo. Se já havia um `dados/carrinhos/C1.json`,
ele continua exatamente igual: o mesmo conteúdo e o mesmo `salvo_em`.

### Exemplo 5. Carrinho vazio (critério 1.5)

`carrinho_vazio.json`:

```json
{"itens": []}
```

```
$ python -m carrinho salvar --comprador C1 --empresa E1 --carrinho carrinho_vazio.json
Carrinho vazio: não há o que salvar.
[saída 1]
```

### Exemplo 6. Itens abaixo do mínimo (J4; critérios 4.1 e 4.2)

`carrinho_abaixo.json` é igual ao de Ana, com duas diferenças: P001 tem quantidade **5** e P003 tem quantidade **20**.

```
$ python -m carrinho salvar --comprador C1 --empresa E1 --carrinho carrinho_abaixo.json
Item P001 (Papelaria Sul): quantidade 5 abaixo do mínimo de 10 unidades.
Item P003 (Papelaria Sul): quantidade 20 abaixo do mínimo de 50 unidades.
[saída 1]
```

- Aparece uma linha por item que viola a regra, na ordem do carrinho.
- P002 (2 de mínimo 1) está certo e não aparece.
- Basta um item abaixo do mínimo para bloquear o carrinho inteiro (4.1).

### Exemplo 7. Falha na gravação (critério 3.1)

A pasta `dados/carrinhos` não permite escrita, ou o disco está cheio:

```
$ python -m carrinho salvar --comprador C1 --empresa E1 --carrinho carrinho_ana.json
Não foi possível salvar o carrinho. Tente novamente com o mesmo comando.
[saída 1]
```

- `carrinho_ana.json` continua igual, e o `Resultado` devolve os três itens sem alteração.
- O `C1.json` anterior, se existia, continua íntegro, e não sobra nenhum `C1.json.tmp` na pasta.

### Exemplo 8. Arquivo do carrinho atual ausente ou malformado (P11)

```
$ python -m carrinho salvar --comprador C1 --empresa E1 --carrinho nao_existe.json
Não foi possível ler o arquivo nao_existe.json.
[saída 1]
```

A mensagem é a mesma se o arquivo existe mas não é um JSON válido. O conteúdo do arquivo não aparece na mensagem.

### Exemplo 9. `comprador_id` inválido (P12)

```
$ python -m carrinho salvar --comprador ../C1 --empresa E1 --carrinho carrinho_ana.json
Identificador de comprador inválido.
[saída 1]
```

Nenhum arquivo é criado, nem dentro nem fora de `dados/carrinhos`. IDs como `C1`,
`comprador-07` e `ana_souza` são aceitos. IDs como `../C1`, `C 1`, `C1/x` e o ID vazio são recusados.

### Ordem das verificações

Quando há mais de um problema, aparece só o primeiro tipo de erro, nesta ordem
(design, seção 4):

1. arquivo do carrinho atual ilegível (P11; a CLI verifica antes de chamar `salvar_carrinho`);
2. `comprador_id` inválido (P12);
3. carrinho vazio (1.5);
4. itens abaixo do mínimo (4.1 e 4.2), com todos os itens listados;
5. falha na gravação (3.1).

Exemplo: `--comprador ../C1` com `carrinho_abaixo.json` mostra só "Identificador de comprador inválido.".
