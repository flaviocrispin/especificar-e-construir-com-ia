# Roteiro manual — tela da listagem

> **Aceito com ressalva.** A cobertura da interface é feita por este roteiro de testes manuais, porque ainda não há testes automatizados para a tela. O registro está em [`docs/revisao.md`](../docs/revisao.md), seção "Aceito com ressalva".

O pytest não roda JavaScript, e uma ferramenta de navegador seria dependência nova (plano, seção 3.4). Por isso, os critérios abaixo são verificados à mão. Pelo `task.md` (T21), quem executa é a pessoa da dupla que **não** escreveu o código, e todas as linhas precisam passar.

## Preparação

Dentro de `MVP 1.0/`:

| Situação | Comando |
|---|---|
| Pessoa logada (padrão do MVP) | `python -m desapega.web` |
| Visitante, sem login | `python -m desapega.web --sem-login` |
| Sem nenhum produto | `python -m desapega.web --dados tests/dados/vazio.json` |

Abra `http://localhost:8000/`. Com a pessoa logada, a página inicial leva direto para `/achados` (spec, seção 6); para ver a vitrine, use `--sem-login`. Para ver o carregando com calma, use as ferramentas do navegador (F12 → Rede → "3G lento").

O login é de outra spec. Por decisão da dupla (spec, seção 6), no MVP a pessoa é considerada logada. `--sem-login` mostra a vitrine como um visitante a vê.

## Roteiro

Preencham "Observado" com ✅ ou ❌ e uma nota curta quando falhar.

| # | Critério | Passos | Esperado | Observado | Data |
|---|---|---|---|---|---|
| 1 | CS06 | Com `--sem-login`, abra `/` e clique em um card da vitrine | Nada abre; continua na página inicial | ✅ | 17/12/2026 |
| 2 | CS09 | Abra `/achados` e clique em um card | Vai para `/produto/<id>` (a página de detalhe é de outra spec e ainda responde "Não encontrado") | ✅ | 17/12/2026 |
| 3 | CS19 | Com `--sem-login` e a rede em "3G lento", abra `/` | Aparece "Carregando produtos..." e 8 espaços reservados no lugar dos cards | ✅ | 17/12/2026 |
| 4 | CS19 | Com a rede em "3G lento", abra `/achados` | O mesmo carregando aparece em "Achados" | ✅ | 17/12/2026 |
| 5 | CS20 | Com `--dados tests/dados/vazio.json --sem-login`, abra `/`; depois, sem `--sem-login`, abra `/achados` | Nas duas páginas: "Ainda não há produtos por aqui." | ✅ | 17/12/2026 |
| 6 | CS21 | Com a página aberta, renomeie `dados/anuncios.json` e clique em uma categoria | "Não foi possível carregar os produtos." e o botão "Tentar novamente" | ✅ | 17/12/2026 |
| 7 | CS22 | Volte o nome do arquivo e clique em "Tentar novamente" | A mensagem some e a lista aparece, **sem** a página recarregar (a categoria escolhida continua marcada) | ✅ | 17/12/2026 |
| 8 | CS23 | No Chrome, abra F12 → Elements, selecione o aviso (`#aviso`) e veja o painel Accessibility. Repita os passos 3, 5 e 6 | O aviso é uma região viva (`role="status"`, `aria-live="polite"`), que o leitor de tela anuncia, e mostra "Carregando produtos...", a lista vazia e a falha | ✅ | 17/12/2026 |
| 9 | CS24 | Com `--sem-login`, em `/`, use só Tab, Shift+Tab, Enter e Espaço nas categorias | Cada categoria recebe foco visível (anel escuro) e é acionada pelo teclado; a escolhida fica marcada | ✅ | 17/12/2026 |
| 10 | CS24 | Em `/achados`, use Tab e Enter nos cards | Cada card recebe foco visível e abre com Enter | ✅ | 17/12/2026 |
| 11 | CS08 | Com `--sem-login`, abra `/achados` | Não aparece a lista; o navegador vai para `/entrar` (o login é de outra spec e ainda responde "Não encontrado") | ✅ | 17/12/2026 |

## Registro

- **Executado por:** Amanda, em 17/12/2026
- **Navegador e versão:** Google Chrome 149.0.7827.114, no Linux
- **Resultado geral:** as 11 linhas passaram.

**Atenção (17/12/2026):** depois desta execução, a tela mudou (spec 1.4: visual do protótipo, prévia visual da seção 5.1 e página inicial com login indo para "Achados"). O roteiro DEVE ser executado de novo, por quem não escreveu o código (T21), antes de a spec 1.4 ser aprovada.
