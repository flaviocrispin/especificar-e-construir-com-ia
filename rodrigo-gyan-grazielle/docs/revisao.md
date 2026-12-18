# Relatório de Revisão: o que o trio decidiu sobre o que a IA produziu

Cada pessoa acrescenta itens **no fim da seção certa**, na hora em que revisa o diff de uma tarefa, sem apagar o que os outros escreveram.

Cada item responde três perguntas:
- **O que o agente propôs;**
- **O que fizemos;**
- **Por quê**, citando o teste ou o commit quando houver.

Marcadores: **[F1]** SPEC-001 (consulta à Receita Federal) · **[F2]** SPEC-002 (validação do fornecedor) · **[F3]** SPEC-003 (tela de validação) · **[Trio]** decisões de documentos e do grupo · **[Protótipo]** protótipo.

## Rejeitado

- **[Trio] Os "8 motivos" do feedback:** o agente propôs desenhar 1 motivo e 3 motivos longos no lugar. Em vez disso, mostramos ao professor que as regras geram no máximo 3 motivos, e ele aceitou desconsiderar o pedido. Desenhar um estado impossível não testaria nada (PRD, "Decisões").
- **[Protótipo] Prompt de estados extremos (3 motivos longos e 12 CNAEs na alternativa B):** não usamos. Seguimos a leitura da Grazielle: a analista nunca informa CNAEs, e o protótipo ganhou a nota "muitos dados" e uma prancheta APTO com 15 CNAEs secundários, que é o caso real da aplicação.
- **[Trio] Abrir a ferramenta na rede para usar no celular:** rejeitado. O servidor fica só em `127.0.0.1`; o "celular" é só o layout responsivo, porque a ferramenta é local e sem publicação (design, Segurança).
- **[F1] Biblioteca `responses` para simular a BrasilAPI nos testes:** o agente sugeriu essa dependência. Rejeitamos: o design só aceita dependência nova com decisão registrada, e o `unittest.mock`, da biblioteca padrão, resolve. Todos os testes de `tests/test_brasilapi.py` usam `patch("validador.brasilapi.requests.get")`.
- **[F1] Dividir o projeto em quatro specs (regras, consulta, tipos de compra e página):** o agente propôs separar os tipos de compra numa spec própria. Rejeitamos e ficamos com três (consulta, validação e tela), porque os tipos de compra só existem para a regra de ramo e cabem na SPEC-002.
- **[F3] Lista de tipos customizada do protótipo:** o protótipo desenha uma lista própria, aberta com clique. Usamos o `<select>` nativo, que já funciona com teclado e leitor de tela, sem JavaScript a mais. O visual segue o do campo de CNPJ.
- **[F3] Baixar a fonte Poppins para dentro do projeto:** não baixamos. A tela é local e sem internet garantida, e um arquivo de fonte seria dependência nova sem decisão no design. O CSS pede `Poppins, system-ui, sans-serif`: se a Poppins estiver instalada, ela é usada; se não, a fonte do sistema.

## Corrigido

