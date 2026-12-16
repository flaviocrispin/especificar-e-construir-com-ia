# Revisão — Radar de Aderência de Prospects com IA

**Dupla:** Sabinnie e Briehant · **Início:** 16/12/2026

Registro feito **durante** o trabalho, a cada etapa *Diff* de `docs/tasks.md`. Cada item responde a três perguntas: **o que foi proposto**, **o que fizemos** e **por quê**. Quando há, citamos o teste ou o commit.

## Rejeitado

- **Empresa não ativa com "score zero" (spec, 16/12).**
  - **Proposto:** o prompt de trabalho dizia que empresas não ativas "pontuam zero".
  - **Feito:** rejeitamos. A empresa não ativa **não é pontuada nem ranqueada**; ela só entra no contador de descartadas (constituição, princípio 2; spec HS1).
  - **Por quê:** com score 0, ela apareceria no ranking como faixa "baixa", misturada com prospects reais. Teste: `test_score.py::test_gatekeeper_*`.

## Corrigido

- **Empresa com dado faltando continuava no ranking (PRD, premissa 10 e H8).**
  - **Proposto:** o PRD original dava 0 ao item e mantinha a empresa ranqueada, com a marca "dados incompletos a revisar".
  - **Feito:** corrigimos. A empresa sem porte, capital (ou com capital R$ 0,00) ou data de abertura válida **sai do ranking**. O PRD foi alinhado à spec. Commit `fb3dd9e docs(prd): tira do ranking empresa com dados incompletos`.
  - **Por quê:** um score parcial por falta de dado público colocava a empresa abaixo do que ela vale, sem que o comercial percebesse.

- **`True` passaria como "ponto inteiro" na validação da análise (T06).**
  - **Proposto:** a checagem óbvia para "inteiro" seria `isinstance(pontos, int)`, como está no contrato do plano (`pontos: int`).
  - **Feito:** em Python, `bool` é subclasse de `int`, então `pontos=True` seria aceito como 1 ponto. Acrescentamos um teste com `pontos=True` e a exclusão explícita de `bool`. Teste: `test_regras.py::test_analise_recusada[analise3]`.
  - **Por quê:** R4 exige um número inteiro de 0 a 30. Um valor lógico vindo de uma resposta malformada da IA não pode virar ponto.

## Aceito com ressalva

- **Aniversário de empresa aberta em 29/02 (T04).**
  - **Proposto:** a spec diz que "a empresa completa o ano no dia do aniversário da abertura", mas não trata o 29/02.
  - **Feito:** aceitamos a regra natural da comparação (mês, dia). Quem abriu em 29/02 completa o ano em **01/03** nos anos não bissextos. Testes: `test_regras.py::test_anos_completos` (28/02/2021 → 0 anos; 01/03/2021 → 1 ano).
  - **Ressalva:** a escolha é nossa, não do negócio. Se o comercial preferir 28/02, muda uma linha e um teste.

- **Ordem das listas de descartadas e de dados incompletos (T09).**
  - **Proposto:** a spec define a ordem só para o ranking (R7). As outras duas listas sairiam na ordem em que as empresas chegam.
  - **Feito:** ordenamos as duas por CNPJ. Teste: `test_score.py::test_resultado_e_deterministico`, que inverte a entrada e espera o mesmo resultado.
  - **Ressalva:** é uma regra de exibição que não está na spec. Ela foi adotada para cumprir a invariante 8 (mesmos dados → mesmo resultado). Se a dupla quiser outra ordem, ela deve entrar na spec primeiro.

- **Caminho intermediário em vez de base completa com IA ao vivo, ou de corte total (plano, 16/12).**
  - **Proposto:** implementar busca na base da Receita (13 milhões de estabelecimentos ativos, já exportados localmente), consulta de CNPJ e IA em tempo real. O professor recomendou o contrário: só o cálculo do score sobre uma lista fixa.
  - **Feito:** adotamos o caminho intermediário. O motor determinístico roda sobre uma lista fixa e versionada de 15 empresas fictícias, com padrões copiados de registros reais (CNAE, datas). A análise contextual vem registrada na lista. A base real fica só na máquina local, como insumo de calibração.
  - **Ressalva:** o score contextual não é gerado de verdade nesta versão. Os testes cobrem só a validação da análise (R4) e a regra de pendência (R5).
  - **Por quê:** os testes ficam rápidos, offline e reprodutíveis (princípio 4), e o escopo cabe em duas aulas.

## Evidência

*(saída real de `py -m pytest -v`, colada na T12, sem edição)*
