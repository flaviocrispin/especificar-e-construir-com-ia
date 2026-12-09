# Contrato do motor (v1)

Complemento do [`design.md`](design.md). Exemplo executável em `tests/contrato/exemplo_v1.json` (criado na tarefa 0.4 do plano).

`POST /api/motor/detectar`, com o header `X-Motor-Secret` igual a `MOTOR_SECRET`.

```json
// requisição
{ "versao": 1,
  "cotacoes": [ { "id": "uuid", "encerrada_em": "2026-03-02T15:00:00Z",
      "propostas": [ { "fornecedor_id": "uuid", "total_centavos": 100000,
                       "atualizada_em": "2026-03-01T10:00:00Z" } ] } ] }
// resposta
{ "versao": 1,
  "vencedores": { "<cotacao_id>": "<fornecedor_id> | null" },
  "alertas": [ { "regra": "R1|R2|R3", "fornecedores": ["uuid"], "cotacoes": ["uuid"],
                 "evidencias": { "...": "números que justificam o alerta" } } ] }
```

O motor define vencedores e alertas: há uma única implementação do desempate. Valores trafegam em centavos inteiros. Percentuais e CV são calculados com `Decimal` e devolvidos como string. O CV usa `statistics.pstdev`, porque as propostas são a população inteira da cotação, e não uma amostra. Mudar o contrato exige subir `versao` e atualizar este documento, o `design.md`, os dois lados e os testes de contrato.
