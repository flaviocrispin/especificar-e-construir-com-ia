# Roteiro manual — tela da listagem

> **Aceito com ressalva.** A cobertura da interface é feita por este roteiro de testes manuais, porque ainda não há testes automatizados para a tela. O registro está em [`docs/revisao.md`](../docs/revisao.md), seção "Aceito com ressalva".

O pytest não roda JavaScript, e uma ferramenta de navegador seria dependência nova (plano, seção 3.4). Por isso, os critérios abaixo são verificados à mão. Pelo `task.md` (T21), quem executa é a pessoa da dupla que **não** escreveu o código, e todas as linhas precisam passar.

## Preparação

Dentro de `amanda-e-camilla/`:

| Situação | Comando |
|---|---|
| Pessoa logada (padrão do MVP) | `python -m desapega.web` |
| Sem login | `python -m desapega.web --sem-login` |
| Sem nenhum produto | `python -m desapega.web --dados tests/dados/vazio.json` |

Abra `http://localhost:8000/`. Com a pessoa logada, a página inicial leva direto para `/achados`; sem login, leva para `/entrar` (spec, seção 6). Para ver o carregando com calma, use as ferramentas do navegador (F12 → Rede → "3G lento").

O login é de outra spec. Por decisão da dupla (spec, seção 6), no MVP a pessoa é considerada logada. `--sem-login` mostra o que acontece sem login. A página `/entrar` ainda responde "Não encontrado".

## Roteiro

Preencham "Observado" com ✅ ou ❌ e uma nota curta quando falhar. A coluna "Amanda" registra a execução que cumpre a T21.

