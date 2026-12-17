# Plano técnico — Listagem de produtos

| Campo | Valor |
|---|---|
| Versão | 1.0 |
| Situação | Variação A escolhida e construída em 16 e 17/12/2026. Testes automáticos só do núcleo (seção 3.4) |
| Data | 15/12/2026 |
| Fase | MVP 1.0 |
| Spec | [spec.md](spec.md), critérios CS01 a CS25 |
| Regras invioláveis | [Constituição](constituicao.md), princípios 3 e 4; invariantes INV-07, INV-08, INV-09, INV-10 e INV-14 no [TechDesign 1.0](TechDesign.md#14-invariantes-de-domínio) |
| Direção técnica | Python 3, armazenamento em arquivo JSON, sem novas dependências, testes com pytest |

A spec diz **o que** a listagem faz. Este plano diz **como** construí-la e oferece duas variações para a equipe escolher. As duas usam o mesmo núcleo, descrito na seção 2. Elas diferem na forma de entregar a lista à tela.

> **Por que simplificamos a stack.** A visão do produto (TechDesign 1.0, seção 3) usa React, Node.js + Express e PostgreSQL. Para as duas aulas do laboratório, isso é infraestrutura demais para uma funcionalidade só: três tecnologias para instalar, configurar e testar, além de um banco para subir. Trocamos por Python 3 com a biblioteca padrão, um arquivo JSON como armazenamento e pytest. Assim, o tempo vai para as regras da listagem e para os testes, não para a configuração.
>
> A troca não exige emenda: a stack saiu da Constituição na revisão de 16/12/2026 e passou a ser decidida neste plano (TechDesign 1.0, "Escopo do laboratório"). O plano mantém a arquitetura da visão (núcleo de regras separado do acesso a dados, REST com JSON), para que uma troca futura por TypeScript e PostgreSQL mude só as pontas.

---

## 1. Decisões comuns às duas variações

| Tema | Decisão | Por quê |
|---|---|---|
| Versão do Python | 3.11 ou mais nova (informada no README; o arquivo `.python-version` não foi criado) | `datetime.fromisoformat` com fuso e a sintaxe `str \| None` nos tipos |
| Dependências de produção | Nenhuma: só a biblioteca padrão (`json`, `http.server`, `pathlib`, `datetime`, `html`, `tempfile`, `os`) | Direção técnica |
| Dependência de desenvolvimento | `pytest`, instalado com `pip install pytest` (o `requirements-dev.txt` não foi criado) | Única ferramenta pedida. Registro da seção 3.2 no item 7 |
| Armazenamento | Um arquivo `dados/anuncios.json`, lido **a cada requisição**, sem cache | CS17 a CS19 pedem que a lista reflita a mudança ao abrir ou atualizar a página |
| Ordem | `publicado_em` decrescente; em empate, `id` decrescente | INV-14 e RN44. O desempate deixa a ordem estável nos testes |
| Disponibilidade | Só entram anúncios com `disponivel: true` | INV-07 e CS17. Voltar a ficar disponível não muda `publicado_em` (CS18) |
| Exclusão | O anúncio excluído sai do arquivo, e não fica marcado como excluído | INV-08 e CS19. Não existe estado que possa "voltar" |
| Dados públicos | O card é montado por uma lista **permitida** de campos, nunca copiando o registro inteiro | INV-09 e CS16. Um campo novo no JSON não vaza por engano |
| Login | A listagem não implementa login. Ela recebe uma função `usuario_atual(requisicao)` da spec de cadastro e login. Nos testes, a função é substituída | INV-10. Mantém esta spec independente da de autenticação |
| Erros | Falha de leitura vira `ErroDeArmazenamento`. A resposta nunca mostra *stack trace* nem caminho de arquivo | Art. 4, segurança dos erros |

### 1.1 Formato do arquivo JSON

```json
{
  "versao": 1,
  "anuncios": [
    {
      "id": "a-0001",
      "titulo": "Jaqueta jeans oversized, tam. M",
      "descricao": "…",
      "categoria": "Moda",
      "condicao": "Seminovo",
      "modalidade": "venda",
      "preco_centavos": 8900,
      "preco_anterior_centavos": 12000,
      "local": "Pinheiros, SP",
      "fotos": ["fotos/a-0001-1.jpg"],
      "disponivel": true,
      "publicado_em": "2026-12-13T14:05:00+00:00",
      "anunciante_id": "u-0007"
    }
  ]
}
```

- Os preços ficam em **centavos inteiros**, para evitar erro de arredondamento com `float`. Em doação, os dois campos de preço são `null` (INV-04).
- `preco_anterior_centavos` só é exibido quando é **maior** que o preço atual (CS14 e CS15). Quem grava esse campo é a spec de edição de anúncio. Para a listagem, ele é só leitura.
- Os dados de contato do anunciante (e-mail e WhatsApp) ficam em `dados/usuarios.json`, que a listagem **não abre**. Isso reforça o INV-09 pela própria estrutura.
- O campo `versao` permite migrar o formato depois sem quebrar a leitura.

### 1.2 Categorias e textos

As categorias saem de uma constante única em `dominio/catalogo.py`: Moda, Casa, Infantil, Livros, Eletrônicos e Esporte e lazer (INV-05). As mensagens ficam em `dominio/mensagens.py`, com o texto exato da spec:

| Constante | Texto | Critério |
|---|---|---|
| `CARREGANDO` | "Carregando produtos..." | CS20 |
| `LISTA_VAZIA` | "Ainda não há produtos por aqui." | CS21 |
| `FALHA` | "Não foi possível carregar os produtos." | CS22 |
| `TENTAR_NOVAMENTE` | "Tentar novamente" | CS22 e CS23 |

---

## 2. Núcleo comum: regras e acesso aos dados

```
amanda-e-camilla/
├── desapega/
│   ├── dominio/
│   │   ├── catalogo.py        categorias e condições do PRD
│   │   ├── mensagens.py       textos da spec
│   │   ├── modelos.py         Anuncio e Card
│   │   └── listagem.py        regras da listagem (funções puras, sem I/O)
│   └── dados/
│       └── repositorio_json.py  lê anuncios.json e converte em objetos
├── dados/
│   ├── anuncios.json          seed com dados de teste (Art. 5: só dados de teste)
│   └── fotos/
└── tests/
    ├── test_listagem.py       regras puras (T03 a T08), com o ajudante anuncio()
    ├── roteiro-tela.md        roteiro manual dos critérios de tela (T21)
    └── dados/vazio.json       arquivo sem anúncios, usado no roteiro (CS21)
```

**`dominio/listagem.py`** não abre arquivo nem conhece HTTP:

```python
def ordenar_recentes(anuncios) -> list[Anuncio]: ...                      # INV-14
def disponiveis(anuncios) -> list[Anuncio]: ...                            # INV-07
def achados(anuncios, categoria: str | None = None) -> list[Card]: ...     # CS01, CS04, CS08, CS11
def para_card(anuncio) -> Card: ...                                        # CS12–CS16, só campos públicos
```

- `achados` devolve todos os disponíveis, sem limite. Com uma categoria, devolve só os dessa categoria, na mesma ordem (CS08). Uma categoria fora das 6 do PRD gera `ValueError("Categoria inválida.")`.
- `Card` é um `dataclass(frozen=True)` com `id`, `titulo`, `foto`, `preco` (texto já formatado, "R$ 89" ou "Doação"), `preco_anterior` (texto ou `None`), `condicao`, `local` e `categoria`. Ele não tem campo de contato, CEP nem `anunciante_id`.
- O formato de preço segue o protótipo: "R$ 89" para valor inteiro e "R$ 89,90" com centavos.

**`dados/repositorio_json.py`**:

- `RepositorioJSON(caminho).listar() -> list[Anuncio]` lê e valida o arquivo a cada chamada.
- Arquivo ausente, JSON inválido ou registro sem campo obrigatório geram `ErroDeArmazenamento`. Ninguém recebe lista pela metade.
- As gravações (que são de outras specs) usarão arquivo temporário + `os.replace`, para que uma leitura nunca pegue o arquivo pela metade. A listagem já conta com isso.

---

## 3. Variação A — API JSON + página com JavaScript puro

A tela é uma página estática que busca a lista na API com `fetch` e monta os cards no navegador. É o mesmo desenho de "REST + SPA" da Constituição, só que sem framework.

### 3.1 Estrutura

```
amanda-e-camilla/desapega/web/
├── __main__.py      comando `python -m desapega.web` (porta, arquivo de dados, --sem-login)
├── servidor.py      http.server.ThreadingHTTPServer + roteador simples
├── api.py           handlers das rotas abaixo (chamam o núcleo)
├── protocolo.py     requisição e resposta usadas pelos handlers
├── arquivos.py      entrega arquivos sem deixar sair da pasta
├── sessao.py        UsuarioAtual e a função padrão "ninguém logado"
└── estatico/
    ├── achados.html página "Achados", com o menu lateral "Filtros"
    ├── listagem.js  estados: carregando → lista | vazia | falha
    ├── listagem.css layout da listagem, só com tokens
    └── componentes.css, copiado do design system do protótipo. O `tokens.css` não tem cópia: o servidor entrega o de `prototipo/artefatos/ds/desapegaai/`
```

### 3.2 Rotas

| Rota | Acesso | Resposta |
|---|---|---|
| `GET /api/achados?categoria=Livros` | Exige login | `200` com todos os cards, ou só os da categoria (CS08); sem login → `401` (CS02). Categoria inválida → `400` |
| `GET /` | Pública | `303` para `/achados` com login, ou para `/entrar` sem login (spec, seção 6) |
| `GET /achados` | Exige login; sem login → `303` para `/entrar` (CS02) | HTML estático |
| `GET /estatico/...` e `GET /fotos/...` | Pública | Arquivos das pastas `web/estatico/` e `dados/fotos/`, sem seguir `..` |
| `GET /health` | Pública | `200` com `{"ok": true}` |
| Falha de leitura | — | `503` com `{"erro": "Não foi possível carregar os produtos."}` |

Os textos de erro que não aparecem na tela ("Não autorizado.", "Categoria inválida." e "Erro interno.") estão na spec, seção 6. No MVP, a aplicação considera a pessoa logada (spec, seção 6); `python -m desapega.web --sem-login` mostra o comportamento do CS02.

A rota de detalhe do produto (`/produto/<id>`) e a de login (`/entrar`) são de outras specs.

### 3.3 Tela

- `listagem.js` mostra "Carregando produtos..." com 8 cards reservados (CS20) e troca pelo resultado.
- A região de status tem `role="status"` e `aria-live="polite"`, para que carregando, vazio e falha sejam anunciados (CS24).
- "Tentar novamente" chama o `fetch` de novo sem recarregar a página (CS23).
- Os cards são `<a>`. O foco usa o anel do design system (CS25).
- O menu "Filtros" é um `<dialog>` aberto com `showModal()`: o navegador prende o foco nele, fecha com Esc e devolve o foco ao botão "Filtros" (CS09). As opções de "Tipo" são `<button>` com `aria-pressed`, com uma só marcada (CS06).
- A primeira carga, sem categoria, fica guardada no navegador. O rodapé do menu conta os resultados da escolha com ela, sem chamar a API (CS07). "Aplicar filtros" chama `/api/achados?categoria=...` (CS08).
- A faixa "Imperdíveis" usa sempre a lista completa, sem o filtro.
- Os cards são montados com `textContent`, nunca com `innerHTML` a partir de dados, para evitar injeção de HTML.

### 3.4 Testes

| Camada | Como | Critérios |
|---|---|---|
| Núcleo | `pytest`, funções puras | CS01, CS04, CS08, CS11–CS15, CS17–CS19, CS21, INV-07, INV-14 |
| Repositório | `pytest` com `tmp_path` | CS22 (arquivo ausente ou corrompido) |
| API | `pytest` subindo o servidor numa porta livre e chamando com `urllib.request` | CS02 (401), CS16 (nenhuma chave proibida no JSON), INV-09, INV-10, 503 sem detalhe interno |
| Tela | **Roteiro manual** em `tests/roteiro-tela.md`, executado antes da revisão | CS02, CS03, CS05 a CS11, CS20 a CS25 |

O pytest sozinho não roda JavaScript, e Playwright seria uma dependência nova. Por isso, a tela é verificada pelo roteiro manual.

**Situação (16/12/2026):** só a linha "Núcleo" tem testes automáticos (`tests/test_listagem.py`). Os testes do repositório, da API e da estrutura da tela chegaram a ser escritos durante a construção, mas, por questão de tempo e por recomendação do professor, a dupla manteve só os do núcleo. Eles ficam como trabalho futuro (README, "O que fica para depois"; `revisao.md`, "Corrigido").

### 3.5 Prós e contras

| Prós | Contras |
|---|---|
| Atende a CS20 e CS23 como a spec descreve: carregando de verdade e "Tentar novamente" sem recarregar | Os critérios de tela ficam em roteiro manual, o que fere a regra "um teste por critério" (Art. 4.4) |
| Segue a arquitetura da Constituição (API REST + SPA). A migração para Express + React troca as pontas e mantém contrato e testes da API | Duas linguagens (Python e JavaScript) e mais código para escrever e revisar |
| A API serve também às próximas specs (busca, filtros, favoritos) | Mais pontos de falha: CORS não, mas *fetch*, JSON e estados da tela |
| Os testes de API cobrem o INV-09 no formato que a Constituição pede ("nem em respostas da API") | |

---

## 4. Variação B — HTML gerado no servidor, sem JavaScript

> Variação não escolhida. Fica como registro da comparação.

O próprio Python monta a página completa com `string.Template` e `html.escape`. Não há API JSON pública nem JavaScript.

### 4.1 Estrutura

```
amanda-e-camilla/desapega/web/
├── servidor.py      http.server.ThreadingHTTPServer + roteador simples
├── paginas.py       monta o HTML de "/achados" a partir dos cards
└── modelos/
    ├── base.html
    ├── filtros.html
    └── achados.html
```

### 4.2 Rotas

| Rota | Acesso | Resposta |
|---|---|---|
| `GET /achados?categoria=Livros` | Exige login; sem login → `303` para o login (CS02) | Página com todos os cards, ou só os da categoria. A categoria é um link (`<a href="/achados?categoria=Livros">`) |
| Falha de leitura | — | `503` com a página de falha e o link "Tentar novamente" (`href` para a mesma URL) |

### 4.3 Tela

- A página chega pronta, então **não existe** fase de "Carregando produtos..." (CS20).
- "Tentar novamente" recarrega a página, o que contraria o "sem precisar recarregar a página" do CS23.
- Os avisos de vazio e falha ficam em `role="status"` e são lidos quando a página abre (CS24).
- As categorias do menu "Filtros" são links com `aria-current="page"` na opção ativa (CS25).
- Todo dado do anúncio passa por `html.escape` antes de entrar no modelo.

### 4.4 Testes

| Camada | Como | Critérios |
|---|---|---|
| Núcleo e repositório | Iguais aos da variação A | Os mesmos da variação A |
| Páginas | `pytest` chamando `paginas.achados(...)` e analisando o HTML com `html.parser` da biblioteca padrão | CS03, CS05 a CS16, CS21, CS22, CS24 e CS25 (estrutura) |
| Servidor | `pytest` com `urllib.request` | CS02 (303), 503, INV-09 e INV-10 |

Quase todos os critérios ficam automatizados. Ficam de fora o CS20 e o CS23, que pedem um ajuste na spec.

### 4.5 Prós e contras

| Prós | Contras |
|---|---|
| Uma linguagem só e menos código | **Não cumpre CS20 nem CS23 como estão escritos.** Exige mudar a spec (nova aprovação) antes de construir |
| Quase todos os critérios testados com pytest e a biblioteca padrão. É a que melhor atende ao "um teste por critério" | Foge do "REST + SPA" da Constituição. A migração para React reescreve a tela e os testes dela |
| Sem *fetch* e sem estado no navegador: menos jeitos de falhar | Cada troca de categoria recarrega a página inteira |
| Funciona com JavaScript desligado, o que ajuda a acessibilidade | As próximas specs (favoritar sem recarregar, filtros) vão precisar de JavaScript de qualquer jeito |

---

## 5. Comparação e recomendação

| Critério | A — API + JavaScript | B — HTML no servidor |
|---|---|---|
| Cumpre a spec como está | **Sim** | Não (CS20 e CS23) |
| Critérios com teste automático | 17 de 24 | 22 de 24 |
| Alinhamento com a Constituição | Arquitetura sim, stack não | Nenhum dos dois |
| Linguagens | Python + JavaScript | Python |
| Custo de migrar para TypeScript depois | Menor: contrato da API e testes de API reaproveitáveis | Maior: a tela é refeita |
| Esforço estimado | Maior | Menor |

**Recomendação: variação A.** Ela é a única que cumpre a spec aprovada sem reabrir a especificação, e é a mais próxima da arquitetura que a Constituição pede. A falta de testes automáticos de tela é real e deve ser registrada como desvio na mesma emenda que trocar a stack. Assim que uma ferramenta de navegador for aceita, o roteiro manual vira teste.

**Decisão (16/12/2026):** a dupla escolheu a **variação A**. A ausência de testes automáticos de tela fica registrada aqui como desvio conhecido: os critérios de tela são verificados pelo roteiro manual.

**Escolha B** se a prioridade da disciplina for cobertura com pytest e simplicidade. Nesse caso, a spec precisa mudar: o CS20 sai, e o CS23 passa a aceitar recarregar a página.

---

## 6. Ordem de construção (as duas variações)

1. ~~Emenda da Constituição ou registro do desvio.~~ Não é mais necessário: a stack é decidida neste plano (ver o aviso no início).
2. `catalogo.py`, `mensagens.py` e os testes de `listagem.py` escritos **antes** das funções, um teste por critério, com o ID no nome (por exemplo, `test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem`).
3. `listagem.py` até os testes passarem.
4. `repositorio_json.py` e os testes de arquivo ausente, corrompido e incompleto.
5. Seed `dados/anuncios.json`: 12 anúncios de teste iguais aos do protótipo, com pelo menos 1 indisponível, 2 doações e 1 com preço anterior.
6. Camada web da variação escolhida e os testes dela.
7. Roteiro manual (A) ou checagem final dos critérios (B). Depois, atualizar a rastreabilidade na spec.

## 7. Dependências novas

| Nome | Motivo | Alternativa descartada | Como remover |
|---|---|---|---|
| `pytest` (só desenvolvimento) | Ferramenta de teste pedida na direção técnica | `unittest` da biblioteca padrão: funciona, mas as fixtures e os relatórios do pytest deixam os testes por critério mais curtos | Converter os testes para `unittest`. O código de produção não importa pytest |

Nenhuma dependência de produção.

## 8. Riscos e suposições

| Item | Tratamento |
|---|---|
| Escrita concorrente no JSON (publicar e editar ao mesmo tempo) | Fora desta spec. A listagem só lê, e as specs de escrita devem usar arquivo temporário + `os.replace` e um `threading.Lock` no processo |
| Arquivo grande deixa a leitura lenta | Aceito no MVP: é uma demonstração com dados de teste (Art. 5). Paginação está fora do escopo da spec |
| Login ainda não existe | A listagem recebe `usuario_atual` pronta. No MVP, o comando `python -m desapega.web` considera a pessoa logada (spec, seção 6); `--sem-login` usa a função padrão, que nega "Achados" |
| Quem grava `preco_anterior_centavos` | Suposição: a spec de edição. Se ela não gravar, CS14 nunca aparece, e o teste de CS14 usa dados preparados |
| Fotos | O JSON guarda o caminho do arquivo em `dados/fotos/`. O servidor entrega só arquivos dessa pasta, sem seguir `..` no caminho |
