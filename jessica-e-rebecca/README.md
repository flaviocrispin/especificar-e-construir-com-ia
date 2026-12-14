# Classificador de chaves Pix

Projeto de uma ferramenta para classificar, validar e formatar chaves Pix. O escopo do PRD abrange CPF, CNPJ, e-mail, telefone e chave aleatória, com validação avulsa e em lote por CSV. Dupla: Jéssica e Rebecca.

> **Estado atual:** a CLI valida chaves avulsas dos tipos CPF, CNPJ numérico e EVP. E-mail, telefone, a interface Web e o processamento de CSV estão previstos no projeto.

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

O comando `validar` usa o [núcleo de validação desta branch](src/core/index.js). O [PRD](docs/prd.md) reúne os critérios de aceite e o [mini design doc](docs/design.md) descreve a integração planejada com a Web e o lote CSV.