- **[Protótipo] Seis correções do agente no PRD e no design:** antes de aplicá-las, pedimos para comparar com o protótipo. Apareceram nove divergências que as correções não cobriam, como a cor do NÃO VERIFICADO, os nomes dos tipos e os textos das causas. Alinhamos os documentos ao protótipo.
- **[F2] Spec com decisões técnicas (TOML, injeção de dependência, fuso):** levamos o "como" para o `plan.md` e deixamos na spec só o "quê", conforme o feedback da Aula 07. O erro tinha passado pela nossa revisão.
- **[Trio] Constituição com 8 princípios:** reduzimos a 5. Segurança e stack foram para o `design.md`, porque a aula pedia de 3 a 5 princípios de produto.
- **[F2] Contrato diferente do código do Gyan:** o nosso plano previa `Empresa` com o campo `cnpj` e as exceções em `cliente_brasilapi.py`. Ajustamos o nosso lado ao que o Gyan já tinha commitado, porque o modelo compartilhado não muda depois de criado.
- **[F2] "CNPJ não encontrado vira INAPTO" sem teste:** cada spec dizia que a conversão era da outra. Criamos a US-05 (CA-05.1 a CA-05.3) e as tarefas T14 e T15, porque a constituição exige um teste por critério.
- **[F2] T02 · CNPJ:** o agente usou `str.isdigit()` no `normalizar`, que aceita "²", e `eh_valido("²2345678000195")` quebrava com `ValueError`. O nosso primeiro caso de teste não reproduzia a falha (o "²" estava fora dos 12 primeiros dígitos), então trocamos pelo caso que quebra. Agora só 0–9 são aceitos, e o CNPJ vira "CNPJ inválido" (CA-03.2), nunca um erro.
- **[F2] T04/T05 · tasks.md com tarefas sobrepostas:** o tasks.md, escrito com o agente, pôs CNAEs com pontuação no teste da T04, o que obriga a T04 a já normalizar e deixa a T05 sem um Red possível. Mantivemos o teste da T04, que reflete o CA-04.1 como o arquivo é escrito, e a T05 fica só como cobertura do CA-04.2 (pontuado e sem pontuação dão o mesmo CNAE), sem Red.
- **[F2] T06 · erros do arquivo de tipos:** o agente tratava só arquivo inexistente e os casos do tasks.md. Uma pasta no lugar do arquivo (ou arquivo ilegível) derrubava a página com PermissionError; um tipo que não é tabela e cnaes que não é lista viravam ErroConfiguracao com detalhe enganoso ("sem nome" e "CNAE "4" não tem 7 dígitos"). O próprio texto que ditamos para este item supunha que os três derrubavam a página; o Red mostrou que não. Agora os três viram ErroConfiguracao com o detalhe certo, com teste (CA-04.3).
- **[F2] T06 · CNAE sem aspas:** o agente apontou que cnaes = [4761003] derrubava a página com TypeError. Em vez de aceitar o número (que perderia o zero à esquerda de CNAEs como 0111-3/01), passou a virar ErroConfiguracao pedindo as aspas, com teste.
- **[F2] T08 · limite dos 180 dias:** o Red mostrado pelo agente foi só
  a função ausente, então o teste do limite exato nunca tinha falhado.
  Trocamos ">=" por ">" de propósito e confirmamos que o caso de
  13/06/2026 (exatamente 180 dias, CA-01.3) falha; depois voltamos para
  ">=". Assim o teste prova que pega o erro mais comum dessa regra.
