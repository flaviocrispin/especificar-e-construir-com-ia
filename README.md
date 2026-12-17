# Desapega Aí

Aplicação web para anunciar e encontrar produtos usados, para venda ou doação. Ela aproxima quem tem itens em bom estado parados em casa de quem procura usados baratos ou gratuitos.

Projeto acadêmico de **Amanda e Camilla** para o módulo **Especificar e Construir com IA**, desenvolvido com especificação antes do código (SDD, _Spec-Driven Development_).

**Versão atual: MVP 1.0.** Os arquivos estão em [`amanda-e-camilla/`](amanda-e-camilla/), no branch `aluno/amanda-e-camilla`. O laboratório implementa **somente a listagem de produtos**:

- **"Achados da semana"**, na página inicial: sem login, mostra os 8 produtos disponíveis mais recentes, com filtro por categoria.
- **"Achados"**: com login, mostra todos os produtos disponíveis, do mais recente para o mais antigo. Quem fez login e abre a página inicial vai direto para cá.

A página "Achados" também mostra, **só como visual**, partes que ainda não funcionam: favoritos, busca, filtros, menu da conta e a faixa "Imperdíveis pra você" ([saiba mais](#por-que-achados-tem-uma-prévia-visual)).

Cada card mostra foto, nome, preço ou "Doação", condição, bairro e cidade. E-mail, WhatsApp e CEP de quem anuncia nunca aparecem.

> **Para verificação e correção, use somente a pasta `MVP 1.0/`.** A primeira etapa, o MVP 2.0, saiu do repositório e ficou só no histórico do git ([saiba mais](#onde-ficou-o-mvp-20)).

## Como este README está organizado

O README segue as quatro formas de documentação do [Diátaxis](https://diataxis.fr/):

| Forma          | Para quê                                        | Seção                                              |
| -------------- | ----------------------------------------------- | -------------------------------------------------- |
| **Tutorial**   | Aprender: do zero até ver a vitrine funcionando | [1. Tutorial](#1-tutorial-da-instalação-à-vitrine) |
| **Guias**      | Resolver uma tarefa específica                  | [2. Guias](#2-guias)                               |
| **Referência** | Consultar comandos, rotas e o arquivo JSON      | [3. Referência](#3-referência)                     |
| **Explicação** | Entender as decisões                            | [4. Explicação](#4-explicação)                     |

---

## 1. Tutorial: da instalação à vitrine

Neste tutorial você baixa o projeto, sobe a aplicação e navega pela vitrine e pela página "Achados". Leva cerca de cinco minutos.

**Você vai precisar de:** Git e Python 3.10 ou mais novo. Nenhuma biblioteca precisa ser instalada para rodar a aplicação.

> Os comandos abaixo usam `python3`, como no Linux e no macOS. No Windows, troque por `python`.

### Passo 1. Baixe o projeto

```bash
git clone https://github.com/flaviocrispin/especificar-e-construir-com-ia.git
cd especificar-e-construir-com-ia
git checkout aluno/amanda-e-camilla
```

### Passo 2. Entre na pasta do MVP 1.0

O nome da pasta tem um espaço, por isso as aspas são necessárias:

```bash
cd "amanda-e-camilla/MVP 1.0"
```

### Passo 3. Suba a aplicação

```bash
python3 -m desapega.web
```

O terminal mostra:

```text
Desapega Aí rodando em http://localhost:8000/  (Ctrl+C encerra)
```

### Passo 4. Veja "Achados"

Abra **http://localhost:8000/** no navegador. No MVP, a aplicação considera a pessoa logada (o login é de outra funcionalidade), então a página inicial leva direto para **"Achados"**: aparecem **todos** os produtos disponíveis, do mais recente para o mais antigo, cada um com foto, nome, preço (ou "Doação"), condição e local.

No topo, a faixa **"Imperdíveis pra você"** mostra os produtos que baixaram de preço, e dá para rolar pelo carrossel ou arrastar o coração da régua. A faixa, a busca, os filtros, o coração dos cards e o menu da conta são **só visuais** ([por quê](#por-que-achados-tem-uma-prévia-visual)).

### Passo 5. Veja a vitrine como visitante

Volte ao terminal, aperte **Ctrl+C** e suba a aplicação sem ninguém logado:

```bash
python3 -m desapega.web --sem-login
```

Abra **http://localhost:8000/** de novo. Agora você está na vitrine **"Achados da semana"**, com os 8 produtos disponíveis mais recentes. Se tentar abrir `/achados`, o navegador é levado para o login (CS08).

### Passo 6. Filtre por categoria

Na vitrine, clique em uma categoria, por exemplo **Livros**. Aparecem só os produtos dessa categoria, mesmo que sejam mais antigos que os 8 da vitrine completa. Clique em **Tudo** para voltar.

### Passo 7. Encerre

Volte ao terminal e aperte **Ctrl+C**.

Pronto: você rodou a listagem de produtos. Para rodar os testes, siga o guia [Como executar os testes](#como-executar-os-testes).

---

## 2. Guias

Cada guia parte do princípio de que você já está em `amanda-e-camilla/MVP 1.0/` (ver [Tutorial, passo 2](#passo-2-entre-na-pasta-do-mvp-10)).

### Como executar os testes

O pytest é a única dependência, e só para os testes. Instale-o num ambiente virtual, para não mexer no Python do sistema:

```bash
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install pytest
```

Com o ambiente ativo, rode:

```bash
python -m pytest -q
```

O resultado esperado é `19 passed`. São 12 testes; alguns rodam com vários valores, por isso o pytest conta 19 casos. Para ver o nome de cada caso, use `python -m pytest -v`.

Nas próximas vezes, basta ativar o ambiente (`source .venv/bin/activate`) e rodar o pytest. O que cada teste verifica está na [referência dos testes](#testes-automáticos).

### Como alterar os dados de exemplo

Os produtos mostrados vêm de [`MVP 1.0/dados/anuncios.json`](amanda-e-camilla/MVP%201.0/dados/anuncios.json).

1. Abra o arquivo num editor.
2. Altere um anúncio existente ou copie um bloco `{ ... }` para criar outro. Use um `id` que ainda não exista, como `a-0013`.
3. Siga as regras do [formato do arquivo](#arquivo-de-anúncios-json). As mais fáceis de errar:
   - o preço vai em **centavos**: R$ 89,90 é `8990`;
   - em doação, `modalidade` é `"doacao"` e os dois preços são `null`;
   - `categoria` precisa ser uma das [categorias válidas](#categorias-e-condições);
   - `publicado_em` é uma data no formato `2026-12-14T11:23:00+00:00`.
4. Salve e **atualize a página** no navegador. Não é preciso reiniciar o servidor: o arquivo é lido de novo a cada requisição.

Para **remover** um produto da listagem sem apagá-lo, troque `"disponivel": true` por `false`.

Para **trocar uma foto**, coloque a imagem em `MVP 1.0/dados/fotos/` e aponte o campo `fotos` para ela, por exemplo `["fotos/minha-foto.svg"]`.

Se o arquivo ficar com algum erro (vírgula faltando, campo ausente, data inválida), a página mostra "Não foi possível carregar os produtos." e o detalhe aparece no terminal. Corrija o arquivo e clique em **Tentar novamente**.

**Para testar com outro arquivo** sem mexer no original, passe o caminho com `--dados`. Por exemplo, para ver a lista vazia:

```bash
python3 -m desapega.web --dados tests/dados/vazio.json
```

### Como ver o site como visitante

```bash
python3 -m desapega.web --sem-login
```

A página inicial mostra a vitrine "Achados da semana". `/achados` redireciona para o login e `/api/achados` responde `401` (CS08).

### Como usar outra porta

Se a porta 8000 já estiver em uso:

```bash
python3 -m desapega.web --porta 8080
```

E abra `http://localhost:8080/`.

### Como conferir a tela manualmente

> **Cobertura da tela aceita com ressalva.** A cobertura da interface é feita por um roteiro de testes manuais. Essa abordagem foi aceita com ressalva, porque ainda não há testes automatizados para a tela. O registro está em [`revisao.md`](amanda-e-camilla/MVP%201.0/docs/revisao.md), seção "Aceito com ressalva".

A tela (carregando, lista vazia, falha, "Tentar novamente", leitor de tela e teclado) é conferida à mão. Siga o [roteiro manual](amanda-e-camilla/MVP%201.0/tests/roteiro-tela.md), que lista cada passo e o resultado esperado, e repita-o sempre que a tela mudar.

### Como abrir o protótipo

O protótipo navegável não precisa de servidor. Abra este arquivo direto no navegador:

`amanda-e-camilla/MVP 1.0/prototipo/html/desapega-ai-prototipo-mvp1.html`

Para entrar, use qualquer e-mail e senha fictícios. O [README do protótipo](amanda-e-camilla/MVP%201.0/prototipo/README.md) traz outras dicas.

---

## 3. Referência

### Comandos

Todos rodam dentro de `amanda-e-camilla/MVP 1.0/`.

| Comando                          | O que faz                                     |
| -------------------------------- | --------------------------------------------- |
| `python3 -m desapega.web`        | Sobe a aplicação em `http://localhost:8000/`  |
| `python3 -m desapega.web --help` | Lista as opções                               |
| `python -m pytest -q`            | Roda os testes (com o ambiente virtual ativo) |
| `python -m pytest -v`            | Roda os testes mostrando o nome de cada caso  |

Opções de `python3 -m desapega.web`:

| Opção             | Padrão                | Efeito                                                             |
| ----------------- | --------------------- | ------------------------------------------------------------------ |
| `--porta N`       | `8000`                | Porta do servidor                                                  |
| `--dados CAMINHO` | `dados/anuncios.json` | Arquivo de anúncios a ler                                          |
| `--sem-login`     | desligada             | Ninguém logado: a página inicial mostra a vitrine, e "Achados" fica fechado (CS08) |

### Rotas

| Rota                                | Acesso           | Resposta                                                                                                  |
| ----------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------- |
| `GET /`                             | Pública          | Sem login: página inicial com "Achados da semana". Com login: `303` para `/achados`                      |
| `GET /achados`                      | Exige login      | Página "Achados". Sem login: `303` para `/entrar`                                                         |
| `GET /api/vitrine`                  | Pública (INV-10) | `200` com até 8 produtos                                                                                  |
| `GET /api/vitrine?categoria=Livros` | Pública          | `200` com até 8 produtos da categoria. Categoria inexistente: `400` com `{"erro": "Categoria inválida."}` |
| `GET /api/achados`                  | Exige login      | `200` com todos os produtos disponíveis. Sem login: `401` com `{"erro": "Não autorizado."}`               |
| `GET /estatico/...`                 | Pública          | HTML, CSS e JavaScript de `desapega/web/estatico/`                                                        |
| `GET /fotos/...`                    | Pública          | Imagens de `dados/fotos/`. Caminhos com `..` não saem da pasta                                            |
| `GET /health`                       | Pública          | `200` com `{"ok": true}`                                                                                  |

Respostas de erro comuns a todas as rotas da API:

| Situação                                | Resposta                                                       |
| --------------------------------------- | -------------------------------------------------------------- |
| Arquivo de anúncios ausente ou inválido | `503` com `{"erro": "Não foi possível carregar os produtos."}` |
| Erro inesperado                         | `500` com `{"erro": "Erro interno."}`                          |
| Rota que não existe                     | `404`                                                          |

As rotas da API devolvem `{"produtos": [...]}`. Cada produto tem só estes campos: `id`, `titulo`, `foto`, `preco`, `preco_anterior`, `condicao`, `local` e `categoria`. E-mail, WhatsApp, CEP, `anunciante_id` e `descricao` nunca aparecem (INV-09).

### Arquivo de anúncios (JSON)

**Local:** [`amanda-e-camilla/MVP 1.0/dados/anuncios.json`](amanda-e-camilla/MVP%201.0/dados/anuncios.json), com 12 anúncios de exemplo iguais aos do protótipo. As fotos ficam em `dados/fotos/`. Um arquivo vazio, usado no roteiro manual, fica em `tests/dados/vazio.json`.

**Formato:**

```json
{
  "versao": 1,
  "anuncios": [
    {
      "id": "a-0001",
      "titulo": "Jaqueta jeans oversized, tam. M",
      "descricao": "Jaqueta jeans azul médio...",
      "categoria": "Moda",
      "condicao": "Seminovo",
      "modalidade": "venda",
      "preco_centavos": 8900,
      "preco_anterior_centavos": 12000,
      "local": "Pinheiros, SP",
      "fotos": ["fotos/a-0001-1.svg"],
      "disponivel": true,
      "publicado_em": "2026-12-14T11:23:00+00:00",
      "anunciante_id": "u-0001"
    }
  ]
}
```

| Campo                     | Tipo              | Regra                                                         |
| ------------------------- | ----------------- | ------------------------------------------------------------- |
| `versao`                  | número            | Precisa ser `1`                                               |
| `id`                      | texto             | Único. Também desempata anúncios com a mesma data             |
| `titulo`                  | texto             | Nome mostrado no card                                         |
| `descricao`               | texto             | Não aparece na listagem                                       |
| `categoria`               | texto             | Uma das [categorias válidas](#categorias-e-condições)         |
| `condicao`                | texto             | Uma das [condições válidas](#categorias-e-condições)          |
| `modalidade`              | texto             | `"venda"` ou `"doacao"`                                       |
| `preco_centavos`          | número ou `null`  | Preço em centavos. `null` em doação, e o card mostra "Doação" |
| `preco_anterior_centavos` | número ou `null`  | Só aparece no card quando é maior que o preço atual           |
| `local`                   | texto             | Bairro e cidade, como `"Pinheiros, SP"`                       |
| `fotos`                   | lista de textos   | Caminhos dentro de `dados/fotos/`. O card usa a primeira      |
| `disponivel`              | `true` ou `false` | Anúncios com `false` não aparecem                             |
| `publicado_em`            | data ISO 8601     | Data da publicação original. Define a ordem                   |
| `anunciante_id`           | texto             | Não aparece na listagem                                       |

Todos os campos são obrigatórios. Se faltar algum, a API responde `503`, sem lista pela metade.

### Categorias e condições

- **Categorias:** Moda, Casa, Infantil, Livros, Eletrônicos, Esporte e lazer.
- **Condições:** Novo com etiqueta, Seminovo, Usado, Com marcas de uso.

As duas listas ficam em [`desapega/dominio/catalogo.py`](amanda-e-camilla/MVP%201.0/desapega/dominio/catalogo.py).

### Testes automáticos

Os testes ficam em [`tests/test_listagem.py`](amanda-e-camilla/MVP%201.0/tests/test_listagem.py).

| Teste                                 | Situação considerada                                                                                            | Resultado esperado                                                                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Formato do preço                   | A função recebe 8900, 8990, 8905, 125000 centavos ou `None` (sem preço).                                        | Devolve, respectivamente, R$ 89, R$ 89,90, R$ 89,05, R$ 1.250 e Doação.                                                                         |
| 2. Preço anterior                     | O produto custa R$ 89. Antes, custava R$ 120, R$ 89, R$ 50 ou não tinha preço anterior registrado.              | Só no primeiro caso o card inclui o preço anterior, porque houve uma redução de R$ 120 para R$ 89.                                              |
| 3. Anúncio de doação                  | Um anúncio foi cadastrado como doação e está sem preço.                                                         | Ao transformar esse anúncio em card, o campo de preço recebe o texto Doação.                                                                    |
| 4. Campos do card                     | O teste examina quais campos existem na estrutura do card.                                                      | O card deve ficar sem `email`, `whatsapp`, `cep`, `anunciante_id` e `descricao`.                                                                |
| 5. Produto indisponível               | Há três anúncios, e justamente o mais recente está indisponível.                                                | A vitrine e a página Achados devolvem apenas os outros dois, do mais novo para o mais antigo.                                                   |
| 6. Ordem dos anúncios                 | Os anúncios chegam misturados. Dois têm a mesma data, e um representa um produto que voltou a ficar disponível. | A ordem segue a data original de publicação. No empate, `a-0003` vem antes de `a-0002`. A lista recebida pela função mantém sua ordem original. |
| 7. Vitrine com mais de oito produtos  | Há dez anúncios publicados entre 10 e 19 dias atrás.                                                            | Aparecem os oito mais recentes, publicados entre 10 e 17 dias atrás. Mesmo anúncios com mais de uma semana podem aparecer.                      |
| 8. Vitrine com menos de oito produtos | Só há três anúncios disponíveis.                                                                                | A vitrine devolve os três.                                                                                                                      |
| 9. Filtro por categoria               | Há oito produtos recentes de Casa e um livro mais antigo.                                                       | Em "Tudo", aparecem os oito de Casa. Ao escolher "Livros", o livro aparece. Isso confere se o filtro é aplicado antes do limite de oito.        |
| 10. Categoria inválida                | A função recebe "Carros", categoria que não existe no projeto.                                                  | O teste espera um `ValueError`. A regra veio do plano e foi aceita quando a spec 1.2 definiu a mensagem "Categoria inválida.".                  |
| 11. Quantidade em Achados             | Há 30 anúncios disponíveis.                                                                                     | Achados devolve os 30. O limite de oito vale para a vitrine.                                                                                    |
| 12. Lista vazia                       | Não há anúncios, todos estão indisponíveis ou a categoria escolhida existe, mas não tem produtos.               | A função devolve `[]`, uma lista vazia, sem gerar erro.                                                                                         |

### Documentos do MVP 1.0

| Documento                                                                                              | Para que serve                                     |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| [Constituição](amanda-e-camilla/MVP%201.0/docs/constitution.md)                                        | Os cinco princípios do projeto                     |
| [PRD](amanda-e-camilla/MVP%201.0/docs/PRD_v1.0.md)                                                     | O que o produto faz e para quem                    |
| [Spec da listagem](amanda-e-camilla/MVP%201.0/docs/spec.md)                                            | O quê e o porquê, com 24 critérios de sucesso. Versão 1.4 em revisão |
| [Plano](amanda-e-camilla/MVP%201.0/docs/plano.md) e [tarefas](amanda-e-camilla/MVP%201.0/docs/task.md) | Como construir e testar a listagem                 |
| [TechDesign](amanda-e-camilla/MVP%201.0/docs/TechDesign_1.0.md)                                        | Regras de negócio, padrões técnicos e segurança    |
| [Revisão](amanda-e-camilla/MVP%201.0/docs/revisao.md)                                                  | O que rejeitamos, corrigimos e aceitamos do agente |
| [CLAUDE.md](amanda-e-camilla/CLAUDE.md)                                                                | Processo de trabalho e regras para agentes de IA   |

### Estrutura de pastas

```text
amanda-e-camilla/
├── CLAUDE.md               processo e regras para agentes de IA
├── MVP 1.0/                versão atual
│   ├── docs/               Constituição, PRD, TechDesign, spec, plano, tarefas e revisão
│   ├── desapega/           código Python: dominio/ (regras), dados/ (leitura do JSON) e web/ (API e páginas)
│   ├── dados/              anúncios de exemplo (anuncios.json) e fotos
│   ├── tests/              testes pytest da listagem e roteiro manual da tela
│   ├── prototipo/          protótipo navegável
│   └── pyproject.toml      configuração do projeto e do pytest
├── anotacoes-aula.ipynb    anotações e prompts das aulas
└── feedback-*.md           feedbacks do professor
```

---

## 4. Explicação

### Por que a listagem de produtos

O PRD do MVP 1.0 tem dez funcionalidades, e o laboratório só comporta uma. Selecionamos a **funcionalidade 5, Listagem de produtos** (US09), descrita na [spec da listagem](amanda-e-camilla/MVP%201.0/docs/spec.md), porque:

- **É o centro do produto.** É onde quem anuncia e quem procura se encontram: sem ela, um anúncio publicado não é visto por ninguém.
- **Era a mais adiantada.** Já tinha spec, plano e tarefas, o que permitia começar os testes logo.
- **Cabe no prazo.** As regras (preço, ordem, limite de oito, filtro por categoria, dados protegidos) podem ser testadas como lógica pura, sem depender de login, banco de dados ou tela.
- **Seguiu a orientação do professor.** O [feedback do laboratório](amanda-e-camilla/feedback-laboratorio.md) recomendou cortar o escopo para essa funcionalidade.

As outras nove funcionalidades, como cadastro, publicação, busca e favoritos, continuam no PRD e no protótipo, mas ficam fora do laboratório.

### Por que um arquivo JSON, e não um banco de dados

A visão do produto ([TechDesign](amanda-e-camilla/MVP%201.0/docs/TechDesign_1.0.md)) usa React, Node.js com Express e PostgreSQL. Para as duas aulas do laboratório, isso era infraestrutura demais para uma funcionalidade só: três tecnologias para instalar, configurar e testar, além de um banco para subir. Trocamos por Python 3 com a biblioteca padrão, um arquivo JSON como armazenamento e pytest. Assim, o tempo foi para as regras da listagem e para os testes, não para a configuração.

O JSON também combina com o que a listagem precisa:

- **A listagem só lê.** Não há escrita concorrente para controlar, que é onde um banco faria diferença.
- **Zero instalação.** Quem corrige roda a aplicação sem subir banco nem instalar biblioteca.
- **Dados fáceis de conferir e de trocar.** Os 12 anúncios de exemplo são os mesmos do protótipo, e qualquer pessoa pode editá-los num editor de texto.
- **Sempre atual.** O arquivo é lido a cada requisição, sem cache, então uma mudança aparece ao atualizar a página (CS16 a CS18).

A troca não abandona a arquitetura da visão: o núcleo de regras fica separado da leitura de dados, e a API continua sendo REST com JSON. Uma migração futura para PostgreSQL troca só o arquivo [`repositorio_json.py`](amanda-e-camilla/MVP%201.0/desapega/dados/repositorio_json.py). A justificativa completa está no [plano](amanda-e-camilla/MVP%201.0/docs/plano.md), no início e na seção 1.

### Por que a variação A

O [plano](amanda-e-camilla/MVP%201.0/docs/plano.md) ofereceu duas formas de levar a lista até a tela, com o mesmo núcleo de regras:

- **Variação A:** uma API JSON e páginas com JavaScript puro, que buscam a lista com `fetch`.
- **Variação B:** o Python monta o HTML completo no servidor, sem JavaScript.

Escolhemos a **A** em 16/12/2026 porque:

- **É a única que cumpre a spec aprovada sem mudá-la.** A spec pede um estado de "carregando" real (CS19) e um botão "Tentar novamente" que não recarrega a página (CS22). Na variação B, isso exigiria reabrir a spec.
- **Segue a arquitetura da Constituição** (API REST + página no navegador). Numa migração para Express e React, o contrato da API e os testes dela são reaproveitados; na B, a tela seria refeita.
- **A API serve às próximas funcionalidades**, como busca, filtros e favoritos, que vão precisar de JavaScript de qualquer jeito.
- **Protege os dados no ponto certo.** A API monta cada produto a partir de uma lista fechada de campos, então e-mail, WhatsApp e CEP não aparecem nem nas respostas da API (INV-09).

O custo dessa escolha é que a tela depende de JavaScript, e o pytest não roda JavaScript. Por isso, 7 dos 24 critérios da spec são verificados pelo [roteiro manual](amanda-e-camilla/MVP%201.0/tests/roteiro-tela.md), e não por teste automático. Aceitamos esse desvio com ressalva e o registramos no plano (seção 5) e na [revisão](amanda-e-camilla/MVP%201.0/docs/revisao.md).

### Por que só os testes da lógica

Os testes foram escritos antes do código (TDD), a partir dos critérios de sucesso (CS) da spec e das invariantes (INV) da Constituição. O `task.md` previa cerca de 40 testes; para caber no prazo, a dupla escolheu os **12 testes de lógica** mais importantes, que cobrem as regras de negócio sem depender de servidor, arquivo ou navegador. A justificativa e as decisões em que discordamos do agente estão em [`revisao.md`](amanda-e-camilla/MVP%201.0/docs/revisao.md).

#### O que fica para depois

As outras partes da aplicação foram construídas, mas ainda não têm testes automáticos. Ficam como trabalho futuro:

- **Leitura do arquivo de anúncios:** um anúncio excluído some na próxima consulta (CS18), e um arquivo ausente ou corrompido vira uma falha controlada (CS21).
- **API:** a vitrine é pública e "Achados" exige login (CS07 e CS08); a falha de leitura mostra só "Não foi possível carregar os produtos." (CS21); nenhuma resposta traz e-mail, WhatsApp ou CEP (INV-09); uma categoria que não existe responde "Categoria inválida.".
- **Páginas e arquivos:** o servidor não deixa ler arquivos fora das pastas públicas.
- **Tela no navegador:** carregando, lista vazia, falha, "Tentar novamente", leitor de tela e teclado (CS19 a CS24). Enquanto não houver teste automático, esses critérios são verificados pelo [roteiro manual](amanda-e-camilla/MVP%201.0/tests/roteiro-tela.md).

### Por que o login é simulado

O login é de outra funcionalidade do PRD. Para que o fluxo completo da listagem funcionasse, decidimos (spec, seção 6) que, no MVP, a aplicação considera a pessoa logada. A opção `--sem-login` existe para mostrar o comportamento de um visitante (CS08).

### Por que "Achados" tem uma prévia visual

A dupla quis que a página "Achados" já tivesse a cara do protótipo, mesmo com só a listagem funcionando. Por isso, ela mostra partes de outras funcionalidades **sem comportamento**: nada salva, busca ou filtra.

- **Do protótipo do MVP 1.0:** "Favoritos", o menu da conta ("Meus pedidos" e "Meus anúncios"), a busca, os filtros e o coração dos cards. O coração muda de cor ao clicar, mas nada é salvo.
- **Do protótipo do MVP 2.0 (hoje só no histórico do git), Fase 2:** a faixa "Imperdíveis pra você" e o título "Sugeridos pra você". A faixa mostra os produtos que baixaram de preço, e não só os favoritos (US17). A lista embaixo de "Sugeridos" continua sendo a lista completa (US18).

O que é prévia, de onde vem cada texto e o que falta para funcionar estão na [spec, seção 5.1](amanda-e-camilla/MVP%201.0/docs/spec.md), e os textos permitidos, no [CLAUDE.md](amanda-e-camilla/CLAUDE.md) ("Textos da prévia visual"). Para "Imperdíveis" e "Sugeridos" funcionarem de verdade, o PRD precisa trazê-los da Fase 2 para o MVP, e "Imperdíveis" depende da funcionalidade de favoritos.

### Onde ficou o MVP 2.0

> **A pasta `MVP 2.0/` foi removida do repositório em 17/12/2026.** Ela continua no histórico do git (até o commit `1a6935f`), mas não faz parte da entrega.

Ela é só um registro da nossa primeira etapa. No início, planejamos um produto maior, com carrinho, pagamento simulado, cálculo de frete, chat do pedido e perfil. Percebemos que esse escopo não cabia no módulo e decidimos dar um passo para trás: voltamos ao MVP 1.0 e, dentro dele, à listagem de produtos.

Primeiro guardamos a pasta para mostrar esse caminho e como ideia para o futuro. Depois a tiramos do repositório, para que a entrega tenha só o MVP 1.0. Nada dela faz parte da entrega atual: o que vale para avaliação está em `MVP 1.0/`. A única exceção é visual: a faixa "Imperdíveis pra você" e o título "Sugeridos pra você" da página "Achados" foram copiados do protótipo do MVP 2.0, sem funcionamento ([saiba mais](#por-que-achados-tem-uma-prévia-visual)).
