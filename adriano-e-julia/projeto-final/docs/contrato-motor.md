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
- `fingerprint`: calculado só pelo motor. É `sha256("regra|fornecedores ordenados|cotações ordenadas")`, com os ids de cada lista separados por vírgula (os ids são UUIDs, que não têm `|` nem `,`), exceto na R1, em que as cotações ficam vazias (`"R1|<fornecedor>|"`): existe um único alerta R1 por fornecedor em cada categoria, atualizado a cada análise. O backend faz o *upsert* por categoria e fingerprint e não recalcula.
- Entrada inválida é recusada inteira, com mensagem que diz o campo: data sem fuso horário, total que não seja inteiro positivo, fornecedor repetido numa cotação, `vencedor_id` que não está entre as propostas, `avaliacao` fora de 1 a 5 e id de cotação repetido. No endpoint, isso vira resposta 422.
- `avaliacao`: média das notas do fornecedor na categoria no momento do envio, como string decimal, ou `null` se ele nunca foi avaliado.

 Valores trafegam em centavos inteiros. Percentuais e CV são calculados com `Decimal` e devolvidos como string. O CV usa `statistics.pstdev`, porque as propostas são a população inteira da cotação, e não uma amostra. Mudar o contrato exige subir `versao` e atualizar este documento, o `design.md`, os dois lados e os testes de contrato.

## Respostas do endpoint

O endpoint é um adaptador fino em `api/motor/detectar.py`. A conversão entre JSON e modelos fica em `motor/contrato.py`. As checagens seguem esta ordem, para que quem não tem o segredo não descubra nada sobre o formato:

| Situação | Status | Corpo |
|---|---|---|
| `MOTOR_SECRET` não configurado no servidor | 500 | `{"erro": "motor sem segredo configurado"}` (falha fechada) |
| `X-Motor-Secret` ausente ou diferente | 401 | `{"erro": "não autorizado"}` |
| Método diferente de POST | 405 | `{"erro": "..."}` |
| Sem `Content-Length` | 411 | `{"erro": "..."}` |
| `Content-Length` que não é um inteiro ASCII de até 10 dígitos | 400 | `{"erro": "..."}` |
| Corpo acima de 1 MiB (1.048.576 bytes) | 413 | `{"erro": "..."}` |
| Corpo menor que o `Content-Length`, ou que não chega em 10 s | 400 ou 408 | `{"erro": "..."}` |
| JSON inválido ou que não é um objeto | 400 | `{"erro": "..."}` |
| `versao` diferente de 1, campo ausente, tipo errado ou dado recusado pelos modelos | 422 | `{"erro": "<mensagem que diz o campo>"}` |
| Erro inesperado no motor | 500 | `{"erro": "erro interno"}`, sem detalhes |
| Sucesso | 200 | resposta do contrato v1 |

- Tipos aceitos na requisição:
  - `id`, `fornecedor_id` e `vencedor_id`: strings não vazias. `vencedor_id` é o único campo opcional.
  - `total_centavos`: inteiro de 1 até 2^63 − 1 (o `bigint` do banco); string e número com casas decimais são recusados.
  - Datas: `AAAA-MM-DDTHH:MM:SS`, hora de 00 a 23, com frações opcionais de até 6 dígitos, sempre em UTC, terminando em `Z` ou `+00:00`.
  - `avaliacao`: obrigatória em toda proposta, como string só com dígitos e ponto (`"4.50"`) ou `null`. Número JSON é recusado, para não passar por `float`.
- O corpo só é lido depois das checagens de segredo, método e `Content-Length`. Todo método HTTP, inclusive `HEAD` e `OPTIONS`, passa pela mesma ordem. Toda resposta leva `Cache-Control: no-store`.
- `X-Correlation-Id`: se vier com até 64 caracteres entre letras, dígitos e hífen, é repetido na resposta e no log; caso contrário, o endpoint gera um novo.
- A leitura do corpo tem timeout de 10 segundos, e o corpo só é lido depois de conferido o `Content-Length`.
- Log: uma linha JSON por requisição, com `evento`, `correlation_id`, `status`, `versao`, `n_cotacoes`, `alertas_por_regra` e `duracao_ms`. Nunca contém preços, mensagens de erro de validação nem o corpo da requisição.