- **[F2] T09 · formato da regra de ramo:** o agente propôs devolver só o
  texto do motivo ou None, como nas outras regras. Isso perderia qual CNAE
  atendeu e se é o principal, que o APTO precisa mostrar ("Ramo atendido
  por"). Criamos AvaliacaoRamo com motivo, cnae e principal, e provamos o
  caso dos 15 secundários fazendo a regra olhar só o principal.
- **[F2] T10/T11 · tarefas sobrepostas:** o passo 5 do plan, feito na
  T10, já devolve APTO e INAPTO, então os testes da T11 passaram sem Red.
  Para provar que pegam o erro, fizemos o validar parar na primeira regra
  que falha e vimos o teste dos 3 motivos falhar; depois voltamos o código.
- **[F2] T12 · CA-03.1 sem Red:** o validar já normalizava o CNPJ desde a
  T10, então o CNPJ com e sem pontuação já dava o mesmo resultado antes da
  T12. Para provar que o teste pega o erro, tiramos a normalização e vimos
  o caso com pontuação virar INAPTO enquanto o sem pontuação dava APTO;
  depois voltamos o código.
- **[F2] T16 · limite do mesmo dia sem teste:** a IA implementou certo
  (só data posterior é inconsistente), mas nenhum teste cobria o limite.
  Acrescentamos e provamos trocando ">" por ">=".
- **[F1] Spec 001 com detalhes técnicos:** a primeira versão, montada com o agente, falava em BrasilAPI, HTTP 404/429 e timeout. Pelo feedback da Aula 07, reescrevemos a spec só com o quê e o porquê (jornada da analista e textos das causas) e levamos o como para o `plan.md` (commit `69d8ef0`).
- **[F3] T04 · teste de posição pegava o subtítulo:** o teste conferia se "Informe o CNPJ" aparecia abaixo do campo, mas esse texto também está no subtítulo ("Informe o CNPJ e o tipo de compra..."), no topo da página. Passamos a procurar a mensagem inteira (`>Informe o CNPJ<`).
- **[F3] T07 · o 400 vinha antes por acaso:** os casos sem o campo passavam sem Red, porque o Flask já responde 400 quando falta um campo do formulário. Um mutante com `request.form.get(...)` provou que os testes pegam o erro. Acrescentamos o caso com o arquivo de tipos com erro, e esse falhou: a rota lia os tipos antes de conferir os campos. Corrigimos a ordem para a do plan (seção 3.2, passo 1).
- **[F3] T08 · teste do tipo de compra pegava a lista:** `>Informática<` também casa com a opção da lista, que fica preenchida depois do envio. Passamos a conferir a linha do cartão (`<dd>Informática</dd>`).
- **[F3] T17 · textos soltos nos templates:** o título da aba, o texto do cabeçalho, os rótulos e o botão Validar estavam escritos direto no HTML. Levamos para as constantes de `web.py`, como o princípio IV pede (commit `c558c50`).
- **[F1] "API" nas mensagens que o usuário vê:** três causas da consulta, escritas com o agente, falavam em "API" (limite de consultas, resposta ilegível e dado faltando), enquanto as demais já falavam em "Receita Federal". O professor apontou no feedback de 18/12. Trocamos primeiro nos documentos (PRD, design, SPEC-001 e as citações na SPEC-002, commit `20dc79c`), depois nos testes, que ficaram vermelhos (18 falhas, commit `10a8cd4`), e por último no código (commit `438deae`). A spec 001 não fala mais em "API".

## Aceito com ressalva

- **[Protótipo] Versão para celular**, desenhada mesmo com o prompt pedindo que não: entrou no escopo só como layout responsivo, com acesso local. App nativo continua fora.
- **[Protótipo] Alternativa B da lista de tipos:** ficou no protótipo, marcada como descartada, só como registro do teste de clique. Os documentos descrevem apenas a A.
- **[F2] Texto da causa de data inconsistente**, proposto pelo agente: a tarefa ficou bloqueada até o trio aprovar o texto no PRD (Critério 4.4), porque a constituição não aceita texto fora do PRD.
- **[F2] Comparação exata com `ATIVA`:** mantida, porque a API usa maiúsculas. Fica como risco no `plan.md`, para conferir nas consultas reais.
- **[Trio] Dependência `tzdata`:** aceita, porque o trio usa Windows e o `zoneinfo` falha sem ela. A decisão está registrada no design (commit `b4af6be`).
- **[F2] T03 · guarda de tamanho:** o agente apontou que 13 ou 15 dígitos já davam False sem a guarda, por efeito da comparação dos verificadores. Pusemos a guarda explícita de 14 dígitos mesmo sem um Red só dela, para a regra do CA-03.4 ficar visível no código e não depender de como a comparação foi escrita; os casos de 13 e 15 dígitos já cobrem o comportamento.
- **[F2] T04 · caminho padrão do arquivo de tipos:** o agente implementou o padrão (TIPOS_COMPRA_CONFIG ou tipos_compra.toml) previsto no plan.md, mas nenhuma tarefa o testa. Mantido, porque a tela (SPEC-003) depende dele; o teste entra na T17.
- **[F2] T06 · detalhe do erro em inglês:** o detalhe do TOML mal formatado vem do tomllib ("at line 3"). Mantido, porque o PRD fixa só o título do aviso e o detalhe serve a quem mantém o arquivo; a tela não deve testar esse texto letra por letra.
- **[F2] T07 · formato das regras:** o plan não define a assinatura das
  regras, e o agente escolheu `avaliar_situacao(empresa) -> str | None`
  (o texto do motivo ou None). Aceitamos para a situação e para o tempo de
  abertura. Para o ramo (T09) esse formato não basta: o APTO precisa saber
  qual CNAE atendeu e se é o principal, então a regra de ramo devolve
  também essa informação.
- **[F2] T10 · data padrão sem teste:** sem o parâmetro hoje, o validar
  usa a data atual no fuso America/Sao_Paulo, como o plan pede. Não há
  teste disso porque a constituição proíbe usar o relógio do sistema nos
  testes; todos os testes passam a data fixa.
- **[F2] T16 · razão social no NÃO VERIFICADO por data:** a spec não
  diz se aparece; seguimos o padrão das falhas de consulta (sem razão
  social) e o teste agora confere isso. Rodrigo, dono da SPEC-002,
  pode mudar a spec se preferir mostrar.
- **[F1] CNAE em formato inválido vira falha:** o agente acrescentou casos que a spec não lista: CNAE principal com letras e CNAEs secundários em formato inesperado viram `FalhaConsulta`, e não erro do programa. Aceitamos, porque seguem o princípio III (falha técnica nunca decide). A ressalva: o teste dos secundários em formato inesperado foi escrito junto com o código, sem um Red antes.
- **[F1] `conftest.py` vazio na raiz:** o agente acrescentou um arquivo que o plano não previa. Aceitamos, porque sem ele `pytest -q` não encontra o pacote `validador` (só `python -m pytest` funcionava), e é esse comando que roda ao vivo na apresentação. Registrado no design (commit `b4af6be`).
- **[F1] Commits da base e da consulta sem `test(...)` separado:** o agente escreveu os testes e o código de cada tarefa na mesma sessão, e subimos tudo em dois commits `feat` (`b4af6be` e `98dce60`). O Red de cada tarefa foi visto na hora, mas o histórico não mostra. A partir da SPEC-002, o trio passou a fazer um commit `test(...)` antes de cada `feat(...)`.
- **[F3] `validador/static/logo.png` e `tests/apoio_web.py`:** nenhum dos dois está na lista de arquivos do plan (seção 2). O logo é o do protótipo, usado no cabeçalho. O `apoio_web.py` guarda as empresas da spec e o dublê da busca: o plan os previa no `tests/conftest.py`, mas importar de um módulo chamado `conftest` é ambíguo, porque já existe um na raiz. O `conftest.py` de `tests/` só monta as fixtures.
- **[F3] T06, T10, T12 e T13 sem Red:** o código que elas cobrem já tinha entrado em tarefas anteriores (a página é gerada a cada envio; a linha "Razão social" e o formulário de nova tentativa vieram com os cartões; o escape vem do Jinja). Para T10, T12 e T13 provamos com mutantes que os testes pegam o erro: mostrar a linha "Razão social" sempre, pôr um CNPJ diferente no campo oculto, pôr o botão em todos os cartões e usar `| safe` na razão social. A T06 foi feita depois da T08, para o teste ter um cartão APTO de verdade; para ela não fizemos mutante.
- **[F3] T14 e T15 só com teste de presença:** os testes conferem o elemento `consultando`, o script, a meta viewport e o CSS. O comportamento no navegador foi conferido à mão (ver Evidência, SPEC-003).
- **[F3] Ícones dos cartões (✓, ✕, ?):** são texto com `aria-hidden`, para não serem lidos em voz alta. O status continua sempre escrito no título do cartão (princípio IV).

## Evidência

### Saída de `pytest -q`, em ordem de data

```text
[17/12/2026 · Gyan · base e SPEC-001 T01 a T10 · commit 98dce60]
$ pytest -q
........................................                                 [100%]
40 passed in 0.21s

[17/12/2026 · Rodrigo · SPEC-002 T02 a T06 · commit 5ca36a2]
$ pytest -q
................................................................         [100%]
64 passed in 3.25s

[18/12/2026 · Grazielle · SPEC-002 T07 a T17 · commit 05a4d01]
$ pytest -q
........................................................................ [ 72%]
...........................                                              [100%]
99 passed in 0.46s

[18/12/2026 · Gyan · SPEC-001 + SPEC-002 juntas, depois do git pull · commit e825d38]
$ pytest -q
........................................................................ [ 72%]
...........................                                              [100%]
99 passed in 0.35s

[18/12/2026 · Gyan · SPEC-003 T01 a T17 · commit c558c50]
$ pytest -q
........................................................................ [ 53%]
...............................................................          [100%]
135 passed in 0.68s

[18/12/2026 · Gyan · causas sem "API" (feedback do laboratório) · commit 438deae]
$ pytest -q
........................................................................ [ 53%]
...............................................................          [100%]
135 passed in 0.72s
```

**Testes da SPEC-001 não foram afrouxados:** `tests/test_brasilapi.py` foi criado no commit `98dce60` e só mudou no `10a8cd4`, que troca "API" por "Receita Federal" nos textos esperados. Nenhum teste da consulta foi apagado ou afrouxado (conferido com `git log -- tests/test_brasilapi.py` em 18/12/2026).

### SPEC-001: consulta à Receita Federal com a API real (17/12/2026, Gyan)

Os testes automáticos simulam a API, como a constituição exige. Para conferir a integração de verdade, chamamos `buscar_empresa` à mão contra a BrasilAPI real:

| Caso | CNPJ | Resultado real |
| :--- | :--- | :--- |
| Empresa existe (CA-01.1) | `00117351000187` | `Empresa(razao_social='MERCADO ELETRONICO S.A.', situacao='ATIVA', data_abertura=datetime.date(1994, 7, 20), cnae_principal='6202300', cnaes_secundarios=('6311900', '8230001', '6204000', '6209100'))` |
| CNPJ não existe (CA-02.1) | `99888777000100` | `validador.brasilapi.CnpjNaoEncontrado: 99888777000100` |
| Limite de consultas (CA-03.2) | `00117351` (8 dígitos, por engano) | `validador.brasilapi.FalhaConsulta: Limite de consultas da API atingido. Aguarde alguns minutos.` |

Os textos da tabela são a saída daquele dia. Depois, a causa do limite passou a falar em "Receita Federal" no lugar de "API" (commit `438deae`).

O que isso confirmou:
- **Campos:** a API real devolve os campos no formato que o `plan.md` previa, e os CNAEs saem com 7 dígitos.
- **404 definitivo:** o 404 real de CNPJ inexistente traz "não encontrado" na mensagem. Isso resolve a pendência do `plan.md` da SPEC-001.
- **Limite de consultas:** quando a API recusou por excesso de consultas (HTTP 429), o código mostrou a causa exata e não tentou de novo.
- **Situação em maiúsculas:** a API real devolveu `situacao='ATIVA'`, em maiúsculas, o que afasta o risco anotado no item [F2] "Comparação exata com `ATIVA`".
- **Pré-condição:** o terceiro teste usou um CNPJ de 8 dígitos, o que viola a pré-condição da SPEC-001. Na aplicação completa, esse CNPJ é barrado antes da consulta (SPEC-002), então não importa se o 429 veio do excesso de consultas ou do formato.

### SPEC-003: conferência da tela no navegador (18/12/2026, Gyan)

Os testes não abrem navegador, como a constituição exige. Rodamos a tela com o dublê dos testes no lugar da BrasilAPI e conferimos à mão:

| O que conferimos | Como | Resultado |
| :--- | :--- | :--- |
| Página inicial (CA-01.1) | Abrir a página | Faixa azul, formulário e área "O resultado aparece aqui", como no protótipo |
| Cartão APTO (CA-02.1) | Tech Norte, Informática | Verde, com "CNAE principal 4751-2/01" |
| Cartão NÃO VERIFICADO (CA-04.1) | CNPJ com tempo limite | Cinza, com a causa e "Tentar novamente" |
| Carregamento (CA-01.3) | Enviar o formulário de nova tentativa | "Consultando a Receita Federal..." aparece, o cartão some e os botões ficam travados |
| Clique duplo (invariante 4) | Dois cliques seguidos em Validar | O log do servidor mostra um só `POST /validar` |
| Editar sem validar (CA-03.6) | Depois do APTO, trocar o CNPJ e o tipo sem clicar | O cartão APTO continua na tela |
| Janela de celular (CA-06.1, CA-06.2) | 375 px, INAPTO de 3 motivos e razão social de 70 caracteres | Uma coluna, nada cortado, largura da página igual à da janela (sem rolagem lateral) |
