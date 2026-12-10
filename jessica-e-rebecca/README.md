# Validador de chaves Pix

Classifica uma chave Pix, valida seu formato e devolve o resultado em JSON. A CLI reconhece CPF, CNPJ, e-mail, telefone e chave aleatória (EVP) e verifica os dígitos verificadores de CPF e CNPJ.

## Comece aqui

Você precisa do Node.js 22 ou superior. O projeto usa apenas módulos nativos.

Abra o terminal na raiz do repositório e execute o comando abaixo.

```bash
node src/cli.js "529.982.247-25"
```

A saída mostra o tipo da chave, sua validade e as versões normalizada e formatada.

```json
{
  "tipo": "CPF",
  "valido": true,
  "normalizada": "52998224725",
  "formatada": "529.982.247-25"
}
```

## Como fazer

### Conferir uma chave inválida

```bash
node src/cli.js "529.982.247-24"
```

A CLI identifica a entrada como CPF, retorna `"valido": false` e informa `CPF com dígitos verificadores inválidos.` no campo `erro`.

### Rodar os testes automatizados

```bash
npm test
```

## Referência

| Comando                   | Comportamento                                   |
| ------------------------- | ----------------------------------------------- |
| `node src/cli.js "CHAVE"` | Valida uma chave e imprime o resultado em JSON. |
| `node src/cli.js --help`  | Exibe as instruções de uso.                     |
| `npm test`                | Executa a suíte automatizada.                   |

| Campo         | Significado                                                                 |
| ------------- | --------------------------------------------------------------------------- |
| `tipo`        | `CPF`, `CNPJ`, `EMAIL`, `TELEFONE`, `EVP` ou `null` para tipo desconhecido. |
| `valido`      | Indica se a entrada passou na validação.                                    |
| `normalizada` | Chave em formato compacto ou `null` quando inválida.                        |
| `formatada`   | Chave para exibição ou `null` quando inválida.                              |
| `erro`        | Motivo apresentado quando a entrada é inválida.                             |

A CLI retorna `0` para chave válida ou consulta de ajuda, `1` para chave inválida e `2` para uso incorreto.

## Por que funciona assim

A CLI chama o classificador, que usa módulos específicos para validar e formatar a chave. Essa divisão permite testar as regras diretamente. A validação é local e cobre o formato da chave e, quando aplicável, seus dígitos verificadores.

A versão atual recebe uma chave por vez. O processamento de CSV e a interface Web estão descritos no [PRD](docs/prd.md). As decisões técnicas e as alternativas estão no [mini design doc](docs/design.md).
