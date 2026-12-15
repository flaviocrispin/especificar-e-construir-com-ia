# Classificador de chaves Pix

Projeto de uma ferramenta para classificar, validar e formatar chaves Pix. O escopo do PRD abrange CPF, CNPJ, e-mail, telefone e chave aleatória, com validação avulsa e em lote por CSV. Dupla: Jéssica e Rebecca.

A CLI já valida chaves avulsas. O leitor compartilhado de CSV também foi implementado e testado. A página Web executável, o comando de lote e a exportação com máscara estão em desenvolvimento.

## Tutorial rápido

Com Node.js instalado, execute a partir da raiz do repositório:

```sh
cd jessica-e-rebecca
node src/cli.js validar "529.982.247-25"
```

A CLI apresenta o tipo CPF, a chave válida, o valor normalizado `52998224725` e o valor formatado `529.982.247-25`.

## Guias de uso

### Conferir uma chave inválida

Na pasta `jessica-e-rebecca`, execute `node src/cli.js validar "529.982.247-26"`. A CLI informa que o dígito verificador é inválido. O exemplo usa dados sintéticos.

### Rodar os testes

Na mesma pasta, execute `node --test`. A suíte usa o executor nativo do Node.js e cobre a validação avulsa, a CLI e a leitura de CSV.

### Abrir o protótipo Web

Abra o [protótipo HTML](<docs/prototipo/Classificador de chaves PIX · Protótipo Web.html>) no navegador. As pranchetas incluem validação avulsa e exemplos sintéticos de seleção, processamento e exportação de CSV. É possível percorrer também os estados de erro e as opções de mascaramento.

## Referência

| Comando                             | Comportamento                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `node src/cli.js validar "<chave>"` | Recebe uma chave entre aspas e mostra tipo, validade e formatos ou motivo de erro. |
| `node src/cli.js --help`            | Mostra a instrução de uso da CLI.                                                  |
| `node --test`                       | Executa a suíte automatizada.                                                      |

| Documento                                                         | Conteúdo                                                                                                                                                         |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [PRD](docs/prd.md)                                                | Objetivos, escopo e histórias do produto.                                                                                                                        |
| [Constituição](docs/constituicao.md)                              | Princípios compartilhados por todas as funcionalidades.                                                                                                          |
| [Plano geral de implementação](docs/plano-implementacao-geral.md) | Etapas, andamento e responsabilidades da dupla.                                                                                                                  |
| Validação avulsa                                                  | [Spec](docs/specs/002-validacao-avulsa/spec.md), [plano técnico](docs/specs/002-validacao-avulsa/plan.md) e [tarefas](docs/specs/002-validacao-avulsa/tasks.md). |
| Lote CSV                                                          | [Spec](docs/specs/001-lote-csv/spec.md), [plano técnico](docs/specs/001-lote-csv/plan.md) e [tarefas](docs/specs/001-lote-csv/tasks.md).                         |

## Explicação

As regras de validação e as mensagens ficam em `src/core/`. A CLI usa o núcleo hoje e a Web foi projetada para reutilizá-lo, de modo que as duas interfaces apliquem as mesmas regras. O leitor em `src/lote/leitura.js` verifica a estrutura e os limites do CSV antes da classificação. A arquitetura é local e usa APIs nativas. [Design técnico](docs/design.md)
