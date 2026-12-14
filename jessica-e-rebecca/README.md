# Classificador de chaves Pix

Especificação e protótipo de uma ferramenta que classifica, valida e formata chaves Pix (CPF, CNPJ, e-mail, telefone e chave aleatória), uma por vez ou em lote, a partir de uma planilha CSV. Dupla: Jéssica e Rebecca.

> **Estado atual:** esta pasta contém só documentação e o protótipo da tela Web. Ainda não há código da CLI nem da Web neste repositório.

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

A implementação ainda não começou neste repositório. O [PRD](docs/prd.md) e o [mini design doc](docs/design.md) descrevem o que será construído: uma CLI em Node.js e uma página Web estática que compartilham o mesmo núcleo de regras.

O ponto de partida é o protótipo de CLI do repositório [jessisaway/validador-documentos](https://github.com/jessisaway/validador-documentos), que valida uma chave por vez. Os casos de referência estão no [`data/seed.json`](https://github.com/jessisaway/validador-documentos/blob/main/data/seed.json) desse repositório. Esse protótipo aceita formatos que a nova versão vai rejeitar, como CNPJ alfanumérico, telefone sem `+55` e EVP sem hífens. Por isso, ele não é a ferramenta descrita no PRD.
