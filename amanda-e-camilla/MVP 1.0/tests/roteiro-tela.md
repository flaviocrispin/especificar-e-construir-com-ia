# Roteiro manual — tela da listagem

O pytest não roda JavaScript, e uma ferramenta de navegador seria dependência nova (plano, seção 3.4). Por isso, os critérios abaixo são verificados à mão. Pelo `task.md` (T21), quem executa é a pessoa da dupla que **não** escreveu o código, e todas as linhas precisam passar.

## Preparação

Dentro de `MVP 1.0/`:

| Situação | Comando |
|---|---|
| Visitante, sem login | `python -m desapega.web` |
| Pessoa logada (demonstração) | `python -m desapega.web --demo-logado` |
| Sem nenhum produto | `python -m desapega.web --demo-logado --dados tests/dados/vazio.json` |

Abra `http://localhost:8000/`. Para ver o carregando com calma, use as ferramentas do navegador (F12 → Rede → "3G lento").

`--demo-logado` é uma **[SUPOSIÇÃO - VALIDAR]**: o login é de outra spec, e a opção só simula alguém logado para a demonstração.

## Roteiro

Preencham "Observado" com ✅ ou ❌ e uma nota curta quando falhar.

| # | Critério | Passos | Esperado | Observado | Data |
|---|---|---|---|---|---|
| 1 | CS06 | Sem login, abra `/` e clique em um card da vitrine | Nada abre; continua na página inicial | | |
| 2 | CS09 | Com `--demo-logado`, abra `/achados` e clique em um card | Vai para `/produto/<id>` (a página de detalhe é de outra spec e ainda responde "Não encontrado") | | |
| 3 | CS19 | Com a rede em "3G lento", abra `/` | Aparece "Carregando produtos..." e 8 espaços reservados no lugar dos cards | | |
| 4 | CS19 | Com a rede em "3G lento" e `--demo-logado`, abra `/achados` | O mesmo carregando aparece em "Achados" | | |
| 5 | CS20 | Com `--dados tests/dados/vazio.json`, abra `/` e depois `/achados` | Nas duas páginas: "Ainda não há produtos por aqui." | | |
| 6 | CS21 | Com a página aberta, renomeie `dados/anuncios.json` e clique em uma categoria | "Não foi possível carregar os produtos." e o botão "Tentar novamente" | | |
| 7 | CS22 | Volte o nome do arquivo e clique em "Tentar novamente" | A mensagem some e a lista aparece, **sem** a página recarregar (a categoria escolhida continua marcada) | | |
| 8 | CS23 | Com o Narrador (Ctrl+Win+Enter) ou o NVDA, repita os passos 3, 5 e 6 | O leitor anuncia "Carregando produtos...", a lista vazia e a falha | | |
| 9 | CS24 | Em `/`, use só Tab, Shift+Tab, Enter e Espaço nas categorias | Cada categoria recebe foco visível (anel escuro) e é acionada pelo teclado; a escolhida fica marcada | | |
| 10 | CS24 | Com `--demo-logado`, em `/achados`, use Tab e Enter nos cards | Cada card recebe foco visível e abre com Enter | | |
| 11 | CS08 | Sem `--demo-logado`, abra `/achados` | Não aparece a lista; o navegador vai para `/entrar` (o login é de outra spec e ainda responde "Não encontrado") | | |

## Registro

- **Executado por:**
- **Navegador e versão:**
- **Leitor de tela:**
- **Resultado geral:**
