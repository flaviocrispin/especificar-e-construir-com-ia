# Contrato do motor (v1)

Complemento do [`design.md`](design.md). Exemplo executável em `tests/contrato/exemplo_v1.json` (criado na tarefa 0.4 do plano).

`POST /api/motor/detectar`, com o header `X-Motor-Secret` igual a `MOTOR_SECRET`.

```json
// requisição
{ "versao": 1,
  "cotacoes": [ { "id": "uuid", "encerrada_em": "2026-03-02T15:00:00Z",
      "vencedor_id": "uuid | null",
      "propostas": [ { "fornecedor_id": "uuid", "total_centavos": 100000,
                       "atualizada_em": "2026-03-01T10:00:00Z",
                       "avaliacao": "4.50 | null" } ] } ] }
// resposta
{ "versao": 1,
  "vencedores": { "<cotacao_id>": "<fornecedor_id> | null" },
  "alertas": [ { "regra": "R1|R2|R3", "fingerprint": "sha256 em hexadecimal",
                 "fornecedores": ["uuid"], "cotacoes": ["uuid"],
                 "evidencias": { "...": "números que justificam o alerta" } } ] }
```

O motor define vencedores e alertas: há uma única implementação do desempate (menor total, maior `avaliacao`, `atualizada_em` mais antiga, menor `fornecedor_id`; `avaliacao` nula fica atrás).

- `vencedor_id` preenchido: a cotação já foi decidida antes. O motor devolve esse valor sem recalcular, para que uma avaliação nova não troque vencedores antigos.
- `vencedor_id` ausente ou nulo: o motor calcula o vencedor.
- `fingerprint`: calculado só pelo motor. É `sha256("regra|fornecedores ordenados|cotações ordenadas")`, exceto na R1, em que as cotações ficam vazias (`"R1|<fornecedor>|"`): existe um único alerta R1 por fornecedor, atualizado a cada análise. O backend faz o *upsert* por esse campo e não recalcula.
- Entrada inválida é recusada inteira, com mensagem que diz o campo: data sem fuso horário, total que não seja inteiro positivo, fornecedor repetido numa cotação, `vencedor_id` que não está entre as propostas, `avaliacao` fora de 1 a 5 e id de cotação repetido. No endpoint, isso vira resposta 422.
- `avaliacao`: média das notas do fornecedor na categoria no momento do envio, como string decimal, ou `null` se ele nunca foi avaliado.

 Valores trafegam em centavos inteiros. Percentuais e CV são calculados com `Decimal` e devolvidos como string. O CV usa `statistics.pstdev`, porque as propostas são a população inteira da cotação, e não uma amostra. Mudar o contrato exige subir `versao` e atualizar este documento, o `design.md`, os dois lados e os testes de contrato.
