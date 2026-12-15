# Classificador de chaves Pix

Projeto de uma ferramenta para classificar, validar e formatar chaves Pix. O escopo do PRD abrange CPF, CNPJ, e-mail, telefone e chave aleatória, com validação avulsa e em lote por CSV. Dupla: Jéssica e Rebecca.

> **Estado atual:** a CLI e a Web validam chaves avulsas dos tipos CPF, CNPJ numérico, e-mail, telefone e EVP. O processamento de CSV está previsto no projeto.

## O que há aqui

| Arquivo                                                                                    | Conteúdo                                                                                                    |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| [docs/prd.md](docs/prd.md)                                                                 | PRD: objetivos, histórias com critérios Dado/Quando/Então, decisões de interação e perguntas em aberto.     |
| [docs/design.md](docs/design.md)                                                           | Mini design doc: arquitetura proposta para a CLI e a Web, alternativas consideradas e riscos.               |
| [docs/prototipo/](docs/prototipo/)                                                         | Protótipo da tela Web exportado do Claude Design, com o fluxo, os estados e as alternativas A e B.          |

## Abrir o protótipo

Abra o arquivo [Classificador de chaves PIX · Protótipo Web.html](<docs/prototipo/Classificador de chaves PIX · Protótipo Web.html>) em um navegador. Não é preciso instalar nada. Com internet, as fontes IBM Plex são carregadas; sem ela, o navegador usa uma fonte do sistema.

As pranchetas aparecem uma abaixo da outra e são interativas. Dá para digitar chaves, usar os exemplos sintéticos e processar os CSVs de exemplo.

| Grupo        | Pranchetas                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| Fluxo        | Tela inicial → chave avulsa validada → CSV selecionado → processando o lote → lote concluído                       |
| Estados      | CPF com dígito inválido, CSV sem a coluna `chave`, CSV vazio, lote com 1 chave, lote com 10.000 chaves, repetidas |
| Alternativas | A (só download) e B (opção de mascarar), com a nota que registra a escolha da alternativa B                       |

Todas as chaves do protótipo são sintéticas.

## Código

### Rodar a CLI

Com o Node.js disponível, entre na pasta `jessica-e-rebecca` e execute os exemplos abaixo. A CLI funciona sem instalar dependências.

```sh
node src/cli.js validar "529.982.247-25"
node src/cli.js validar "529.982.247-26"
```

O primeiro comando mostra o CPF normalizado como `52998224725` e formatado como `529.982.247-25`. O segundo mostra que o CPF é inválido por causa do dígito verificador.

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
