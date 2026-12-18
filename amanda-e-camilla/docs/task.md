# Tarefas — Listagem de produtos

| Campo | Valor |
|---|---|
| Plano | [plano.md](plano.md), **variação A** (API JSON + JavaScript puro), a recomendada |
| Spec | [spec.md](spec.md), critérios CS01 a CS25 |
| Data | 15/12/2026 |
| Situação | T01 a T20 e T22 construídas em 16 e 17/12/2026; T21 cumprida por Amanda em 18/12/2026. Ver "Situação da implementação" |

## Situação da implementação (17/12/2026)

As tarefas abaixo são o plano original. O que foi feito de diferente:

- **T00:** dispensada. A stack saiu da Constituição e é decidida no plano.
- **T01:** o `pyproject.toml` e o pacote `desapega` existem; o `.python-version`, o `requirements-dev.txt` e o `test_esqueleto.py` não foram criados.
- **T02 a T08:** feitas, com 10 testes de lógica em `tests/test_listagem.py` (17 casos), no lugar da lista completa abaixo (ver `revisao.md`, "Corrigido").
- **T09 a T20:** o código foi construído (leitura do JSON, seed com 12 anúncios, servidor, API, página "Achados" e menu "Filtros"). Os testes listados nessas tarefas chegaram a ser escritos, mas, por questão de tempo e por recomendação do professor, foram retirados. Ficam como trabalho futuro (README, "O que fica para depois").
- **Extra:** o comando `python -m desapega.web`. No MVP, ele considera a pessoa logada (spec, seção 6); `--sem-login` mostra o CS02.
- **T21:** o roteiro `tests/roteiro-tela.md` tem 15 linhas. Em 17/12/2026, o agente de IA o executou a pedido de Camilla, e as 15 passaram (ver "Registro" no roteiro). Isso não cumpria a T21. Em 18/12/2026, Amanda, que não escreveu o código, executou o roteiro, e as 15 linhas passaram: a T21 está cumprida.
- **T22:** a tabela de rastreabilidade está na [spec, seção 11](spec.md#11-rastreabilidade). A spec foi aprovada por Amanda em 18/12/2026.

## Como usar esta lista

- As tarefas seguem a ordem do plano (seção 6). Cada uma depende só das anteriores.
- Cada tarefa é **um commit** e cabe em uma revisão de 5 minutos: no máximo cerca de 80 linhas de código novo, e um assunto só.
- **Ciclo de cada tarefa:**
  1. Escreva o teste.
  2. Rode `pytest` e confira que ele **falha pelo motivo indicado**. Se falhar por outro motivo, o teste está errado.
  3. Escreva o código.
  4. Rode `pytest` de novo: tudo verde.
  5. Faça o commit com a mensagem indicada.
- O nome do teste começa pelo ID do critério ou da invariante, por exemplo `test_cs08_...`. Assim, `pytest -k cs08` encontra a verificação de cada critério.
- Comando padrão para verificar, rodado dentro de `amanda-e-camilla/`: `python -m pytest -q`.
- Os testes de T03 a T08 ficam juntos em `tests/test_listagem.py`. A dupla escolheu 10 testes de lógica em vez de todos os listados abaixo (ver [revisao.md](revisao.md), seção Corrigido). Os nomes de teste de cada tarefa são a referência original, não a lista do que existe.
- Se a equipe escolher a **variação B**, veja a seção "Se a escolha for a variação B" no fim.

---

## Fase 0 — Pré-requisito

### T00 — Registrar a troca de stack na Constituição

> **Dispensada.** A stack saiu da Constituição na revisão de 16/12/2026 e é decidida no [plano](plano.md). Esta tarefa fica só como registro.

- **Arquivos:** `docs/constituicao.md` (Art. 3.1, Art. 4.4 e Histórico).
- **Teste que deve falhar antes:** nenhum, porque é uma mudança só de documento. É ela que libera as tarefas seguintes (Art. 6: "Não há exceção informal").
- **Como verificar:** a Art. 3.1 lista Python 3.11+, arquivo JSON e pytest. O texto registra que os critérios de tela vão para roteiro manual até haver ferramenta de navegador. A versão sobe para 1.1.0 e o histórico tem a data. A outra pessoa da dupla aprova.
- **Commit:** `docs: emenda a constituição para a stack Python + JSON do MVP`

---

## Fase 1 — Projeto e núcleo de regras

### T01 — Esqueleto do projeto com pytest

- **Arquivos:** `.python-version`, `requirements-dev.txt`, `pyproject.toml` (só `[tool.pytest.ini_options]`), `desapega/__init__.py`, `tests/test_esqueleto.py`.
- **Teste que deve falhar antes:** `test_pacote_desapega_importa`, que faz `import desapega` e confere `desapega.__version__ == "0.1.0"`. Antes da tarefa falha com `ModuleNotFoundError`.
- **Como verificar:** `python -m pytest -q` mostra `1 passed`. `pip install -r requirements-dev.txt` instala só o pytest.
- **Commit:** `chore: cria o esqueleto do app Python com pytest`

### T02 — Catálogo de categorias e mensagens da spec

- **Arquivos:** `desapega/dominio/__init__.py`, `dominio/catalogo.py`, `dominio/mensagens.py`, `tests/test_catalogo.py`.
- **Teste que deve falhar antes:**
  - `test_inv05_categorias_do_prd`: a tupla é exatamente `("Moda", "Casa", "Infantil", "Livros", "Eletrônicos", "Esporte e lazer")`.
  - `test_mensagens_com_texto_exato_da_spec`: compara `CARREGANDO`, `LISTA_VAZIA`, `FALHA` e `TENTAR_NOVAMENTE` com os textos de CS20 a CS22.
  - Os dois falham com `ImportError`.
- **Como verificar:** os textos batem caractere por caractere com a spec, inclusive "Carregando produtos..." com três pontos.
- **Commit:** `feat(listagem): adiciona catálogo de categorias e mensagens da spec`

### T03 — Modelos `Anuncio` e `Card`

- **Arquivos:** `dominio/modelos.py`, `tests/test_listagem.py`.
- **Teste que deve falhar antes:**
  - `test_card_e_imutavel`: alterar um campo gera `FrozenInstanceError`.
  - `test_cs16_card_sem_campos_privados`: nenhum dos nomes de `dataclasses.fields(Card)` está em `{"email", "whatsapp", "cep", "anunciante_id"}`.
  - Os dois falham com `ImportError`.
- **Como verificar:** `Anuncio` tem todos os campos do JSON (plano, seção 1.1). `Card` tem só `id`, `titulo`, `foto`, `preco`, `preco_anterior`, `condicao`, `local` e `categoria`.
- **Commit:** `feat(listagem): adiciona os modelos Anuncio e Card`

### T04 — Formatação de preço

- **Arquivos:** `dominio/listagem.py` (só `formatar_preco`), `tests/test_listagem.py`.
- **Teste que deve falhar antes:** `test_formatar_preco`, parametrizado. Falha com `ImportError`.

  | Entrada (centavos) | Saída |
  |---|---|
  | `8900` | `"R$ 89"` |
  | `8990` | `"R$ 89,90"` |
  | `125000` | `"R$ 1.250"` |
  | `None` | `"Doação"` |

- **Como verificar:** não há `float` no cálculo, só `divmod` de inteiros.
- **Commit:** `feat(listagem): formata preço em reais e doação`

### T05 — Montar o card a partir do anúncio

- **Arquivos:** `dominio/listagem.py` (`para_card`), `tests/test_listagem.py`, com a função `anuncio()` no próprio arquivo, que cria anúncios com valores padrão e permite sobrescrever campos.
- **Teste que deve falhar antes** (todos falham com `ImportError` de `para_card`):
  - `test_cs12_card_de_venda`: a jaqueta de R$ 89 tem foto (a 1ª do anúncio), título, `"R$ 89"`, `"Pinheiros, SP"` e `"Seminovo"`.
  - `test_cs13_card_de_doacao`: `preco == "Doação"` e `preco_anterior is None`.
  - `test_cs14_preco_anterior_quando_baixou`: 12000 → 8900 resulta em `preco_anterior == "R$ 120"`.
  - `test_cs15_sem_preco_anterior_quando_igual_ou_maior`: parametrizado com anterior `None`, igual e menor que o atual.
- **Como verificar:** `para_card` monta o `Card` campo a campo, sem `**vars(anuncio)` nem `asdict` (INV-09).
- **Commit:** `feat(listagem): monta o card público do anúncio`

### T06 — Disponibilidade e ordem

- **Arquivos:** `dominio/listagem.py` (`disponiveis`, `ordenar_recentes`), `tests/test_listagem.py`.
- **Teste que deve falhar antes** (todos falham com `ImportError`):
  - `test_inv07_cs17_indisponivel_fica_fora`.
  - `test_inv14_mais_recente_primeiro`: 3 anúncios fora de ordem voltam ordenados por `publicado_em`, do mais novo para o mais antigo.
  - `test_inv14_empate_desfeito_por_id`: mesma data, `id` decrescente.
  - `test_cs18_volta_na_posicao_original`: o anúncio publicado há 5 dias, que voltou a ficar disponível, aparece entre os de 4 e 6 dias.
- **Como verificar:** as funções não alteram a lista recebida; o teste confere a lista original depois da chamada.
- **Commit:** `feat(listagem): filtra disponíveis e ordena do mais recente ao mais antigo`

### T07 — Filtro por categoria

- **Arquivos:** `dominio/listagem.py` (parâmetro `categoria` de `achados`), `tests/test_listagem.py`.
- **Teste que deve falhar antes** (falham com `TypeError`, porque `achados()` ainda não recebe a categoria):
  - `test_cs08_categoria_mostra_todos_os_da_categoria_em_ordem`: com 10 livros e 10 produtos de "Casa", "Livros" devolve os 10 livros, todos e em ordem; sem categoria, os 20.
  - `test_achados_categoria_invalida_gera_erro`: `"Carros"` levanta `ValueError`.
  - `test_cs21_sem_produtos_devolve_lista_vazia_sem_erro`: uma categoria sem produtos devolve lista vazia (CS11).
- **Como verificar:** a categoria filtra os disponíveis, sem limite de quantidade, e a ordem é a mesma de "Tudo".
- **Commit:** `feat(listagem): filtra "Achados" por categoria`

### T08 — Lista completa de "Achados"

- **Arquivos:** `dominio/listagem.py` (`achados`), `tests/test_listagem.py`.
- **Teste que deve falhar antes** (todos falham com `ImportError`):
  - `test_cs01_todos_os_disponiveis`: 30 anúncios disponíveis e 2 indisponíveis resultam em 30 cards, em ordem.
  - `test_cs04_meu_anuncio_recem_publicado_em_primeiro`.
  - `test_cs21_lista_vazia`: sem anúncios disponíveis, a lista volta vazia, sem erro.
- **Como verificar:** `achados` reaproveita `disponiveis`, `ordenar_recentes` e `para_card`, sem duplicar a lógica.
- **Commit:** `feat(listagem): lista todos os achados disponíveis`

---

## Fase 2 — Arquivo JSON

> Código construído. Os testes listados nesta fase foram retirados por questão de tempo e ficam como trabalho futuro (ver "Situação da implementação").

### T09 — Repositório JSON: leitura

- **Arquivos:** `desapega/dados/__init__.py`, `dados/repositorio_json.py`, `tests/test_repositorio.py`. A fixture `arquivo_anuncios(tmp_path, anuncios)` vai em `conftest.py`.
- **Teste que deve falhar antes** (os dois falham com `ImportError`):
  - `test_lista_anuncios_do_arquivo`: preço em centavos, data com fuso e `fotos` como lista.
  - `test_cs19_excluido_nao_aparece`: depois de regravar o arquivo sem o anúncio, a próxima chamada de `listar()` não o traz. Isso prova que não há cache.
- **Como verificar:** o arquivo é aberto com `encoding="utf-8"` em toda chamada, e as datas são convertidas com `datetime.fromisoformat`.
- **Commit:** `feat(dados): lê anúncios do arquivo JSON a cada consulta`

### T10 — Repositório JSON: erros

- **Arquivos:** `dados/repositorio_json.py` (`ErroDeArmazenamento`), `tests/test_repositorio.py`.
- **Teste que deve falhar antes:** `test_cs22_erro_de_armazenamento`, parametrizado. Antes da tarefa falha porque o erro é `FileNotFoundError`, `JSONDecodeError` ou `KeyError`, e não `ErroDeArmazenamento`.
  - arquivo ausente;
  - JSON inválido;
  - anúncio sem `titulo`;
  - `"versao": 2`.
- **Como verificar:** a mensagem da exceção não contém o caminho do arquivo. A exceção original fica em `__cause__`, para o log.
- **Commit:** `feat(dados): converte falhas de leitura em ErroDeArmazenamento`

### T11 — Seed com dados de teste

- **Arquivos:** `dados/anuncios.json`, `dados/fotos/.gitkeep`, `tests/test_repositorio.py`.
- **Teste que deve falhar antes** (todos falham porque o arquivo não existe):
  - `test_seed_carrega`: 12 anúncios.
  - `test_seed_cobre_os_casos`: ao menos 1 indisponível, 2 doações e 1 com preço anterior maior.
  - `test_inv03_inv04_inv05_seed_valido`: 1 a 5 fotos e campos obrigatórios; doação sem preço e venda com preço maior que zero; categoria e condição das listas.
- **Como verificar:** os nomes, preços e locais são os do protótipo do MVP. Nenhum e-mail ou telefone real aparece (Art. 5: só dados de teste).
- **Commit:** `chore(dados): adiciona seed de anúncios de teste`

---

## Fase 3 — API

> Código construído. Os testes listados nesta fase foram retirados por questão de tempo e ficam como trabalho futuro (ver "Situação da implementação").

### T12 — Servidor HTTP e roteador mínimo

- **Arquivos:** `desapega/web/__init__.py`, `web/servidor.py`, `tests/test_web.py`. A fixture `servidor` em `conftest.py` sobe o servidor numa porta livre, numa *thread*, e o derruba no fim.
- **Teste que deve falhar antes** (os dois falham com `ImportError`):
  - `test_health_responde_200`: `GET /health` retorna `{"ok": true}`.
  - `test_rota_desconhecida_404_em_json`: resposta 404 com `{"erro": "Não encontrado."}`.
- **Como verificar:** o servidor usa `ThreadingHTTPServer` e responde `Content-Type: application/json; charset=utf-8`. Nenhuma rota além de `/health` existe ainda.
- **Commit:** `feat(web): cria servidor HTTP com /health`

### T13 — `GET /api/achados?categoria=`

- **Arquivos:** `web/api.py`, `tests/test_web.py`.
- **Teste que deve falhar antes:**
  - `test_cs08_achados_por_categoria`: `?categoria=Livros` devolve só livros.
  - `test_achados_categoria_invalida_400`: `?categoria=Carros` responde 400 com `{"erro": "Categoria inválida."}`.
- **Como verificar:** o handler só lê a query, chama `achados()` e serializa. Não há regra de negócio dentro de `api.py`.
- **Commit:** `feat(api): filtra os achados pela categoria da URL`

### T14 — `GET /api/achados` com login

- **Arquivos:** `web/api.py`, `web/sessao.py` (tipo `UsuarioAtual` e função padrão que sempre retorna `None` até existir a spec de login), `tests/test_web.py`.
- **Teste que deve falhar antes** (os dois falham com 404):
  - `test_cs02_achados_sem_login_401`.
  - `test_cs01_achados_com_login_200`: a fixture troca `usuario_atual` por uma função falsa que devolve um usuário.
- **Como verificar:** o servidor recebe `usuario_atual` por parâmetro, sem variável global, e a rota nega por padrão (Art. 5: rotas exigem login).
- **Commit:** `feat(api): expõe os achados para quem fez login`

### T15 — Falha de leitura vira 503 sem detalhes

- **Arquivos:** `web/api.py`, `tests/test_web.py`.
- **Teste que deve falhar antes:** `test_cs22_falha_503_sem_detalhe_interno`. Com o arquivo apagado, `/api/achados` (logado) deve responder 503 com `{"erro": "Não foi possível carregar os produtos."}`. O corpo não pode conter `Traceback`, `.json` nem o caminho da pasta. Antes da tarefa, o servidor devolve 500 com o *traceback*.
- **Como verificar:** o erro é registrado no log (stderr) e não aparece na resposta.
- **Commit:** `fix(api): responde 503 sem expor detalhes quando a leitura falha`

### T16 — Nenhum dado privado nas respostas

- **Arquivos:** `tests/test_web.py` e o seed de teste da fixture, que ganha `email`, `whatsapp` e `cep` **dentro** do anúncio, simulando um vazamento.
- **Teste que deve falhar antes:** `test_inv09_cs16_respostas_sem_dados_privados`. Ele percorre o JSON das duas rotas, de forma recursiva, e falha se achar as chaves proibidas ou os valores plantados. Para provar que o teste funciona, troque `para_card` temporariamente por `asdict(anuncio)`: o teste deve ficar vermelho. Depois, desfaça a troca. Antes da tarefa o teste ainda não existe; com o código correto, ele passa.
- **Como verificar:** a prova do vermelho fica descrita na mensagem do PR.
- **Commit:** `test(api): garante que respostas não expõem e-mail, WhatsApp nem CEP`

---

## Fase 4 — Tela

> Código construído. Os testes listados nesta fase foram retirados por questão de tempo e ficam como trabalho futuro (ver "Situação da implementação").

### T17 — Páginas e arquivos estáticos

- **Arquivos:** `web/servidor.py`, `estatico/achados.html` (esqueleto vazio), `tests/test_web.py`.
- **Teste que deve falhar antes** (todos falham com 404):
  - `test_inv10_pagina_inicial_redireciona`: `GET /` responde `303` para `/achados` com login e para `/entrar` sem login (spec, seção 6).
  - `test_cs02_pagina_achados_redireciona_sem_login`: resposta 303 para `/entrar`.
  - `test_estatico_bloqueia_caminho_com_ponto_ponto`: `GET /estatico/../dados/anuncios.json` responde 404.
- **Como verificar:** o caminho é resolvido com `Path.resolve()` e precisa estar dentro de `estatico/`. As fotos seguem a mesma regra, dentro de `dados/fotos/`.
- **Commit:** `feat(web): serve as páginas e os arquivos estáticos com segurança`

### T18 — Menu lateral "Filtros"

- **Arquivos:** `estatico/achados.html`, `estatico/listagem.js`, `estatico/listagem.css` (só tokens do design system), `tests/test_web.py`.
- **Teste que deve falhar antes:** `test_cs06_cs25_menu_filtros_estrutura`. O teste analisa o HTML com `html.parser`. Ele procura:
  - o botão "Filtros" e o `<dialog>` do menu, com título "Filtros";
  - os 7 botões do grupo "Tipo" ("Tudo" e as 6 categorias), com `aria-pressed`;
  - "Limpar tudo", a região `role="status"` da quantidade de resultados e "Aplicar filtros".
- **Como verificar** (manual, com o servidor rodando): abra "Filtros", escolha uma categoria, confira a quantidade no rodapé, aplique e tire o filtro pela etiqueta (CS05 a CS11). O foco fica dentro do menu e volta ao botão ao fechar.
- **Commit:** `feat(tela): cria o menu lateral de filtros por categoria`

### T19 — Estados da lista em JavaScript

- **Arquivos:** `estatico/listagem.js`, `tests/test_web.py` (novo teste).
- **Teste que deve falhar antes:** `test_cs20_cs21_cs22_textos_no_script`. Ele confere que `listagem.js` contém os 4 textos exatos de `mensagens.py` e não usa `innerHTML` com dados. Falha porque o arquivo não existe.
- **Como verificar** (manual, 2 min, com o servidor rodando):
  - a página mostra "Carregando produtos..." e 8 cards reservados;
  - depois aparecem os 11 cards do seed;
  - apague `anuncios.json`, aplique uma categoria em "Filtros" e veja a falha;
  - restaure o arquivo, clique em "Tentar novamente" e veja a lista voltar sem recarregar.
- **Commit:** `feat(tela): mostra carregando, vazio, falha e tentar novamente`

### T20 — Página "Achados"

- **Arquivos:** `estatico/achados.html`, `estatico/listagem.js` (cards como `<a href="/produto/{id}">`), `tests/test_web.py`.
- **Teste que deve falhar antes:** `test_cs03_cs25_achados_estrutura`. Ele confere a região `role="status"` e a lista que o script preenche. Falha porque a página da T17 está vazia.
- **Como verificar:** depois de entrar, abra `/achados`: 11 cards do seed (12 menos o indisponível), do mais recente para o mais antigo. Os cards recebem foco com Tab e abrem com Enter.
- **Commit:** `feat(tela): cria a página Achados com todos os produtos`

---

## Fase 5 — Fechamento

### T21 — Roteiro manual dos critérios de tela

- **Arquivos:** `tests/roteiro-tela.md`.
- **Teste que deve falhar antes:** nenhum automático. O roteiro existe porque esses critérios não têm ferramenta de navegador (desvio registrado na T00). Ele cobre CS02, CS03, CS05 a CS11 e CS20 a CS25, com passos, resultado esperado e resultado observado.
- **Como verificar:** a pessoa que **não** escreveu o código executa o roteiro, conferindo o CS24 no painel de acessibilidade do navegador. Ela marca data e resultado de cada linha. Todas as linhas precisam passar.
- **Commit:** `test(tela): adiciona e executa o roteiro manual da listagem`

### T22 — Rastreabilidade da spec

- **Arquivos:** `spec.md`, `plano.md`.
- **Teste que deve falhar antes:** nenhum, porque é uma mudança só de texto (Art. 6.1).
- **Como verificar:**
  - a spec ganha a tabela "Critério → teste" (a última seção deste arquivo);
  - a situação muda para "aprovada" quando Amanda aprovar;
  - `python -m pytest -q` está todo verde.
- **Commit:** `docs(listagem): atualiza rastreabilidade e conclui a spec`

---

## Rastreabilidade: critério → tarefa → verificação

A tabela fica na [spec, seção 11](spec.md#11-rastreabilidade), para não haver duas cópias.

## Se a escolha for a variação B

> Não usada: a dupla escolheu a variação A. Esta seção fica só como registro.

- **T00 a T11 não mudam.**
- **T12 a T16:** as rotas `/api/*` saem. No lugar delas entram:
  - **T13-B**, `GET /achados?categoria=` renderizado em `paginas.py`;
  - **T14-B**, `GET /achados` com 303 sem login.

  O INV-09 é testado no HTML gerado, procurando os valores plantados.
- **T17 a T20** viram modelos `string.Template` testados com `html.parser`. Não há `listagem.js`.
- **T21** fica menor: sobram só a revisão com leitor de tela e o teclado.
- **Antes da T12**, entra a tarefa **T11-B**: uma mudança na spec, que remove o CS20 e muda o CS23 para aceitar recarregar a página. Ela precisa ser aprovada antes de seguir.
