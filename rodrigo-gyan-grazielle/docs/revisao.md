# Relatório de Revisão: o que o trio decidiu sobre o que a IA produziu

Cada pessoa acrescenta itens **no fim da seção certa**, na hora em que revisa o diff de uma tarefa, sem apagar o que os outros escreveram.

Cada item responde três perguntas:
- **O que o agente propôs;**
- **O que fizemos;**
- **Por quê**, citando o teste ou o commit quando houver.

## Rejeitado

<!-- Ex.: "O agente sugeriu a biblioteca `responses` para simular HTTP. Rejeitamos: o design proíbe dependência nova sem decisão registrada; usamos `unittest.mock`." -->

- **[Trio] Os "8 motivos" do feedback:** o agente propôs desenhar 1 motivo e 3 motivos longos no lugar. Em vez disso, mostramos ao professor que as regras geram no máximo 3 motivos, e ele aceitou desconsiderar o pedido. Desenhar um estado impossível não testaria nada (PRD, "Decisões").
- **[Protótipo] Prompt de estados extremos (3 motivos longos e 12 CNAEs na alternativa B):** não usamos. Seguimos a leitura da Grazielle: a analista nunca informa CNAEs, e o protótipo ganhou a nota "muitos dados" e uma prancheta APTO com 15 CNAEs secundários, que é o caso real da aplicação.
- **[Trio] Abrir a ferramenta na rede para usar no celular:** rejeitado. O servidor fica só em `127.0.0.1`; o "celular" é só o layout responsivo, porque a ferramenta é local e sem publicação (design, Segurança).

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

## Evidência

Saída de `pytest -q` (colar a saída real, com a data):

```text
[17/12/2026 · Rodrigo · SPEC-002 T02 a T06 · commit 5ca36a2]
$ pytest -q
................................................................         [100%]
64 passed in 3.25s

[18/12/2026 · Grazielle · SPEC-002 T07 a T17 · commit 05a4d01]
$ pytest -q
........................................................................ [ 72%]
...........................                                              [100%]
99 passed in 0.46s
```