| # | Critério | Passos | Esperado | Observado (agente) | Data | Amanda (18/12/2026) |
|---|---|---|---|---|---|---|
| 1 | CS02 | Com `--sem-login`, abra `/` e depois `/achados` | Nas duas, não aparece lista nenhuma; o navegador vai para `/entrar` | ✅ As duas vão para `/entrar` ("Não encontrado"); nenhum card | 17/12/2026 | ✅ |
| 2 | CS03 | Abra `/achados` e clique em um card | Vai para `/produto/<id>` (a página de detalhe é de outra spec e ainda responde "Não encontrado") | ✅ Foi para `/produto/a-0003` | 17/12/2026 | ✅ |
| 3 | CS05 | Abra `/achados`; depois aplique "Livros" | Acima da lista aparece "11 produtos"; com "Livros", "1 produto" | ✅ "11 produtos"; com "Livros", "1 produto" | 17/12/2026 | ✅ |
| 4 | CS06 | Em `/achados`, clique em "Filtros" | Abre o menu lateral "Filtros" com o grupo "Tipo": "Tudo", "Moda", "Casa", "Infantil", "Livros", "Eletrônicos" e "Esporte e lazer". "Tudo" está marcado | ✅ Menu "Filtros", grupo "Tipo" com as 7 opções; "Tudo" marcado | 17/12/2026 | ✅ |
| 5 | CS07 | No menu, escolha "Moda"; depois clique em "Limpar tudo" | Com "Moda", o rodapé mostra "4 resultados" e a lista atrás não muda. "Limpar tudo" volta a marcar "Tudo" e mostra "11 resultados" | ✅ "4 resultados" com a lista em 11; "Limpar tudo" marcou "Tudo" e mostrou "11 resultados" | 17/12/2026 | ✅ |
| 6 | CS08 | Escolha "Moda" e clique em "Aplicar filtros" | O menu fecha e a lista mostra só os 4 produtos de "Moda", do mais novo para o mais antigo. Acima da lista: "4 produtos", a etiqueta "Moda ×" e "Limpar filtros"; o botão "Filtros" mostra "1" | ✅ Menu fechou; "4 produtos": jaqueta (14/12), vestido (13/12), bolsa (09/12), tênis (07/12), conferido com `publicado_em`; etiqueta "Moda", "Limpar filtros" e "1" | 17/12/2026 | ✅ |
| 7 | CS09 | Abra "Filtros", escolha "Casa" e feche pelo "×", depois pelo Esc e depois clicando no fundo escuro | Nas três vezes, o menu fecha, a lista continua igual e o foco volta para o botão "Filtros" | ✅ Fechou pelo "×", pelo Esc e pelo fundo; lista em "4 produtos"; foco voltou para "Filtros" | 17/12/2026 | ✅ |
| 8 | CS10 | Com "Moda" aplicado, clique no "×" da etiqueta. Aplique de novo e clique em "Limpar filtros" | Nas duas vezes, a etiqueta some, o "1" do botão some e voltam os 11 produtos | ✅ Nas duas vezes: sem etiqueta, sem o "1", "11 produtos" | 17/12/2026 | ✅ |
| 9 | CS11 | Com `--dados tests/dados/vazio.json`, aplique "Livros" em "Filtros" | "Nada por aqui com esses filtros" e o botão "Limpar filtros", que volta para "Tudo" | ✅ "Nada por aqui com esses filtros" e "Limpar filtros", que voltou para "Tudo" | 17/12/2026 | ✅ |
| 10 | CS20 | Com a rede em "3G lento", abra `/achados` | Aparece "Carregando produtos..." e 8 espaços reservados no lugar dos cards | ✅ "Carregando produtos..." e 8 espaços reservados. Sem "3G lento": a resposta foi atrasada em 3 s no console | 17/12/2026 | ✅ |
| 11 | CS21 | Com `--dados tests/dados/vazio.json`, abra `/achados` | "Ainda não há produtos por aqui." | ✅ "Ainda não há produtos por aqui." | 17/12/2026 | ✅ |
| 12 | CS22 | Com a página aberta, renomeie `dados/anuncios.json`, escolha "Livros" em "Filtros" e clique em "Aplicar filtros" | "Não foi possível carregar os produtos." e o botão "Tentar novamente" | ✅ "Não foi possível carregar os produtos." e "Tentar novamente" | 17/12/2026 | ✅ |
| 13 | CS23 | Volte o nome do arquivo e clique em "Tentar novamente" | A mensagem some e a lista de "Livros" aparece, **sem** a página recarregar; a etiqueta "Livros" continua acima da lista | ✅ Lista de "Livros" (1 produto) sem recarregar a página; etiqueta "Livros" mantida | 17/12/2026 | ✅ |
| 14 | CS24 | No Chrome, abra F12 → Elements, selecione o aviso (`#aviso`) e veja o painel Accessibility. Repita os passos 10, 11 e 12 | O aviso é uma região viva (`role="status"`, `aria-live="polite"`), que o leitor de tela anuncia, e mostra "Carregando produtos...", a lista vazia e a falha | ✅ `#aviso` tem `role="status"` e `aria-live="polite"` e mostrou os três textos. Sem leitor de tela | 17/12/2026 | ✅ |
| 15 | CS25 | Em `/achados`, use só Tab, Shift+Tab, Enter e Espaço: abra "Filtros", escolha uma opção, aplique e percorra os cards | Cada botão, opção e card recebe foco visível (anel escuro) e é acionado pelo teclado. Com o menu aberto, o Tab não sai dele | ✅ Enter abre "Filtros", Espaço escolhe, Enter aplica, Tab percorre os cards com anel escuro e Enter abre o card. Com o menu aberto, o Tab volta ao começo dele | 17/12/2026 | ✅ |

## Registro

### Execução de Amanda (18/12/2026), que cumpre a T21

- **Executado por:** Amanda, que não escreveu o código, em 18/12/2026.
- **Navegador e versão:** Google Chrome 149.0.7827.114, no Linux.
- **Como foi feito:** servidor na porta 8000, alternando os modos da "Preparação" (logada, `--sem-login` e `vazio.json`).
- **Resultado geral:** 15 de 15 linhas passaram.

### Execução do agente (17/12/2026), antes da de Amanda

- **Executado por:** Claude (agente de IA), a pedido de Camilla, em 17/12/2026. Isso **não** cumpria a T21, que foi cumprida pela execução de Amanda, acima.
- **Navegador e versão:** Chrome 159.0.0.0, no Windows 11.
- **Como foi feito:** três servidores ao mesmo tempo, nas portas 8780 (logada), 8781 (`vazio.json`) e 8782 (`--sem-login`), em vez da 8000. Linha 10: o carregando foi visto atrasando a resposta pelo console, sem o "3G lento". Linha 14: conferidos os atributos e os textos do aviso, sem leitor de tela. Linha 15: teclas reais (Tab, Enter, Espaço e Esc).
- **Resultado geral:** 15 de 15 linhas passaram.
- **Observação fora do roteiro:** com `vazio.json`, a faixa "Imperdíveis pra você" aparece com o título e as setas, mas sem nenhum produto.
