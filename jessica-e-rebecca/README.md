# Classificador de chaves Pix

Projeto de uma ferramenta para classificar, validar e formatar chaves Pix. O escopo do PRD abrange CPF, CNPJ, e-mail, telefone e chave aleatória, com validação avulsa e em lote por CSV. Dupla: Jéssica e Rebecca.

> **Estado atual:** a CLI e a Web validam chaves avulsas dos tipos CPF, CNPJ numérico, e-mail, telefone e EVP. O processamento de CSV está previsto no projeto.
A CLI já valida chaves avulsas. O leitor compartilhado de CSV também foi implementado e testado. A página Web executável, o comando de lote e a exportação com máscara estão em desenvolvimento.

## Tutorial rápido

Com Node.js instalado, execute a partir da raiz do repositório:

```sh
cd jessica-e-rebecca
node src/cli.js validar "529.982.247-25"
```

A CLI apresenta o tipo CPF, a chave válida, o valor normalizado `52998224725` e o valor formatado `529.982.247-25`.

### Abrir a Web

A página fica em [web/](web/) e importa o mesmo núcleo e a mesma tabela de mensagens da CLI. Como o navegador só carrega módulos JavaScript por HTTP, é preciso servir a pasta `jessica-e-rebecca` inteira, e não apenas `web/`. Abrir o `index.html` com duplo clique não funciona.

1. Entre na pasta `jessica-e-rebecca` e sirva-a com qualquer servidor estático. Com Python:

   ```sh
   python -m http.server 8000
   ```

2. Abra <http://localhost:8000/web/> no navegador.
3. Leia o aviso **Use apenas dados sintéticos** no topo da página. Clique em **Entendi** para fechá-lo e continuar.
4. Digite uma chave no campo **Chave PIX**, por exemplo `529.982.247-25`, e clique em **Validar chave** ou pressione Enter. Os botões de **Exemplos sintéticos** preenchem o campo com chaves prontas.
5. Confira o resultado:
   - chave válida: tipo, selo **Válida** e as versões normalizada (`52998224725`) e formatada (`529.982.247-25`);
   - chave inválida: tipo, quando reconhecido, selo **Inválida** e o motivo. Com `529.982.247-26`, o motivo é `dígito verificador inválido`.
6. Valide outra chave. O novo resultado substitui o anterior.

Para encerrar, pressione Ctrl+C no terminal do servidor. A Web mostra o mesmo tipo, validade, formatos e motivo que a CLI; o teste [tests/web-avulsa.test.js](tests/web-avulsa.test.js) compara as duas interfaces e roda com `node --test`.

O comando `validar` e a Web usam o [núcleo de validação desta branch](src/core/index.js). O [PRD](docs/prd.md) reúne os critérios de aceite e o [mini design doc](docs/design.md) descreve a integração planejada com a Web e o lote CSV.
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
